/** Public site content: CMS text, plans, currencies, exercises, quiz and transformations. */
import type {
  CurrencyConfig,
  Exercise,
  PricingPlan,
  QuizConfig,
  SiteBundle,
  SiteContent,
  Transformation,
} from "../../../shared/types";
import { Prisma } from "@prisma/client";
import { prisma, type Db } from "./prisma";
import { toCurrency, toExercise, toJson, toPricingPlan, toTransformation } from "./mappers";

async function getSetting<T>(db: Db, key: string): Promise<T | null> {
  const row = await db.setting.findUnique({ where: { key } });
  return row ? (row.value as T) : null;
}

export async function saveSetting(db: Db, key: "site" | "quiz" | "rates", value: unknown) {
  await db.setting.upsert({
    where: { key },
    create: { key, value: toJson(value) },
    update: { value: toJson(value) },
  });
}

export async function isSiteSeeded(db: Db = prisma): Promise<boolean> {
  return (await db.setting.count({ where: { key: "site" } })) > 0;
}

export async function readSiteBundle(db: Db = prisma): Promise<SiteBundle> {
  const [site, quiz, rates, plans, currencies, exercises, transformations] = await Promise.all([
    getSetting<SiteContent>(db, "site"),
    getSetting<QuizConfig>(db, "quiz"),
    getSetting<{ lastSync?: string }>(db, "rates"),
    db.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } }),
    db.currencyConfig.findMany({ orderBy: { sortOrder: "asc" } }),
    db.exercise.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    db.transformation.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
  ]);
  if (!site || !quiz) throw new Error("The site content is missing. Run: npm run db:seed");
  return {
    siteConfig: site,
    quizConfig: quiz,
    lastRateSync: rates?.lastSync,
    pricingPlans: plans.map(toPricingPlan),
    currencies: currencies.map(toCurrency),
    exercises: exercises.map(toExercise),
    transformations: transformations.map(toTransformation),
  };
}

/** Plans are never deleted, because past subscriptions refer to them. Missing ones are hidden. */
export async function savePricingPlans(db: Db, plans: PricingPlan[]) {
  await db.pricingPlan.updateMany({
    where: { id: { notIn: plans.map((p) => p.id) } },
    data: { active: false },
  });
  for (const plan of plans) {
    const { id, ...fields } = plan;
    const data = {
      ...fields,
      overrides: toJson(plan.overrides),
      featuresAr: toJson(plan.featuresAr),
      featuresEn: toJson(plan.featuresEn),
    };
    await db.pricingPlan.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
}

export async function saveCurrencies(db: Db, currencies: CurrencyConfig[]) {
  await db.currencyConfig.deleteMany({ where: { code: { notIn: currencies.map((c) => c.code) } } });
  for (const { code, ...data } of currencies) {
    await db.currencyConfig.upsert({ where: { code }, create: { code, ...data }, update: data });
  }
}

export async function saveExercises(db: Db, exercises: Exercise[]) {
  await db.exercise.deleteMany({ where: { id: { notIn: exercises.map((e) => e.id) } } });
  for (const [sortOrder, exercise] of exercises.entries()) {
    const { id, ...fields } = exercise;
    const data = {
      ...fields,
      sortOrder,
      downloadUrl: exercise.downloadUrl ?? null,
      videoSeries: exercise.videoSeries ? toJson(exercise.videoSeries) : Prisma.DbNull,
      photos: toJson(exercise.photos),
      cuesAr: toJson(exercise.cuesAr),
      cuesEn: toJson(exercise.cuesEn),
    };
    await db.exercise.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
}

export async function saveTransformations(db: Db, items: Transformation[]) {
  await db.transformation.deleteMany({ where: { id: { notIn: items.map((t) => t.id) } } });
  for (const [sortOrder, item] of items.entries()) {
    const { id, ...fields } = item;
    const data = { ...fields, sortOrder, videoUrl: item.videoUrl ?? null };
    await db.transformation.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
}
