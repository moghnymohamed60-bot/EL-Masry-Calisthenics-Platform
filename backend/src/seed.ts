/** First-run content. Safe to run at every start: it only fills what is missing. */
import bcrypt from "bcryptjs";
import {
  INITIAL_CURRENCIES,
  INITIAL_EXERCISES,
  INITIAL_PRICING_PLANS,
  INITIAL_QUIZ_CONFIG,
  INITIAL_SITE_CONFIG,
  INITIAL_TRANSFORMATIONS,
  INITIAL_WEEKLY_PLANS,
} from "./data/seedData";
import { EmailSchema, PasswordSchema, SiteUpdateSchema } from "../../shared/schemas";
import { env } from "./config/env";
import { prisma, withTransaction } from "./storage/prisma";
import { toJson } from "./storage/mappers";
import {
  isSiteSeeded,
  saveCurrencies,
  saveExercises,
  savePricingPlans,
  saveSetting,
  saveTransformations,
} from "./storage/siteRepository";

export async function seedContent(): Promise<boolean> {
  if (await isSiteSeeded()) return false;
  // The same rules as the admin panel, so seeded content can always be saved again.
  const content = SiteUpdateSchema.required().parse({
    siteConfig: INITIAL_SITE_CONFIG,
    pricingPlans: INITIAL_PRICING_PLANS,
    currencies: INITIAL_CURRENCIES,
    exercises: INITIAL_EXERCISES,
    quizConfig: INITIAL_QUIZ_CONFIG,
    transformations: INITIAL_TRANSFORMATIONS,
  });
  await withTransaction(async (tx) => {
    await saveSetting(tx, "site", content.siteConfig);
    await saveSetting(tx, "quiz", content.quizConfig);
    await saveSetting(tx, "rates", {});
    await savePricingPlans(tx, content.pricingPlans);
    await saveCurrencies(tx, content.currencies);
    await saveExercises(tx, content.exercises);
    await saveTransformations(tx, content.transformations);
    for (const { updatedAt: _u, days, ...plan } of INITIAL_WEEKLY_PLANS) {
      await tx.weeklyPlan.create({ data: { ...plan, days: toJson(days) } });
    }
  });
  return true;
}

/** Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD, and never touches an existing one. */
export async function ensureAdmin(): Promise<"exists" | "created" | "missing-settings"> {
  if (await prisma.user.count({ where: { role: "ADMIN" } })) return "exists";
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) return "missing-settings";
  const email = EmailSchema.parse(env.ADMIN_EMAIL);
  const password = PasswordSchema.parse(env.ADMIN_PASSWORD);
  await prisma.user.create({
    data: {
      email,
      passwordHash: await bcrypt.hash(password, 12),
      name: "EL Masry",
      role: "ADMIN",
      level: "ADVANCED",
      forcePasswordChange: true,
    },
  });
  return "created";
}

/** Sample clients for local development. env.ts refuses this flag in production. */
export async function seedDemoClients(password: string): Promise<string[]> {
  const plan = await prisma.pricingPlan.findUniqueOrThrow({ where: { slug: "3-months" } });
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();
  const samples = [
    { email: "active@demo.test", name: "Demo Active", level: "INTERMEDIATE", status: "ACTIVE" },
    { email: "pending@demo.test", name: "Demo Pending", level: "BEGINNER", status: "PENDING" },
  ];
  for (const s of samples) {
    if (await prisma.user.count({ where: { email: s.email } })) continue;
    const active = s.status === "ACTIVE";
    await prisma.user.create({
      data: {
        email: s.email,
        name: s.name,
        phone: "+201000000000",
        passwordHash,
        level: s.level,
        quizScore: 40,
        subscriptions: {
          create: {
            clientName: s.name,
            clientPhone: "+201000000000",
            clientEmail: s.email,
            assessedLevel: s.level,
            quizScore: 40,
            quizAnswers: {},
            planId: plan.id,
            planLabelAr: plan.labelAr,
            planLabelEn: plan.labelEn,
            durationMonths: plan.durationMonths,
            basePriceEgp: plan.priceEgp,
            currencyCode: "EGP",
            exchangeRateUsed: 1,
            displayedAmount: plan.priceEgp,
            status: s.status,
            startDate: active ? now : null,
            paidAt: active ? now : null,
            endDate: active ? new Date(now.getTime() + 90 * 86_400_000) : null,
          },
        },
      },
    });
  }
  return samples.map((s) => s.email);
}
