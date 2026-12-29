/** The admin's view of outgoing email: log, retry and a test message. */
import type { EmailLogEntry, Locale } from "../../../shared/types";
import { env } from "../config/env";
import { kickOutbox, processOutbox, queueEmail, retryEmail, verifySmtp } from "../email/outbox";
import { prisma } from "../storage/prisma";
import { toEmailLogEntry } from "../storage/mappers";
import { HttpError } from "../utils/errors";

export async function listEmails(): Promise<{
  configured: boolean;
  from?: string;
  emails: EmailLogEntry[];
}> {
  const rows = await prisma.emailOutbox.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    // The bodies stay on the server.
    select: {
      id: true,
      type: true,
      toEmail: true,
      subject: true,
      status: true,
      attempts: true,
      lastError: true,
      createdAt: true,
      sentAt: true,
    },
  });
  return { configured: env.smtpConfigured, from: env.MAIL_FROM, emails: rows.map(toEmailLogEntry) };
}

export async function sendTestEmail(admin: { email: string; locale: string }): Promise<{ to: string }> {
  if (!env.smtpConfigured) {
    throw new HttpError(409, "Set SMTP_HOST and the other mail settings on the server first", "SMTP_MISSING");
  }
  const problem = await verifySmtp();
  if (problem) throw new HttpError(502, `The mail server refused the connection: ${problem}`, "SMTP_FAILED");
  const dedupeKey = `test:${admin.email}:${Date.now()}`;
  await queueEmail(prisma, "TEST", {}, { to: admin.email, locale: admin.locale as Locale, dedupeKey });
  // The second call covers a run that had already passed its last query.
  await processOutbox();
  await processOutbox();
  const row = await prisma.emailOutbox.findUniqueOrThrow({ where: { dedupeKey } });
  if (row.status !== "SENT") {
    throw new HttpError(502, `The email was not accepted: ${row.lastError ?? row.status}`, "SMTP_FAILED");
  }
  return { to: admin.email };
}

export async function retry(id: string): Promise<void> {
  if (!(await retryEmail(id))) throw new HttpError(409, "This email cannot be sent again");
  kickOutbox();
}
