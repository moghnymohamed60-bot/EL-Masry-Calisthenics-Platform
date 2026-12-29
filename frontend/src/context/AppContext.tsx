import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { CurrencyConfig, Locale, PricingPlan, SiteBundle } from "../../../shared/types";
import { api } from "../lib/api";
import arTranslations from "../locales/ar.json";
import enTranslations from "../locales/en.json";

interface AppContextType extends SiteBundle {
  lang: Locale;
  setLang: (lang: Locale) => void;
  dir: "rtl" | "ltr";
  t: typeof arTranslations;
  currency: CurrencyConfig;
  setCurrencyByCode: (code: string) => void;
  refreshSiteData: () => Promise<void>;
  selectedPlanForQuiz: PricingPlan | null;
  setSelectedPlanForQuiz: (plan: PricingPlan | null) => void;
  isQuizModalOpen: boolean;
  setIsQuizModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

/** Storage can be blocked by the browser. The site then just forgets the choice. */
function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do.
  }
}

/** The server embeds the content in the page. The development server does not. */
function readEmbeddedSite(): SiteBundle | null {
  const element = document.getElementById("site-data");
  return element?.textContent ? JSON.parse(element.textContent) : null;
}

function applyLanguage(lang: Locale) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Locale>(() => {
    const initial = readStored("elmasry_lang") === "en" ? "en" : "ar";
    applyLanguage(initial);
    return initial;
  });
  const [site, setSite] = useState<SiteBundle | null>(readEmbeddedSite);
  const [failed, setFailed] = useState(false);
  const [currencyCode, setCurrencyCode] = useState(() => readStored("elmasry_currency"));
  const [selectedPlanForQuiz, setSelectedPlanForQuiz] = useState<PricingPlan | null>(null);
  const [isQuizModalOpen, setIsQuizModalOpen] = useState(false);

  const refreshSiteData = useCallback(async () => {
    try {
      setSite(await api.site());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!site) void refreshSiteData();
  }, [site, refreshSiteData]);

  const value = useMemo<AppContextType | null>(() => {
    if (!site) return null;
    const currency =
      site.currencies.find((c) => c.code === currencyCode) ??
      site.currencies.find((c) => c.isDefault) ??
      site.currencies[0];
    return {
      ...site,
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      t: lang === "ar" ? arTranslations : enTranslations,
      setLang: (next) => {
        setLangState(next);
        applyLanguage(next);
        store("elmasry_lang", next);
      },
      currency,
      setCurrencyByCode: (code) => {
        setCurrencyCode(code);
        store("elmasry_currency", code);
      },
      refreshSiteData,
      selectedPlanForQuiz,
      setSelectedPlanForQuiz,
      isQuizModalOpen,
      setIsQuizModalOpen,
    };
  }, [site, lang, currencyCode, refreshSiteData, selectedPlanForQuiz, isQuizModalOpen]);

  if (!value) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center" role="status">
        <p className="font-bold">
          {failed
            ? lang === "ar"
              ? "تعذر تحميل الموقع. تأكد من اتصالك بالإنترنت."
              : "The site could not be loaded. Check your connection."
            : lang === "ar"
              ? "جاري التحميل..."
              : "Loading..."}
        </p>
        {failed && (
          <button
            type="button"
            onClick={() => void refreshSiteData()}
            className="px-6 py-3 rounded-xl bg-blue-600 font-black"
          >
            {lang === "ar" ? "إعادة المحاولة" : "Try again"}
          </button>
        )}
      </div>
    );
  }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
}
