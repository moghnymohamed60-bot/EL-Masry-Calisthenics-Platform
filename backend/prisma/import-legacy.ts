/**
 * One-off import from the old prisma/database.json file.
 *
 *   npm run db:import-legacy -- /path/to/database.json
 *
 * Brings over real client accounts and their subscriptions. Site content is not
 * read, because the owner's edits are already part of the default content. The
 * built-in demo accounts and the old shared admin login are skipped. Running it
 * twice does not create duplicates.
 */
import fs from "fs";
import { SUPPORTED_CURRENCIES } from "../../shared/constants";
import { prisma, withTransaction } from "../src/storage/prisma";
import { toJson } from "../src/storage/mappers";
import { addPlanMonths } from "../src/utils/dates";

interface LegacyUser {
  id: string;
  email: string;
  passwordHash?: string;
  name: string;
  phone?: string;
  role: string;
  age?: number;
  heightCm?: number;
  weightKg?: number;
  goal?: string;
  injuries?: string;
  level?: string;
  quizScore?: number;
  createdAt?: string;
}
interface LegacySubscription {
  id: string;
  userId?: string;
  clientEmail: string;
  clientName: string;
  clientPhone: string;
  planId: string;
  planLabelAr: string;
  planLabelEn: string;
  durationMonths: number;
  basePriceEgp: number;
  currencyCode: string;
  exchangeRateUsed: number;
  displayedAmount: number;
  paymentMethod: string;
  status: string;
  startDate?: string;
  endDate?: string;
  assessedLevel: string;
  quizScore: number;
  quizAnswers?: unknown;
  goal?: string;
  notes?: string;
  createdAt?: string;
}

const DEMO_IDS = new Set(["client-1", "client-2", "client-3"]);

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Usage: npm run db:import-legacy -- /path/to/database.json");
  const legacy = JSON.parse(fs.readFileSync(file, "utf-8")) as {
    users: LegacyUser[];
    subscriptions: LegacySubscription[];
  };
  const planIds = new Set((await prisma.pricingPlan.findMany({ select: { id: true } })).map((p) => p.id));
  if (planIds.size === 0) throw new Error("Run npm run db:seed first");

  const clients = legacy.users.filter(
    (u) => u.role === "CLIENT" && !DEMO_IDS.has(u.id) && u.passwordHash
  );
  let users = 0;
  let subs = 0;
  for (const u of clients) {
    const email = u.email.trim().toLowerCase();
    if (await prisma.user.count({ where: { email } })) continue;
    await withTransaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          name: u.name,
          phone: u.phone,
          passwordHash: u.passwordHash!,
          // The old site gave every client the same starting password.
          forcePasswordChange: true,
          level: u.level ?? "BEGINNER",
          age: u.age,
          heightCm: u.heightCm,
          weightKg: u.weightKg,
          goal: u.goal,
          injuries: u.injuries,
          quizScore: u.quizScore,
          createdAt: u.createdAt ? new Date(u.createdAt) : undefined,
        },
      });
      users += 1;
      for (const s of legacy.subscriptions.filter((x) => x.userId === u.id)) {
        if (!planIds.has(s.planId)) {
          console.warn(`Skipped subscription ${s.id}: plan ${s.planId} does not exist`);
          continue;
        }
        const active = s.status === "ACTIVE" || s.status === "EXPIRED";
        const start = active && s.startDate ? new Date(s.startDate) : null;
        await tx.subscription.create({
          data: {
            userId: created.id,
            clientName: s.clientName,
            clientEmail: email,
            clientPhone: s.clientPhone,
            assessedLevel: s.assessedLevel,
            quizScore: s.quizScore,
            quizAnswers: toJson(s.quizAnswers ?? {}),
            goal: s.goal,
            planId: s.planId,
            planLabelAr: s.planLabelAr,
            planLabelEn: s.planLabelEn,
            durationMonths: s.durationMonths,
            basePriceEgp: s.basePriceEgp,
            currencyCode: SUPPORTED_CURRENCIES.some((c) => c.code === s.currencyCode) ? s.currencyCode : "EGP",
            exchangeRateUsed: s.exchangeRateUsed,
            displayedAmount: s.displayedAmount,
            paymentMethod: s.paymentMethod,
            status: s.status,
            startDate: start,
            endDate: start && (s.endDate ? new Date(s.endDate) : addPlanMonths(start, s.durationMonths)),
            paidAt: s.status === "PENDING" ? null : (start ?? new Date()),
            notes: s.notes,
            createdAt: s.createdAt ? new Date(s.createdAt) : undefined,
          },
        });
        subs += 1;
      }
    });
  }
  console.log(`Imported ${users} client account(s) and ${subs} subscription(s).`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
