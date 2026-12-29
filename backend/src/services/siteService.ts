import type { z } from "zod";
import type { CurrencyConfig, PricingPlan, SiteBundle } from "../../../shared/types";
import type { SiteUpdateSchema } from "../../../shared/schemas";
import { withTransaction } from "../storage/prisma";
import {
  readSiteBundle,
  saveCurrencies,
  saveExercises,
  savePricingPlans,
  saveSetting,
  saveTransformations,
} from "../storage/siteRepository";

/** Every page view reads this, so it is kept in memory briefly and dropped on each save. */
const CACHE_MS = 30_000;
let cache: { at: number; bundle: Promise<SiteBundle> } | null = null;

export function clearSiteCache(): void {
  cache = null;
}

export function getSiteBundle(): Promise<SiteBundle> {
  if (!cache || Date.now() - cache.at > CACHE_MS) {
    const bundle = readSiteBundle();
    cache = { at: Date.now(), bundle };
    bundle.catch(clearSiteCache);
  }
  return cache.bundle;
}

/** What visitors get: hidden plans and disabled currencies are left out. */
export async function getPublicBundle(): Promise<SiteBundle> {
  const bundle = await getSiteBundle();
  return {
    ...bundle,
    pricingPlans: bundle.pricingPlans.filter((p) => p.active),
    currencies: bundle.currencies.filter((c) => c.enabled),
  };
}

export async function updateSite(updates: z.infer<typeof SiteUpdateSchema>): Promise<SiteBundle> {
  await withTransaction(async (tx) => {
    if (updates.siteConfig) await saveSetting(tx, "site", updates.siteConfig);
    if (updates.quizConfig) await saveSetting(tx, "quiz", updates.quizConfig);
    if (updates.pricingPlans) await savePricingPlans(tx, updates.pricingPlans as PricingPlan[]);
    if (updates.currencies) await saveCurrencies(tx, updates.currencies);
    if (updates.exercises) await saveExercises(tx, updates.exercises);
    if (updates.transformations) await saveTransformations(tx, updates.transformations);
  });
  clearSiteCache();
  return getSiteBundle();
}

const RATES_URL = "https://open.er-api.com/v6/latest/EGP";
/** A rate this far from the stored one is more likely a bad answer than a real move. */
const MAX_RATE_CHANGE = 5;

export interface RateSyncResult {
  updated: boolean;
  currencies: CurrencyConfig[];
  lastRateSync?: string;
}

/** Updates the currencies in automatic mode. On failure the stored rates and sync date stay as they are. */
export async function syncExchangeRates(): Promise<RateSyncResult> {
  let rates: Record<string, unknown>;
  try {
    const res = await fetch(RATES_URL, { signal: AbortSignal.timeout(8000) });
    const body = (await res.json()) as { result?: string; rates?: Record<string, unknown> };
    if (!res.ok || body.result !== "success" || !body.rates) throw new Error(`HTTP ${res.status}`);
    rates = body.rates;
  } catch (error) {
    console.warn("[rates] sync failed, keeping the stored rates:", (error as Error).message);
    const { currencies, lastRateSync } = await getSiteBundle();
    return { updated: false, currencies, lastRateSync };
  }

  await withTransaction(async (tx) => {
    const auto = await tx.currencyConfig.findMany({ where: { isAutoRate: true, code: { not: "EGP" } } });
    for (const currency of auto) {
      const rate = rates[currency.code];
      const stored = Number(currency.rateFromEgp);
      if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) continue;
      if (rate > stored * MAX_RATE_CHANGE || rate < stored / MAX_RATE_CHANGE) {
        console.warn(`[rates] ignored ${currency.code}: ${stored} -> ${rate} is not plausible`);
        continue;
      }
      await tx.currencyConfig.update({ where: { code: currency.code }, data: { rateFromEgp: rate.toFixed(8) } });
    }
    await saveSetting(tx, "rates", { lastSync: new Date().toISOString() });
  });
  clearSiteCache();
  const { currencies, lastRateSync } = await getSiteBundle();
  return { updated: true, currencies, lastRateSync };
}
