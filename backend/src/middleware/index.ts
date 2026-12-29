import type { NextFunction, Request, RequestHandler, Response } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import type { User } from "@prisma/client";
import { z } from "zod";
import { env } from "../config/env";
import { prisma } from "../storage/prisma";
import { HttpError } from "../utils/errors";
import { readSession, SESSION_COOKIE } from "../utils/session";

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

/** Express 4 does not catch rejected promises, so async handlers go through this. */
export function route(
  handler: (req: Request, res: Response) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    handler(req, res).catch(next);
  };
}

function readCookie(req: Request, name: string): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return value.join("=");
  }
  return null;
}

/** Finds the account behind the cookie. The version check is what makes sign-out-everywhere work. */
export const loadUser = (req: Request, _res: Response, next: NextFunction) => {
  const token = readCookie(req, SESSION_COOKIE);
  if (!token) return next();
  (async () => {
    const session = await readSession(token);
    if (!session) return;
    const user = await prisma.user.findUnique({ where: { id: session.userId } });
    if (user && user.tokenVersion === session.version) req.user = user;
  })().then(() => next(), next);
};

/** For the few routes that must work before a forced password change is done. */
export const requireSession: RequestHandler = (req, _res, next) =>
  next(req.user ? undefined : new HttpError(401, "Please sign in", "NOT_SIGNED_IN"));

export const requireAuth: RequestHandler = (req, res, next) => {
  if (req.user?.forcePasswordChange) {
    return next(new HttpError(403, "Change your password first", "PASSWORD_CHANGE_REQUIRED"));
  }
  return requireSession(req, res, next);
};

export const requireAdmin: RequestHandler = (req, res, next) =>
  requireAuth(req, res, (error?: unknown) => {
    if (error) return next(error);
    next(req.user!.role === "ADMIN" ? undefined : new HttpError(403, "Admin access required"));
  });

/**
 * Refuses changes sent by a page on another site. Browsers add Origin to every
 * such request, so together with the SameSite cookie this stops CSRF.
 */
export const requireSameOrigin: RequestHandler = (req, _res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.headers.origin;
  if (!origin || origin === new URL(env.APP_URL).origin) return next();
  try {
    if (new URL(origin).host === req.headers.host) return next();
  } catch {
    // "null" and malformed origins are refused below.
  }
  next(new HttpError(403, "Request refused: unknown origin", "BAD_ORIGIN"));
};

const MINUTE = 60_000;
const tooMany = { error: "Too many attempts. Please wait a few minutes and try again.", code: "RATE_LIMITED" };
const common = { standardHeaders: "draft-8", legacyHeaders: false, message: tooMany } as const;
const clientIp = (req: Request) => ipKeyGenerator(req.ip ?? "unknown", 56);

export const limits = {
  /** Against password guessing on many accounts from one address. */
  loginByIp: rateLimit({ ...common, windowMs: 15 * MINUTE, limit: 30, skipSuccessfulRequests: true }),
  /** Against guessing one account. Includes the address so nobody can lock out someone else. */
  loginByEmail: rateLimit({
    ...common,
    windowMs: 15 * MINUTE,
    limit: 8,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${String(req.body?.email).toLowerCase().trim()}|${clientIp(req)}`,
  }),
  signup: rateLimit({ ...common, windowMs: 60 * MINUTE, limit: 10 }),
  passwordReset: rateLimit({ ...common, windowMs: 60 * MINUTE, limit: 10 }),
  /** Against flooding one person's inbox from many addresses. */
  resetByEmail: rateLimit({
    ...common,
    windowMs: 60 * MINUTE,
    limit: 5,
    keyGenerator: (req) => String(req.body?.email).toLowerCase().trim(),
  }),
  account: rateLimit({
    ...common,
    windowMs: 60 * MINUTE,
    limit: 40,
    keyGenerator: (req) => req.user?.id ?? clientIp(req),
    skip: (req) => req.user?.role === "ADMIN",
  }),
  api: rateLimit({ ...common, windowMs: MINUTE, limit: 300 }),
};

/** Replaces req.body with the validated value. Unknown fields are dropped. */
export function validateBody(schema: z.ZodType): RequestHandler {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
      return res.status(400).json({
        error: fields[0].path ? `${fields[0].path}: ${fields[0].message}` : fields[0].message,
        code: "INVALID_INPUT",
        fields,
      });
    }
    req.body = parsed.data;
    next();
  };
}

/** Details of unexpected errors go to the log only. */
export function errorHandler(error: unknown, req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, code: error.code });
  }
  // Errors from express itself, such as malformed JSON or a body that is too large.
  const status = (error as { status?: number }).status;
  if (status && status >= 400 && status < 500) {
    return res.status(status).json({ error: "The request could not be read", code: "BAD_REQUEST" });
  }
  console.error(`[api] ${req.method} ${req.path} failed:`, error);
  res.status(500).json({ error: "Something went wrong. Please try again.", code: "SERVER_ERROR" });
}
