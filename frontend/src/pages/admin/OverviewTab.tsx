import { CalendarClock, Hourglass, Users, Wallet } from "lucide-react";
import { calculatePlanPrice, formatCurrencyPrice } from "../../../../shared/pricing";
import type { Subscription } from "../../../../shared/types";
import { Button } from "../../components/ui/form";
import { formatDate, label, LEVELS, num } from "../../lib/format";
import { Card, useAdmin } from "./admin";

const DAY = 86_400_000;

export function OverviewTab({ onTab }: { onTab: (tab: string) => void }) {
  const { tx, lang, subscriptions, weeklyPlans, site, openPlanFor } = useAdmin();
  const now = Date.now();
  const running = subscriptions.filter(
    (s) => s.status === "ACTIVE" && s.startDate && s.endDate && Date.parse(s.startDate) <= now && Date.parse(s.endDate) > now
  );
  const waiting = subscriptions.filter((s) => s.status === "PENDING" || s.status === "PAID");
  const hasLater = (s: Subscription) =>
    subscriptions.some((o) => o.id !== s.id && o.userId === s.userId && o.status === "ACTIVE" && o.endDate! > s.endDate!);
  const ending = running.filter((s) => Date.parse(s.endDate!) - now < 7 * DAY && !hasLater(s));
  const withoutPlan = running.filter((s) => !weeklyPlans.some((p) => p.userId && p.userId === s.userId));

  // The records are newest first, so the first one per client holds the current level.
  const clients = new Map<string, Subscription>();
  for (const s of subscriptions) if (!clients.has(s.clientEmail)) clients.set(s.clientEmail, s);

  const revenue = subscriptions.filter((s) => s.paidAt).reduce((sum, s) => sum + s.basePriceEgp, 0);
  const money = (code: string) => {
    const currency = site.currencies.find((c) => c.code === code);
    return currency ? formatCurrencyPrice(calculatePlanPrice(revenue, currency), currency, lang) : "";
  };

  const tiles = [
    { icon: Users, name: tx("متدربون مفعّلون الآن", "Active clients now"), value: num(new Set(running.map((s) => s.userId ?? s.id)).size, lang) },
    { icon: Hourglass, name: tx("طلبات بانتظارك", "Requests waiting for you"), value: num(waiting.length, lang) },
    { icon: CalendarClock, name: tx("تنتهي خلال ٧ أيام", "Ending within 7 days"), value: num(ending.length, lang) },
    { icon: Wallet, name: tx("إجمالي المدفوع", "Total paid"), value: money("EGP"), detail: `≈ ${money("USD")}` },
  ];

  const list = (items: Subscription[], action: (s: Subscription) => React.ReactNode, empty: string) =>
    items.length === 0 ? (
      <p className="text-sm">{empty}</p>
    ) : (
      <ul className="divide-y-2 divide-brand-grey">
        {items.slice(0, 8).map((s) => (
          <li key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-black">{s.clientName}</p>
              <p className="text-xs text-brand-black/70">
                {tx(s.planLabelAr, s.planLabelEn)} · {s.endDate ? formatDate(s.endDate, lang) : formatDate(s.createdAt, lang)}
              </p>
            </div>
            {action(s)}
          </li>
        ))}
      </ul>
    );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiles.map(({ icon: Icon, name, value, detail }) => (
          <div key={name} className="rounded-2xl bg-white border-2 border-brand-grey-mid p-5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold">
              <span>{name}</span>
              <Icon className="w-5 h-5 text-blue-600 shrink-0" />
            </div>
            <p className="text-3xl font-black break-words">{value}</p>
            {detail && <p className="text-xs text-brand-black/70">{detail}</p>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title={tx("طلبات بانتظار الدفع أو التفعيل", "Awaiting payment or activation")}>
          {list(
            waiting,
            () => (
              <Button look="light" onClick={() => onTab("subscriptions")}>
                {tx("مراجعة", "Review")}
              </Button>
            ),
            tx("لا توجد طلبات معلقة.", "No open requests.")
          )}
        </Card>
        <Card title={tx("متدربون بدون جدول مخصص", "Active clients without a personal plan")}>
          {list(
            withoutPlan,
            (s) => (
              <Button look="light" onClick={() => openPlanFor(s.id)}>
                {tx("إنشاء جدول", "Create plan")}
              </Button>
            ),
            tx("كل المتدربين لديهم جداول.", "Every active client has a plan.")
          )}
        </Card>
        <Card title={tx("مستويات المتدربين", "Client levels")}>
          {Object.keys(LEVELS).map((level) => {
            const count = [...clients.values()].filter((s) => s.assessedLevel === level).length;
            const name = label(LEVELS, level, lang);
            return (
              <div key={level} className="space-y-1.5">
                <div className="flex justify-between text-sm font-bold">
                  <span>{name}</span>
                  <span>{num(count, lang)}</span>
                </div>
                <progress className="quiz-progress !bg-brand-grey" aria-label={name} value={count} max={Math.max(clients.size, 1)} />
              </div>
            );
          })}
        </Card>
        <Card title={tx("محتوى الموقع", "Site content")}>
          <ul className="text-sm font-bold space-y-2">
            <li>{tx(`التمارين في المكتبة: ${num(site.exercises.length, lang)}`, `Exercises in the library: ${site.exercises.length}`)}</li>
            <li>{tx(`الجداول الأسبوعية: ${num(weeklyPlans.length, lang)}`, `Weekly plans: ${weeklyPlans.length}`)}</li>
            <li>
              {tx("آخر تحديث لأسعار الصرف: ", "Exchange rates last updated: ")}
              {formatDate(site.lastRateSync, lang)}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
