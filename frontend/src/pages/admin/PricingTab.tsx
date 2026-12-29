import React, { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button, NumberInput } from "../../components/ui/form";
import { api, ApiError } from "../../lib/api";
import { formatDate, num } from "../../lib/format";
import { useApp } from "../../context/AppContext";
import { Card, type Field, Fields, FormButtons, pair, useAdmin } from "./admin";

const PLAN_FIELDS: Field[] = [
  ...pair("label", "اسم الباقة", "Plan name"),
  { key: "priceEgp", ar: "السعر بالجنيه المصري", en: "Price in EGP", type: "number", min: 1 },
  { key: "savingPercent", ar: "نسبة التوفير المعروضة ٪", en: "Saving shown, %", type: "number", min: 0, max: 100 },
  ...pair("features", "المميزات", "Features", { type: "lines" }),
  { key: "active", ar: "معروضة للبيع", en: "On sale", type: "check" },
  { key: "isBestValue", ar: "تمييز كأفضل قيمة", en: "Mark as best value", type: "check" },
];

export function PricingTab() {
  const { tx, lang, site, setSite, saveSite, run, busy } = useAdmin();
  const { refreshSiteData } = useApp();
  const [plans, setPlans] = useState(site.pricingPlans);
  const [currencies, setCurrencies] = useState(site.currencies);

  const setCurrency = (code: string, updates: Partial<(typeof currencies)[number]>) =>
    setCurrencies((all) => all.map((c) => (c.code === code ? { ...c, ...updates } : c)));

  const sync = () =>
    run(async () => {
      const result = await api.admin.syncRates();
      setCurrencies(result.currencies);
      setSite({ ...site, currencies: result.currencies, lastRateSync: result.lastRateSync });
      await refreshSiteData();
      if (!result.updated) throw new ApiError("RATES_UNAVAILABLE", "The exchange rate service did not answer");
    }, tx("تم تحديث أسعار الصرف.", "Exchange rates updated."));

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          void saveSite({ pricingPlans: plans }, tx("تم حفظ الباقات.", "Plans saved."));
        }}
      >
        <Card title={tx("الباقات والأسعار", "Plans and prices")}>
          {plans.map((plan, i) => {
            const codes = [...new Set(["USD", "SAR", ...Object.keys(plan.overrides)])].filter((code) => code !== "EGP");
            return (
              <fieldset key={plan.id} className="rounded-2xl border-2 border-brand-grey-mid p-4 space-y-4">
                <legend className="px-2 font-black">
                  {tx(`باقة ${num(plan.durationMonths, lang)} شهر`, `${plan.durationMonths}-month plan`)}
                </legend>
                <Fields fields={PLAN_FIELDS} value={plan} onChange={(next) => setPlans(plans.map((p, j) => (i === j ? next : p)))} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {codes.map((code) => (
                    <NumberInput
                      key={code}
                      label={tx(`سعر ثابت بعملة ${code}`, `Fixed ${code} price`)}
                      hint={tx("فارغ = حساب تلقائي", "Empty = converted")}
                      min={0}
                      step="any"
                      value={plan.overrides[code] || undefined}
                      onChange={(price) => {
                        const { [code]: _old, ...overrides } = plan.overrides;
                        if (price) overrides[code] = price;
                        setPlans(plans.map((p, j) => (i === j ? { ...p, overrides } : p)));
                      }}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
          <FormButtons save={tx("حفظ الباقات", "Save plans")} />
        </Card>
      </form>

      <form
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          void saveSite({ currencies }, tx("تم حفظ العملات.", "Currencies saved."));
        }}
      >
        <Card
          title={tx("العملات", "Currencies")}
          actions={
            <Button look="light" disabled={busy} onClick={sync}>
              <RefreshCw className="w-4 h-4" />
              {tx("تحديث أسعار الصرف الآن", "Update rates now")}
            </Button>
          }
        >
          <p className="text-sm">
            {tx("تتحدث الأسعار التلقائية يومياً. آخر تحديث: ", "Automatic rates update daily. Last update: ")}
            {formatDate(site.lastRateSync, lang)}
          </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={tx("جدول العملات", "Currency table")}>
            <table className="w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="text-start border-b-2 border-brand-grey-mid">
                  {[
                    tx("العملة", "Currency"),
                    tx("قيمة ١ جنيه", "1 EGP equals"),
                    tx("سعر تلقائي", "Automatic rate"),
                    tx("التقريب لأقرب", "Round to nearest"),
                    tx("معروضة", "Shown"),
                    tx("الافتراضية", "Default"),
                  ].map((head) => (
                    <th key={head} scope="col" className="p-2 text-start font-black">
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-grey">
                {currencies.map((c) => {
                  const name = tx(c.nameAr, c.nameEn);
                  const fixed = c.code === "EGP";
                  return (
                    <tr key={c.code}>
                      <th scope="row" className="p-2 text-start font-bold">
                        {c.flag} {name} ({c.code})
                      </th>
                      <td className="p-2">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          required
                          dir="ltr"
                          aria-label={`${tx("سعر", "Rate")} ${c.code}`}
                          disabled={fixed || c.isAutoRate}
                          value={Number.isNaN(c.rateFromEgp) ? "" : c.rateFromEgp}
                          onChange={(e) => setCurrency(c.code, { rateFromEgp: e.target.valueAsNumber })}
                          className="w-32 rounded-lg border-2 border-brand-grey-mid px-2 py-1.5 disabled:opacity-60"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="checkbox"
                          aria-label={`${tx("سعر تلقائي", "Automatic rate")} ${c.code}`}
                          disabled={fixed}
                          checked={c.isAutoRate}
                          onChange={(e) => setCurrency(c.code, { isAutoRate: e.target.checked })}
                          className="w-5 h-5 accent-brand-blue"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          aria-label={`${tx("تقريب", "Rounding")} ${c.code}`}
                          value={c.roundingRule}
                          onChange={(e) => setCurrency(c.code, { roundingRule: Number(e.target.value) })}
                          className="rounded-lg border-2 border-brand-grey-mid px-2 py-1.5"
                        >
                          {[1, 5, 10, 50].map((n) => (
                            <option key={n} value={n}>
                              {num(n, lang)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="checkbox"
                          aria-label={`${tx("عرض", "Show")} ${c.code}`}
                          disabled={c.isDefault}
                          checked={c.enabled}
                          onChange={(e) => setCurrency(c.code, { enabled: e.target.checked })}
                          className="w-5 h-5 accent-brand-blue"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="radio"
                          name="default-currency"
                          aria-label={`${tx("افتراضية", "Default")} ${c.code}`}
                          disabled={!c.enabled}
                          checked={c.isDefault}
                          onChange={() => setCurrencies((all) => all.map((o) => ({ ...o, isDefault: o.code === c.code })))}
                          className="w-5 h-5 accent-brand-blue"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <FormButtons save={tx("حفظ العملات", "Save currencies")} />
        </Card>
      </form>
    </div>
  );
}
