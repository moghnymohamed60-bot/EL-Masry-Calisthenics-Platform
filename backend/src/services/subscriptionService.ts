import type { z } from "zod";
import type { PricingPlan, Subscription, User } from "../../../shared/types";
import type {
  RenewSubscriptionSchema,
  SignupSubscriptionSchema,
  UpdateSubscriptionSchema,
} from "../../../shared/schemas";
import type { Locale } from "../../../shared/types";
import { calculatePlanPrice, formatCurrencyPrice } from "../../../shared/pricing";
import { classifyAthleteLevel, scoreQuizAnswers } from "../../../shared/quiz";
import { kickOutbox, queueAdminEmail, queueEmail } from "../email/outbox";
import { isUniqueViolation, prisma, withTransaction, type Db } from "../storage/prisma";
import {
  toCurrency,
  toPricingPlan,
  toSubscription,
  toUser,
  toWeeklyPlan,
  weeklyPlanInclude,
} from "../storage/mappers";
import { csvCell } from "../utils/csv";
import { addPlanMonths, DAY_MS } from "../utils/dates";
import { HttpError } from "../utils/errors";
import { signSession } from "../utils/session";
import { hashPassword, type SessionResult } from "./authService";
import { getSiteBundle } from "./siteService";

type PlanChoice = z.infer<typeof RenewSubscriptionSchema>;

/** The price always comes from the database, never from the request. */
async function quotePlan(db: Db, choice: PlanChoice) {
  const [planRow, currencyRow] = await Promise.all([
    db.pricingPlan.findFirst({ where: { id: choice.planId, active: true } }),
    db.currencyConfig.findFirst({ where: { code: choice.currencyCode, enabled: true } }),
  ]);
  if (!planRow) throw new HttpError(400, "This plan is no longer available", "PLAN_UNAVAILABLE");
  if (!currencyRow) throw new HttpError(400, "This currency is not available", "CURRENCY_UNAVAILABLE");
  const plan: PricingPlan = toPricingPlan(planRow);
  const currency = toCurrency(currencyRow);
  const amount = calculatePlanPrice(plan.priceEgp, currency, plan.overrides);
  return {
    record: {
      planId: plan.id,
      planLabelAr: plan.labelAr,
      planLabelEn: plan.labelEn,
      durationMonths: plan.durationMonths,
      basePriceEgp: plan.priceEgp,
      currencyCode: currency.code,
      exchangeRateUsed: currency.rateFromEgp,
      displayedAmount: amount,
      paymentMethod: choice.paymentMethod,
    },
    label: (locale: Locale) => (locale === "ar" ? plan.labelAr : plan.labelEn),
    amount: (locale: Locale) => formatCurrencyPrice(amount, currency, locale),
  };
}

type Quote = Awaited<ReturnType<typeof quotePlan>>;

async function notifyRequest(db: Db, user: User, quote: Quote, sub: Subscription) {
  const locale = user.locale ?? "ar";
  const renewal = sub.kind === "RENEWAL";
  await queueEmail(
    db,
    renewal ? "RENEWAL_RECEIVED" : "SIGNUP_RECEIVED",
    { name: user.name, plan: quote.label(locale), amount: quote.amount(locale) },
    { to: user.email, locale }
  );
  await queueAdminEmail(
    db,
    "ADMIN_NEW_REQUEST",
    {
      renewal,
      name: user.name,
      phone: user.phone ?? "",
      email: user.email,
      level: user.level,
      plan: quote.label("en"),
      amount: quote.amount("en"),
      payment: sub.paymentMethod,
      goal: user.goal ?? "",
      injuries: user.injuries ?? "",
    },
    user.email
  );
}

export async function signUp(
  input: z.infer<typeof SignupSubscriptionSchema>
): Promise<SessionResult & { subscription: Subscription }> {
  const { quizConfig } = await getSiteBundle();
  const quizScore = scoreQuizAnswers(quizConfig.questions, input.quizAnswers);
  if (quizScore === null) throw new HttpError(400, "Please answer every quiz question", "QUIZ_INCOMPLETE");
  const level = classifyAthleteLevel(
    quizScore,
    quizConfig.intermediateThreshold,
    quizConfig.advancedThreshold
  );
  const passwordHash = await hashPassword(input.password);
  const profile = {
    age: input.age ?? null,
    heightCm: input.heightCm ?? null,
    weightKg: input.weightKg ?? null,
    goal: input.goal || null,
    injuries: input.injuries || null,
    quizScore,
    quizAnswers: input.quizAnswers,
  };

  try {
    const result = await withTransaction(async (tx) => {
      const quote = await quotePlan(tx, input);
      const user = await tx.user.create({
        data: {
          ...profile,
          email: input.clientEmail,
          name: input.clientName,
          phone: input.clientPhone,
          locale: input.locale,
          level,
          passwordHash,
        },
      });
      const sub = toSubscription(
        await tx.subscription.create({
          data: {
            ...profile,
            ...quote.record,
            userId: user.id,
            clientName: user.name,
            clientPhone: input.clientPhone,
            clientEmail: user.email,
            assessedLevel: level,
          },
        })
      );
      await notifyRequest(tx, toUser(user), quote, sub);
      return { user, sub };
    });
    kickOutbox();
    return {
      token: await signSession(result.user),
      user: toUser(result.user),
      subscription: result.sub,
    };
  } catch (error) {
    // An existing account is never changed by an unauthenticated request.
    if (isUniqueViolation(error)) {
      throw new HttpError(409, "This email already has an account. Sign in to renew.", "EMAIL_TAKEN");
    }
    throw error;
  }
}

/** Creates a renewal request, or updates the one still waiting. Only the coach can activate it. */
export async function requestRenewal(userId: string, choice: PlanChoice): Promise<Subscription> {
  const sub = await withTransaction(async (tx) => {
    const row = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    if (row.role !== "CLIENT") throw new HttpError(403, "Only client accounts can renew");
    const quote = await quotePlan(tx, choice);
    const [pending, previous] = await Promise.all([
      tx.subscription.findFirst({ where: { userId, status: "PENDING" }, orderBy: { createdAt: "desc" } }),
      tx.subscription.count({ where: { userId, status: { not: "PENDING" } } }),
    ]);
    if (pending) {
      const unchanged =
        pending.planId === quote.record.planId &&
        pending.currencyCode === quote.record.currencyCode &&
        pending.paymentMethod === quote.record.paymentMethod;
      if (unchanged) return toSubscription(pending);
    }
    const saved = toSubscription(
      pending
        ? await tx.subscription.update({ where: { id: pending.id }, data: quote.record })
        : await tx.subscription.create({
            data: {
              ...quote.record,
              kind: previous ? "RENEWAL" : "NEW",
              userId,
              clientName: row.name,
              clientPhone: row.phone ?? "",
              clientEmail: row.email,
              age: row.age,
              heightCm: row.heightCm,
              weightKg: row.weightKg,
              goal: row.goal,
              injuries: row.injuries,
              assessedLevel: row.level,
              quizScore: row.quizScore ?? 0,
              quizAnswers: row.quizAnswers ?? {},
            },
          })
    );
    await notifyRequest(tx, toUser(row), quote, saved);
    return saved;
  });
  kickOutbox();
  const { notes: _notes, ...visible } = sub;
  return visible;
}

export async function listSubscriptions() {
  const [subs, plans] = await Promise.all([
    prisma.subscription.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.weeklyPlan.findMany({ include: weeklyPlanInclude, orderBy: { updatedAt: "desc" } }),
  ]);
  return { subscriptions: subs.map(toSubscription), weeklyPlans: plans.map(toWeeklyPlan) };
}

export async function updateSubscription(
  input: z.infer<typeof UpdateSubscriptionSchema>
): Promise<Subscription> {
  const { id, status, extendDays, ...fields } = input;
  const now = new Date();

  const updated = await withTransaction(async (tx) => {
    // The lock keeps two admin tabs from activating or extending the same row twice.
    await tx.$queryRaw`SELECT id FROM Subscription WHERE id = ${id} FOR UPDATE`;
    const current = await tx.subscription.findUnique({ where: { id }, include: { user: true } });
    if (!current) throw new HttpError(404, "Subscription not found");
    const data: Parameters<typeof tx.subscription.update>[0]["data"] = { ...fields };
    const statusChanged = status !== undefined && status !== current.status;
    let { startDate, endDate } = current;

    if (statusChanged) {
      data.status = status;
      if (status === "PENDING") {
        data.paidAt = null;
        startDate = endDate = null;
      }
      if (status === "PAID" || status === "ACTIVE") data.paidAt = current.paidAt ?? now;
      if (status === "ACTIVE" && (!endDate || endDate <= now)) {
        // A renewal paid early starts when the running subscription ends, so no days are lost.
        const running = current.userId
          ? await tx.subscription.findFirst({
              where: { userId: current.userId, id: { not: id }, status: "ACTIVE", endDate: { gt: now } },
              orderBy: { endDate: "desc" },
            })
          : null;
        startDate = running?.endDate ?? now;
        endDate = addPlanMonths(startDate, current.durationMonths);
      }
      if (status === "EXPIRED" && endDate && endDate > now) endDate = now;
    }
    if (extendDays) {
      if (!endDate) throw new HttpError(400, "Activate the subscription before extending it");
      endDate = new Date(Math.max(endDate.getTime(), now.getTime()) + extendDays * DAY_MS);
      if (!statusChanged && current.status === "EXPIRED") data.status = "ACTIVE";
    }
    data.startDate = startDate;
    data.endDate = endDate;

    const saved = await tx.subscription.update({ where: { id }, data });
    if (fields.assessedLevel && current.userId) {
      await tx.user.update({ where: { id: current.userId }, data: { level: fields.assessedLevel } });
    }

    if (statusChanged && (status === "PAID" || status === "ACTIVE")) {
      const locale = (current.user?.locale ?? "ar") as Locale;
      const plan = locale === "ar" ? saved.planLabelAr : saved.planLabelEn;
      const options = { to: saved.clientEmail, locale };
      if (status === "PAID") {
        const currency = await tx.currencyConfig.findUnique({ where: { code: saved.currencyCode } });
        const amount = currency
          ? formatCurrencyPrice(Number(saved.displayedAmount), toCurrency(currency), locale)
          : `${saved.displayedAmount} ${saved.currencyCode}`;
        await queueEmail(tx, "PAYMENT_CONFIRMED", { name: saved.clientName, plan, amount }, {
          ...options,
          dedupeKey: `paid:${id}`,
        });
      } else {
        await queueEmail(
          tx,
          "SUBSCRIPTION_ACTIVATED",
          { name: saved.clientName, plan, start: startDate!, end: endDate! },
          { ...options, dedupeKey: `activated:${id}:${startDate!.toISOString()}` }
        );
      }
    }
    return toSubscription(saved);
  });
  kickOutbox();
  return updated;
}

export async function deleteSubscription(id: string): Promise<void> {
  const { count } = await prisma.subscription.deleteMany({ where: { id } });
  if (!count) throw new HttpError(404, "Subscription not found");
}

export async function exportSubscriptionsCsv(): Promise<string> {
  const { subscriptions } = await listSubscriptions();
  const header = [
    "ID", "Type", "Client Name", "Phone", "Email", "Plan", "Level", "Quiz Score", "Goal",
    "Base Price EGP", "Currency", "Displayed Amount", "Payment Method", "Status", "Paid On",
    "Start Date", "End Date", "Requested On",
  ];
  const day = (value?: string) => value?.slice(0, 10) ?? "";
  const rows = subscriptions.map((s) => [
    s.id, s.kind, s.clientName, s.clientPhone, s.clientEmail, s.planLabelEn, s.assessedLevel,
    s.quizScore, s.goal, s.basePriceEgp, s.currencyCode, s.displayedAmount, s.paymentMethod,
    s.status, day(s.paidAt), day(s.startDate), day(s.endDate), day(s.createdAt),
  ]);
  // The byte order mark makes Excel read Arabic names correctly.
  return "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
