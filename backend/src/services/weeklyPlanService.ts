import type { z } from "zod";
import type { Locale, WeeklyPlan } from "../../../shared/types";
import type { WeeklyPlanSchema } from "../../../shared/schemas";
import { kickOutbox, queueEmail } from "../email/outbox";
import { withTransaction, prisma } from "../storage/prisma";
import { toJson, toWeeklyPlan, weeklyPlanInclude } from "../storage/mappers";
import { HttpError } from "../utils/errors";

export async function saveWeeklyPlan(input: z.infer<typeof WeeklyPlanSchema>): Promise<WeeklyPlan> {
  const { id, subscriptionId, days, ...fields } = input;
  const saved = await withTransaction(async (tx) => {
    const sub = subscriptionId
      ? await tx.subscription.findUnique({ where: { id: subscriptionId }, include: { user: true } })
      : null;
    if (subscriptionId && !sub) throw new HttpError(404, "Subscription not found");
    // Without an account the plan would turn into a template that every client can see.
    if (sub && !sub.userId) throw new HttpError(400, "This subscription has no client account");
    if (id && !(await tx.weeklyPlan.count({ where: { id } }))) {
      throw new HttpError(404, "Weekly plan not found");
    }

    const data = {
      ...fields,
      targetLevel: fields.targetLevel ?? null,
      notesAr: fields.notesAr ?? null,
      notesEn: fields.notesEn ?? null,
      days: toJson(days),
      subscriptionId: sub?.id ?? null,
      userId: sub?.userId ?? null,
    };
    const row = id
      ? await tx.weeklyPlan.update({ where: { id }, data, include: weeklyPlanInclude })
      : await tx.weeklyPlan.create({ data, include: weeklyPlanInclude });

    const now = new Date();
    const hasAccess =
      sub?.userId &&
      (await tx.subscription.count({
        where: { userId: sub.userId, status: "ACTIVE", startDate: { lte: now }, endDate: { gt: now } },
      }));
    if (sub?.user && hasAccess && row.active) {
      const locale = sub.user.locale as Locale;
      // One email a day per plan, however many times the coach presses save.
      await queueEmail(
        tx,
        "PLAN_PUBLISHED",
        { name: sub.user.name, title: locale === "ar" ? row.titleAr : row.titleEn, week: row.weekNumber },
        {
          to: sub.user.email,
          locale,
          dedupeKey: `plan:${row.id}:${row.weekNumber}:${now.toISOString().slice(0, 10)}`,
        }
      );
    }
    return row;
  });
  kickOutbox();
  return toWeeklyPlan(saved);
}

export async function deleteWeeklyPlan(id: string): Promise<void> {
  const { count } = await prisma.weeklyPlan.deleteMany({ where: { id } });
  if (!count) throw new HttpError(404, "Weekly plan not found");
}
