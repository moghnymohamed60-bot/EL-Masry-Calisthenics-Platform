import type { CookieOptions } from "express";
import { SignJWT, jwtVerify } from "jose";
import { env } from "../config/env";

const SECRET = new TextEncoder().encode(env.JWT_SECRET);
const SESSION_DAYS = 7;

/** The __Host- prefix makes browsers refuse the cookie unless it is Secure and set by this exact host. */
export const SESSION_COOKIE = env.isHttps ? "__Host-elmasry_session" : "elmasry_session";

export const sessionCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.isHttps,
  sameSite: "lax",
  path: "/",
};
export const sessionMaxAge = SESSION_DAYS * 86_400_000;

/** The token only names the user. Role and status are read from the database on every request. */
export function signSession(user: { id: string; tokenVersion: number }): Promise<string> {
  return new SignJWT({ v: user.tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(SECRET);
}

export async function readSession(token: string): Promise<{ userId: string; version: number } | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET, { algorithms: ["HS256"] });
    return payload.sub && typeof payload.v === "number"
      ? { userId: payload.sub, version: payload.v }
      : null;
  } catch {
    return null;
  }
}
