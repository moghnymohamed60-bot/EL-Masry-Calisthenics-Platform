/** Database rows <-> the API types in shared/types. Password hashes never pass through here. */
import type { Prisma } from "@prisma/client";
import type {
  CurrencyConfig,
  EmailLogEntry,
  Exercise,
  PricingPlan,
  Subscription,
  Transformation,
  User,
  WeeklyPlan,
} from "../../../shared/types";

/** Prisma types JSON columns as JsonValue. Their shape is checked by zod before every write. */
const json = <T>(value: unknown): T => value as T;
export const toJson = (value: unknown): Prisma.InputJsonValue => value as Prisma.InputJsonValue;
const iso = (date: Date | null) => date?.toISOString();
const orUndefined = <T>(value: T | null): T | undefined => value ?? undefined;

export function toUser(u: Prisma.UserGetPayload<object>): User {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    phone: orUndefined(u.phone),
    role: u.role as User["role"],
    forcePasswordChange: u.forcePasswordChange,
    age: orUndefined(u.age),
    heightCm: orUndefined(u.heightCm),
    weightKg: orUndefined(u.weightKg),
    goal: orUndefined(u.goal),
    injuries: orUndefined(u.injuries),
    level: u.level as User["level"],
    quizScore: orUndefined(u.quizScore),
    photoUrl: orUndefined(u.photoUrl),
    locale: u.locale as User["locale"],
    createdAt: u.createdAt.toISOString(),
  };
}

export function toSubscription(s: Prisma.SubscriptionGetPayload<object>): Subscription {
  return {
    id: s.id,
    userId: orUndefined(s.userId),
    kind: s.kind as Subscription["kind"],
    clientName: s.clientName,
    clientPhone: s.clientPhone,
    clientEmail: s.clientEmail,
    age: orUndefined(s.age),
    heightCm: orUndefined(s.heightCm),
    weightKg: orUndefined(s.weightKg),
    goal: orUndefined(s.goal),
    injuries: orUndefined(s.injuries),
    assessedLevel: s.assessedLevel as Subscription["assessedLevel"],
    quizScore: s.quizScore,
    quizAnswers: json(s.quizAnswers),
    planId: s.planId,
    planLabelEn: s.planLabelEn,
    planLabelAr: s.planLabelAr,
    durationMonths: s.durationMonths,
    basePriceEgp: Number(s.basePriceEgp),
    currencyCode: s.currencyCode,
    exchangeRateUsed: Number(s.exchangeRateUsed),
    displayedAmount: Number(s.displayedAmount),
    paymentMethod: s.paymentMethod as Subscription["paymentMethod"],
    status: s.status as Subscription["status"],
    startDate: iso(s.startDate),
    endDate: iso(s.endDate),
    paidAt: iso(s.paidAt),
    notes: orUndefined(s.notes),
    createdAt: s.createdAt.toISOString(),
  };
}

export function toPricingPlan(p: Prisma.PricingPlanGetPayload<object>): PricingPlan {
  return {
    id: p.id,
    slug: p.slug,
    durationMonths: p.durationMonths,
    labelAr: p.labelAr,
    labelEn: p.labelEn,
    priceEgp: Number(p.priceEgp),
    isBestValue: p.isBestValue,
    savingPercent: p.savingPercent,
    sortOrder: p.sortOrder,
    overrides: json(p.overrides),
    featuresAr: json(p.featuresAr),
    featuresEn: json(p.featuresEn),
    active: p.active,
  };
}

export function toCurrency(c: Prisma.CurrencyConfigGetPayload<object>): CurrencyConfig {
  const { updatedAt: _updatedAt, ...rest } = c;
  return { ...rest, rateFromEgp: Number(c.rateFromEgp) };
}

export function toExercise(e: Prisma.ExerciseGetPayload<object>): Exercise {
  return {
    id: e.id,
    slug: e.slug,
    titleAr: e.titleAr,
    titleEn: e.titleEn,
    descriptionAr: e.descriptionAr,
    descriptionEn: e.descriptionEn,
    level: e.level as Exercise["level"],
    muscleGroup: e.muscleGroup,
    skill: e.skill,
    videoUrl: e.videoUrl,
    downloadUrl: orUndefined(e.downloadUrl),
    videoSeries: json(e.videoSeries ?? undefined),
    thumbnailUrl: e.thumbnailUrl,
    photos: json(e.photos),
    cuesAr: json(e.cuesAr),
    cuesEn: json(e.cuesEn),
    featured: e.featured,
  };
}

export function toTransformation(t: Prisma.TransformationGetPayload<object>): Transformation {
  return {
    id: t.id,
    clientNameAr: t.clientNameAr,
    clientNameEn: t.clientNameEn,
    durationAr: t.durationAr,
    durationEn: t.durationEn,
    quoteAr: t.quoteAr,
    quoteEn: t.quoteEn,
    beforePhoto: t.beforePhoto,
    afterPhoto: t.afterPhoto,
    videoUrl: orUndefined(t.videoUrl),
    levelAchieved: t.levelAchieved,
    featured: t.featured,
  };
}

export const weeklyPlanInclude = {
  user: { select: { name: true } },
  subscription: { select: { startDate: true, endDate: true } },
} satisfies Prisma.WeeklyPlanInclude;

export function toWeeklyPlan(
  w: Prisma.WeeklyPlanGetPayload<{ include: typeof weeklyPlanInclude }>
): WeeklyPlan {
  return {
    id: w.id,
    titleAr: w.titleAr,
    titleEn: w.titleEn,
    weekNumber: w.weekNumber,
    targetLevel: orUndefined(w.targetLevel) as WeeklyPlan["targetLevel"],
    userId: orUndefined(w.userId),
    subscriptionId: orUndefined(w.subscriptionId),
    clientName: w.user?.name,
    subscriptionStartDate: iso(w.subscription?.startDate ?? null),
    subscriptionEndDate: iso(w.subscription?.endDate ?? null),
    libraryAccessGranted: w.libraryAccessGranted,
    notesAr: orUndefined(w.notesAr),
    notesEn: orUndefined(w.notesEn),
    days: json(w.days),
    active: w.active,
    updatedAt: w.updatedAt.toISOString(),
  };
}

export function toEmailLogEntry(
  e: Pick<
    Prisma.EmailOutboxGetPayload<object>,
    "id" | "type" | "toEmail" | "subject" | "status" | "attempts" | "lastError" | "createdAt" | "sentAt"
  >
): EmailLogEntry {
  return {
    id: e.id,
    type: e.type,
    toEmail: e.toEmail,
    subject: e.subject,
    status: e.status as EmailLogEntry["status"],
    attempts: e.attempts,
    lastError: orUndefined(e.lastError),
    createdAt: e.createdAt.toISOString(),
    sentAt: iso(e.sentAt),
  };
}
