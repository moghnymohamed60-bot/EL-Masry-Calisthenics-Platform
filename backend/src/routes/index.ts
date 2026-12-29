/** HTTP endpoints. Routes check access and input, then hand over to backend/src/services. */
import express, { Router, type Response } from "express";
import {
  ChangePasswordSchema,
  ForgotPasswordSchema,
  LoginSchema,
  RenewSubscriptionSchema,
  ResetPasswordSchema,
  SignupSubscriptionSchema,
  SiteUpdateSchema,
  UpdateProfileSchema,
  UpdateSubscriptionSchema,
  WeeklyPlanSchema,
} from "../../../shared/schemas";
import {
  limits,
  loadUser,
  requireAdmin,
  requireAuth,
  requireSameOrigin,
  requireSession,
  route,
  validateBody,
} from "../middleware";
import * as auth from "../services/authService";
import * as emails from "../services/emailService";
import * as site from "../services/siteService";
import * as subscriptions from "../services/subscriptionService";
import * as weeklyPlans from "../services/weeklyPlanService";
import { prisma } from "../storage/prisma";
import { storeUpload } from "../storage/uploads";
import { HttpError } from "../utils/errors";
import { SESSION_COOKIE, sessionCookieOptions, sessionMaxAge } from "../utils/session";

export const apiRouter = Router();

// Before the rate limit, so a busy address cannot make the hosting platform restart the app.
apiRouter.get(
  "/health",
  route(async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "database unavailable" });
    }
  })
);

apiRouter.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
apiRouter.use(limits.api, requireSameOrigin, loadUser);

const json = express.json({ limit: "100kb" });
/** Site content and weekly plans can be long. Only admins get this limit. */
const largeJson = express.json({ limit: "3mb" });

const setSession = (res: Response, token: string) =>
  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions, maxAge: sessionMaxAge });

// ---------- Account ----------
apiRouter.get(
  "/auth",
  route(async (req, res) => res.json(req.user ? await auth.getSession(req.user.id) : { user: null }))
);

apiRouter.post(
  "/auth/login",
  json,
  limits.loginByIp,
  limits.loginByEmail,
  validateBody(LoginSchema),
  route(async (req, res) => {
    const { token, user } = await auth.login(req.body.email, req.body.password);
    setSession(res, token);
    res.json({ user });
  })
);

apiRouter.post("/auth/logout", (_req, res) => {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
  res.json({ success: true });
});

apiRouter.post(
  "/auth/password",
  requireSession,
  limits.account,
  json,
  validateBody(ChangePasswordSchema),
  route(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const { token, user } = await auth.changePassword(req.user!.id, currentPassword, newPassword);
    setSession(res, token);
    res.json({ user });
  })
);

apiRouter.post(
  "/auth/profile",
  requireAuth,
  limits.account,
  json,
  validateBody(UpdateProfileSchema),
  route(async (req, res) => res.json({ user: await auth.updateProfile(req.user!.id, req.body) }))
);

apiRouter.post(
  "/auth/forgot",
  json,
  limits.passwordReset,
  limits.resetByEmail,
  validateBody(ForgotPasswordSchema),
  route(async (req, res) => {
    // Answered before the lookup, so the response time does not reveal who has an account.
    res.json({ success: true });
    await auth
      .requestPasswordReset(req.body.email)
      .catch((error) => console.error("[auth] password reset request failed:", error));
  })
);

apiRouter.post(
  "/auth/reset",
  json,
  limits.passwordReset,
  validateBody(ResetPasswordSchema),
  route(async (req, res) => {
    await auth.resetPassword(req.body.token, req.body.password);
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions);
    res.json({ success: true });
  })
);

// ---------- Public site ----------
apiRouter.get(
  "/site",
  route(async (_req, res) => res.json(await site.getPublicBundle()))
);

// ---------- Subscriptions ----------
apiRouter.post(
  "/subscriptions",
  json,
  limits.signup,
  validateBody(SignupSubscriptionSchema),
  route(async (req, res) => {
    const { token, user, subscription } = await subscriptions.signUp(req.body);
    setSession(res, token);
    res.status(201).json({ user, subscription });
  })
);

apiRouter.post(
  "/subscriptions/renew",
  requireAuth,
  limits.account,
  json,
  validateBody(RenewSubscriptionSchema),
  route(async (req, res) => {
    res.json({ subscription: await subscriptions.requestRenewal(req.user!.id, req.body) });
  })
);

// ---------- Uploads ----------
apiRouter.post(
  "/media/upload",
  requireAuth,
  limits.account,
  route(async (req, res) => {
    const kind = req.query.kind === "video" ? "video" : "image";
    if (kind === "video" && req.user!.role !== "ADMIN") {
      throw new HttpError(403, "Only the coach can upload videos");
    }
    try {
      res.status(201).json({ url: await storeUpload(req, kind, Number(req.headers["content-length"])) });
    } catch (error) {
      // The rest of a refused upload is not read.
      res.setHeader("Connection", "close");
      throw error;
    }
  })
);

// ---------- Admin ----------
const admin = Router();
apiRouter.use("/admin", requireAdmin, admin);

admin.get("/site", route(async (_req, res) => res.json(await site.getSiteBundle())));
admin.put(
  "/site",
  largeJson,
  validateBody(SiteUpdateSchema),
  route(async (req, res) => res.json(await site.updateSite(req.body)))
);
admin.post(
  "/currencies/sync",
  route(async (_req, res) => res.json(await site.syncExchangeRates()))
);

admin.get(
  "/subscriptions",
  route(async (_req, res) => res.json(await subscriptions.listSubscriptions()))
);
admin.get(
  "/subscriptions/export",
  route(async (_req, res) => {
    const date = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="subscriptions-${date}.csv"`);
    res.send(await subscriptions.exportSubscriptionsCsv());
  })
);
admin.patch(
  "/subscriptions",
  json,
  validateBody(UpdateSubscriptionSchema),
  route(async (req, res) => {
    res.json({ subscription: await subscriptions.updateSubscription(req.body) });
  })
);
admin.delete(
  "/subscriptions/:id",
  route(async (req, res) => {
    await subscriptions.deleteSubscription(req.params.id);
    res.json({ success: true });
  })
);

admin.get(
  "/clients/:id",
  route(async (req, res) => res.json(await auth.getClientBundle(req.params.id)))
);

admin.post(
  "/weekly-plans",
  largeJson,
  validateBody(WeeklyPlanSchema),
  route(async (req, res) => res.json({ weeklyPlan: await weeklyPlans.saveWeeklyPlan(req.body) }))
);
admin.delete(
  "/weekly-plans/:id",
  route(async (req, res) => {
    await weeklyPlans.deleteWeeklyPlan(req.params.id);
    res.json({ success: true });
  })
);

admin.get("/emails", route(async (_req, res) => res.json(await emails.listEmails())));
admin.post(
  "/emails/test",
  route(async (req, res) => res.json(await emails.sendTestEmail(req.user!)))
);
admin.post(
  "/emails/:id/retry",
  route(async (req, res) => {
    await emails.retry(req.params.id);
    res.json({ success: true });
  })
);

apiRouter.use((_req, _res, next) => next(new HttpError(404, "Not found")));
