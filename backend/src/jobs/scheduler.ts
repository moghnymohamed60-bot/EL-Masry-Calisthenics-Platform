/** Background work: email delivery, subscription expiry and reminders, exchange rates, clean-up. */
import type { Locale } from "../../../shared/types";
import { kickOutbox, processOutbox, queueEmail } from "../email/outbox";
import { syncExchangeRates, getSiteBundle } from "../services/siteService";
import { prisma, withTransaction } from "../storage/prisma";
import { DAY_MS } from "../utils/dates";

const REMINDER_DAYS = [1, 3, 7];
const OUTBOX_INTERVAL = 20_000;
const MAINTENANCE_INTERVAL = 15 * 60_000;

/** Ends subscriptions whose last day has passed, and tells clients who have nothing newer. */
export async function expireSubscriptions(now = new Date()): Promise<number> {
  const due = await prisma.subscription.findMany({
    where: { status: "ACTIVE", endDate: { lte: now } },
    include: { user: true },
  });
  for (const sub of due) {
    await withTransaction(async (tx) => {
      const { count } = await tx.subscription.updateMany({
        where: { id: sub.id, status: "ACTIVE", endDate: { lte: now } },
        data: { status: "EXPIRED" },
      });
      if (!count || (await hasLaterPeriod(sub, now))) return;
      await queueEmail(tx, "SUBSCRIPTION_EXPIRED", { name: sub.clientName, end: sub.endDate! }, {
        to: sub.clientEmail,
        locale: (sub.user?.locale ?? "ar") as Locale,
        dedupeKey: `expired:${sub.id}:${sub.endDate!.toISOString()}`,
      });
    });
  }
  return due.length;
}

/** Sends one reminder at 7, 3 and 1 days before the end. */
export async function sendExpiryReminders(now = new Date()): Promise<void> {
  const soon = await prisma.subscription.findMany({
    where: {
      status: "ACTIVE",
      startDate: { lte: now },
      endDate: { gt: now, lte: new Date(now.getTime() + Math.max(...REMINDER_DAYS) * DAY_MS) },
    },
    include: { user: true },
  });
  for (const sub of soon) {
    if (await hasLaterPeriod(sub, now)) continue;
    const days = Math.ceil((sub.endDate!.getTime() - now.getTime()) / DAY_MS);
    // After downtime only the most recent reminder that is due goes out.
    const step = REMINDER_DAYS.find((d) => days <= d)!;
    await queueEmail(prisma, "EXPIRY_REMINDER", { name: sub.clientName, days, end: sub.endDate! }, {
      to: sub.clientEmail,
      locale: (sub.user?.locale ?? "ar") as Locale,
      dedupeKey: `reminder:${sub.id}:${sub.endDate!.toISOString()}:${step}`,
    });
  }
}

/** True when a renewal is already active or paid, so the client needs no nudge. */
async function hasLaterPeriod(sub: { id: string; userId: string | null; endDate: Date | null }, now: Date) {
  if (!sub.userId) return false;
  const count = await prisma.subscription.count({
    where: {
      userId: sub.userId,
      id: { not: sub.id },
      OR: [{ status: "PAID" }, { status: "ACTIVE", endDate: { gt: sub.endDate ?? now } }],
    },
  });
  return count > 0;
}

async function syncRatesDaily(): Promise<void> {
  const { lastRateSync, currencies } = await getSiteBundle();
  const stale = !lastRateSync || Date.now() - Date.parse(lastRateSync) > DAY_MS;
  if (stale && currencies.some((c) => c.isAutoRate)) await syncExchangeRates();
}

async function cleanUp(now = new Date()): Promise<void> {
  await prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: now } } });
  await prisma.emailOutbox.deleteMany({
    where: { status: { in: ["SENT", "FAILED"] }, createdAt: { lt: new Date(now.getTime() - 90 * DAY_MS) } },
  });
}

export async function runMaintenance(): Promise<void> {
  // One failing step must not stop the others.
  for (const step of [expireSubscriptions, sendExpiryReminders, syncRatesDaily, cleanUp]) {
    try {
      await step();
    } catch (error) {
      console.error(`[jobs] ${step.name} failed:`, error);
    }
  }
  kickOutbox();
}

/** Returns a function that stops the timers and waits for the current delivery run. */
export function startScheduler(): () => Promise<unknown> {
  const outbox = setInterval(kickOutbox, OUTBOX_INTERVAL);
  const maintenance = setInterval(() => void runMaintenance(), MAINTENANCE_INTERVAL);
  void runMaintenance();
  return () => {
    clearInterval(outbox);
    clearInterval(maintenance);
    return processOutbox().catch(() => undefined);
  };
}
