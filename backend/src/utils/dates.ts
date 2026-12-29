import type { ClientAccess, Subscription } from "../../../shared/types";

export const DAY_MS = 86_400_000;

/** A plan month is 30 days, as the site has always sold it. */
export function addPlanMonths(from: Date, months: number): Date {
  return new Date(from.getTime() + months * 30 * DAY_MS);
}

/** Works out what a client can use now. Back-to-back renewals count as one period. */
export function getClientAccess(
  subscriptions: Subscription[],
  libraryGranted: boolean,
  now = new Date()
): ClientAccess {
  const periods = subscriptions
    .filter((s) => s.status === "ACTIVE" && s.startDate && s.endDate)
    .map((s) => ({ start: Date.parse(s.startDate!), end: Date.parse(s.endDate!) }))
    .filter((p) => p.end > now.getTime())
    .sort((a, b) => a.start - b.start);
  const active = periods.length > 0 && periods[0].start <= now.getTime();
  if (!active) return { active: false, library: false, daysRemaining: 0, totalDays: 0 };

  const start = periods[0].start;
  const end = Math.max(...periods.map((p) => p.end));
  return {
    active: true,
    library: libraryGranted,
    startDate: new Date(start).toISOString(),
    endDate: new Date(end).toISOString(),
    daysRemaining: Math.ceil((end - now.getTime()) / DAY_MS),
    totalDays: Math.max(1, Math.round((end - start) / DAY_MS)),
  };
}
