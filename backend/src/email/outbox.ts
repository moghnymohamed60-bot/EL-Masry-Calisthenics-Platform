/**
 * Email outbox. Emails are stored with the change that caused them and then
 * delivered by a worker, so a mail server outage never loses a message and
 * never makes a request fail.
 */
import nodemailer from "nodemailer";
import type { Locale } from "../../../shared/types";
import { env } from "../config/env";
import { prisma, type Db } from "../storage/prisma";
import { renderEmail, type EmailData, type EmailType } from "./templates";

const MINUTE = 60_000;
/** Waits after the 1st, 2nd, ... failed attempt. Then the email is marked as failed. */
const RETRY_DELAYS = [1, 5, 15, 60, 240].map((m) => m * MINUTE);
const MAX_AGE_MS = 48 * 60 * MINUTE;
const LOCK_MS = 10 * MINUTE;
const BATCH_SIZE = 20;

const transport = env.smtpConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE ?? env.SMTP_PORT === 465,
      requireTLS: env.SMTP_REQUIRE_TLS ?? true,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 30_000,
    })
  : null;

interface QueueOptions {
  to: string;
  locale: Locale;
  replyTo?: string;
  /** A second email with the same key is silently skipped. */
  dedupeKey?: string;
}

export async function queueEmail<T extends EmailType>(
  db: Db,
  type: T,
  data: EmailData[T],
  options: QueueOptions
): Promise<void> {
  const site = await db.setting.findUnique({ where: { key: "site" } });
  const contact = (site?.value as { contact?: { whatsappNumber?: string } } | null)?.contact;
  const digits = (contact?.whatsappNumber ?? "").replace(/\D/g, "");
  const email = renderEmail(type, options.locale, data, {
    appUrl: env.APP_URL,
    whatsappUrl: `https://wa.me/${digits}`,
  });
  // skipDuplicates keeps an already queued email from aborting the caller's transaction.
  await db.emailOutbox.createMany({
    data: [{ type, toEmail: options.to, replyTo: options.replyTo, dedupeKey: options.dedupeKey, ...email }],
    skipDuplicates: true,
  });
}

/** Tells the coach: ADMIN_NOTIFY_EMAIL when set, otherwise every admin account. */
export async function queueAdminEmail<T extends EmailType>(
  db: Db,
  type: T,
  data: EmailData[T],
  replyTo?: string
): Promise<void> {
  const recipients = env.ADMIN_NOTIFY_EMAIL
    ? env.ADMIN_NOTIFY_EMAIL.split(",").map((email) => ({ email: email.trim(), locale: "ar" }))
    : await db.user.findMany({ where: { role: "ADMIN" }, select: { email: true, locale: true } });
  for (const { email, locale } of recipients) {
    if (email) await queueEmail(db, type, data, { to: email, locale: locale as Locale, replyTo });
  }
}

function describeError(error: unknown): { message: string; permanent: boolean } {
  const e = error as { message?: string; responseCode?: number; code?: string };
  // 5xx answers about the message itself will not change on a retry. Login failures (EAUTH)
  // are retried, because fixing the settings makes them pass.
  const permanent = (e.responseCode ?? 0) >= 500 && e.code !== "EAUTH" && e.code !== "ECONNECTION";
  return { message: String(e.message ?? error).slice(0, 1000), permanent };
}

async function deliver(id: string, now: Date): Promise<boolean> {
  // Claiming with a condition lets several processes share one outbox without sending twice.
  const claimed = await prisma.emailOutbox.updateMany({
    where: { id, status: "PENDING" },
    data: { status: "SENDING", lockedAt: now, attempts: { increment: 1 } },
  });
  if (claimed.count === 0) return false;

  const email = await prisma.emailOutbox.findUniqueOrThrow({ where: { id } });
  try {
    await transport!.sendMail({
      from: env.MAIL_FROM,
      to: email.toEmail,
      replyTo: email.replyTo ?? env.MAIL_REPLY_TO,
      subject: email.subject,
      html: email.html,
      text: email.text,
      messageId: `<${email.id}@${new URL(env.APP_URL).hostname}>`,
      headers: { "Auto-Submitted": "auto-generated" },
    });
    await prisma.emailOutbox.update({
      where: { id },
      data: { status: "SENT", sentAt: new Date(), lockedAt: null, lastError: null, html: "", text: "" },
    });
    return true;
  } catch (error) {
    const { message, permanent } = describeError(error);
    const delay = RETRY_DELAYS[email.attempts - 1];
    const giveUp = permanent || delay === undefined;
    await prisma.emailOutbox.update({
      where: { id },
      data: {
        status: giveUp ? "FAILED" : "PENDING",
        lockedAt: null,
        lastError: message,
        nextAttemptAt: new Date(Date.now() + (delay ?? 0)),
        ...(giveUp && email.type === "PASSWORD_RESET" ? { html: "", text: "" } : {}),
      },
    });
    console.error(`[email] ${email.type} ${id} attempt ${email.attempts} failed: ${message}`);
    return false;
  }
}

let running: Promise<number> | null = null;

/** Delivers everything that is due. Overlapping calls share one run. */
export function processOutbox(): Promise<number> {
  running ??= runOutbox().finally(() => {
    running = null;
  });
  return running;
}

async function runOutbox(): Promise<number> {
  if (!transport) return 0;
  const now = new Date();
  await prisma.emailOutbox.updateMany({
    where: { status: "SENDING", lockedAt: { lt: new Date(now.getTime() - LOCK_MS) } },
    data: { status: "PENDING", lockedAt: null },
  });
  // Two-day-old account news or an expired reset link is worse than no email.
  await prisma.emailOutbox.updateMany({
    where: { status: "PENDING", createdAt: { lt: new Date(now.getTime() - MAX_AGE_MS) } },
    data: { status: "FAILED", lastError: "Not delivered within 48 hours" },
  });

  let sent = 0;
  for (;;) {
    const due = await prisma.emailOutbox.findMany({
      where: { status: "PENDING", nextAttemptAt: { lte: new Date() } },
      orderBy: { createdAt: "asc" },
      take: BATCH_SIZE,
      select: { id: true },
    });
    for (const { id } of due) if (await deliver(id, new Date())) sent += 1;
    if (due.length < BATCH_SIZE) return sent;
  }
}

/** Starts delivery right after a change is saved, without making the request wait. */
export function kickOutbox(): void {
  processOutbox().catch((error) => console.error("[email] worker failed:", error));
}

/** Puts a failed email back in the queue. Password resets are excluded: their link has expired. */
export async function retryEmail(id: string): Promise<boolean> {
  const result = await prisma.emailOutbox.updateMany({
    where: { id, status: "FAILED", type: { not: "PASSWORD_RESET" }, html: { not: "" } },
    data: {
      status: "PENDING",
      attempts: 0,
      nextAttemptAt: new Date(),
      createdAt: new Date(),
      lastError: null,
    },
  });
  return result.count > 0;
}

export async function verifySmtp(): Promise<string | null> {
  if (!transport) return "SMTP is not configured";
  try {
    await transport.verify();
    return null;
  } catch (error) {
    return describeError(error).message;
  }
}

export function closeTransport(): void {
  transport?.close();
}
