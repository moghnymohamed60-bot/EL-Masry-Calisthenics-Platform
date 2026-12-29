import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { calculatePlanPrice, formatCurrencyPrice } from "../../../../shared/pricing";
import type { Subscription, User } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { api, errorMessage } from "../../lib/api";
import { formatDate, label, num, PAYMENT_METHODS, STATUSES, whatsappLink } from "../../lib/format";
import { CurrencySwitcher } from "../layout/CurrencySwitcher";
import { Button, Notice } from "../ui/form";

export function SubscriptionTab({
  user,
  subscriptions,
  readOnly,
  onChanged,
}: {
  user: User;
  subscriptions: Subscription[];
  readOnly: boolean;
  onChanged: () => Promise<void>;
}) {
  const { lang, currency, currencies, pricingPlans, siteConfig } = useApp();
  const ar = lang === "ar";
  const lastPlan = pricingPlans.find((p) => p.id === subscriptions[0]?.planId);
  const [planId, setPlanId] = useState((lastPlan ?? pricingPlans[0])?.id ?? "");
  const [method, setMethod] = useState<"WHATSAPP" | "INSTAPAY">("WHATSAPP");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const waiting = subscriptions.find((s) => s.status === "PENDING" || s.status === "PAID");

  const amount = (s: Subscription) => {
    const config = currencies.find((c) => c.code === s.currencyCode);
    return config
      ? formatCurrencyPrice(s.displayedAmount, config, lang)
      : `${num(s.displayedAmount, lang)} ${s.currencyCode}`;
  };

  const renew = async () => {
    setBusy(true);
    setError("");
    try {
      await api.renew({ planId, currencyCode: currency.code, paymentMethod: method });
      await onChanged();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {waiting && (
        <Notice kind="info">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>
              {waiting.status === "PAID"
                ? ar
                  ? `تم تأكيد دفع باقة ${waiting.planLabelAr}. سيفعّلها الكابتن قريباً.`
                  : `Payment for ${waiting.planLabelEn} is confirmed. The coach will activate it soon.`
                : ar
                  ? `طلبك لباقة ${waiting.planLabelAr} بقيمة ${amount(waiting)} بانتظار الدفع. اتفق مع الكابتن على واتساب وسيفعّلها بعد التأكيد.`
                  : `Your request for ${waiting.planLabelEn} at ${amount(waiting)} is awaiting payment. Arrange it with the coach on WhatsApp, and it will be activated once confirmed.`}
            </p>
            {!readOnly && waiting.status === "PENDING" && (
              <a
                href={whatsappLink(
                  siteConfig.contact.whatsappNumber,
                  ar
                    ? `مرحباً كابتن المصري، أنا ${user.name}. أريد دفع اشتراك باقة ${waiting.planLabelAr} بقيمة ${amount(waiting)} (${PAYMENT_METHODS[waiting.paymentMethod].ar}).`
                    : `Hello Coach EL Masry, this is ${user.name}. I want to pay for ${waiting.planLabelEn}, ${amount(waiting)} (${PAYMENT_METHODS[waiting.paymentMethod].en}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-brand-navy text-white text-sm font-black inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{ar ? "أكمل على واتساب" : "Continue on WhatsApp"}</span>
              </a>
            )}
          </div>
        </Notice>
      )}

      {!readOnly && !waiting && (
        <section className="rounded-3xl border-2 border-brand-black bg-white p-4 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl sm:text-2xl font-black">
              {subscriptions.length ? (ar ? "تجديد الاشتراك" : "Renew your subscription") : ar ? "اختر باقتك" : "Choose your plan"}
            </h2>
            <CurrencySwitcher />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {pricingPlans.map((plan) => {
              const chosen = plan.id === planId;
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => setPlanId(plan.id)}
                  className={`text-start p-5 rounded-2xl border-2 space-y-1 ${
                    chosen
                      ? "bg-brand-black text-white border-brand-blue shadow-glow"
                      : "bg-brand-grey border-brand-grey-mid hover:border-brand-blue"
                  }`}
                >
                  <span className="block text-sm font-black">{ar ? plan.labelAr : plan.labelEn}</span>
                  <span className="block text-2xl font-black">
                    {formatCurrencyPrice(calculatePlanPrice(plan.priceEgp, currency, plan.overrides), currency, lang)}
                  </span>
                  {plan.savingPercent > 0 && (
                    <span className="block text-xs font-bold">
                      {ar ? `توفير ${num(plan.savingPercent, lang)}٪` : `Save ${plan.savingPercent}%`}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <fieldset>
            <legend className="text-xs font-black mb-2">{ar ? "كيف تفضل الدفع؟" : "How would you like to pay?"}</legend>
            <div className="flex flex-wrap gap-2">
              {(["WHATSAPP", "INSTAPAY"] as const).map((m) => (
                <Button key={m} look={method === m ? "dark" : "light"} aria-pressed={method === m} onClick={() => setMethod(m)}>
                  {label(PAYMENT_METHODS, m, lang)}
                </Button>
              ))}
            </div>
          </fieldset>
          <p className="text-xs text-brand-black/75">
            {ar
              ? "بعد الطلب تتفق مع الكابتن على الدفع في واتساب. إذا كان اشتراكك سارياً تُضاف المدة الجديدة بعد نهايته."
              : "After the request you arrange payment with the coach on WhatsApp. If your subscription is still running, the new period starts when it ends."}
          </p>
          {error && <Notice kind="error">{error}</Notice>}
          <Button onClick={renew} disabled={busy || !planId} className="w-full sm:w-auto py-3.5 px-8">
            {busy ? (ar ? "جاري الإرسال..." : "Sending...") : ar ? "إرسال طلب الاشتراك" : "Send subscription request"}
          </Button>
        </section>
      )}

      <section className="rounded-3xl border-2 border-brand-black bg-white p-4 sm:p-8 space-y-4">
        <h2 className="text-xl font-black">{ar ? "سجل الاشتراكات" : "Subscription history"}</h2>
        {subscriptions.length === 0 ? (
          <p className="text-sm">{ar ? "لا توجد اشتراكات بعد." : "No subscriptions yet."}</p>
        ) : (
          <ul className="divide-y-2 divide-brand-grey">
            {subscriptions.map((s) => (
              <li key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div>
                  <p className="font-black">{ar ? s.planLabelAr : s.planLabelEn}</p>
                  <p className="text-xs text-brand-black/75">
                    {s.startDate
                      ? `${formatDate(s.startDate, lang)} - ${formatDate(s.endDate, lang)}`
                      : `${ar ? "طُلب في" : "Requested"} ${formatDate(s.createdAt, lang)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 font-bold">
                  <span>{amount(s)}</span>
                  <span className="px-2.5 py-1 rounded-full bg-brand-navy text-white text-xs">{label(STATUSES, s.status, lang)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
