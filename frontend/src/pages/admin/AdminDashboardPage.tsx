import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Calendar, Coins, Dumbbell, FileText, Globe, HelpCircle, LogOut, Mail, Settings, Shield, TrendingUp, Users } from "lucide-react";
import type { SiteBundle, Subscription, User, WeeklyPlan } from "../../../../shared/types";
import { ChangePasswordForm, ForcedPasswordChange, LoginForm, ProfileForm } from "../../components/account/AccountForms";
import { Button, Notice } from "../../components/ui/form";
import { useApp } from "../../context/AppContext";
import { api, errorMessage } from "../../lib/api";
import { useSession } from "../../lib/useSession";
import { AdminProvider, type AdminState, Card } from "./admin";
import { ContentTab } from "./ContentTab";
import { EmailsTab } from "./EmailsTab";
import { ExercisesTab } from "./ExercisesTab";
import { OverviewTab } from "./OverviewTab";
import { PlansTab } from "./PlansTab";
import { PricingTab } from "./PricingTab";
import { QuizTab } from "./QuizTab";
import { SubscriptionsTab } from "./SubscriptionsTab";

const TABS = [
  { id: "overview", ar: "نظرة عامة", en: "Overview", icon: TrendingUp },
  { id: "subscriptions", ar: "الاشتراكات", en: "Subscriptions", icon: Users },
  { id: "plans", ar: "الجداول", en: "Weekly plans", icon: Calendar },
  { id: "exercises", ar: "التمارين", en: "Exercises", icon: Dumbbell },
  { id: "pricing", ar: "الأسعار والعملات", en: "Pricing", icon: Coins },
  { id: "content", ar: "محتوى الموقع", en: "Site content", icon: FileText },
  { id: "quiz", ar: "اختبار المستوى", en: "Level quiz", icon: HelpCircle },
  { id: "emails", ar: "البريد", en: "Emails", icon: Mail },
  { id: "account", ar: "حسابي", en: "My account", icon: Settings },
] as const;

export function AdminDashboardPage() {
  const { lang, setLang } = useApp();
  const ar = lang === "ar";
  const { session, error, reload } = useSession();
  const user = session?.user;

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      await reload();
    }
  };

  return (
    <div className="min-h-screen bg-brand-grey text-brand-black">
      <header className="border-b-4 border-brand-blue bg-brand-black text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="flex items-center gap-2 text-xs sm:text-sm font-black text-brand-black bg-white hover:bg-brand-grey px-3 py-2 rounded-xl shrink-0">
              <ArrowLeft className="w-4 h-4 text-brand-blue rtl:rotate-180" />
              <span>{ar ? "الموقع" : "Site"}</span>
            </Link>
            <span className="hidden sm:flex items-center gap-2 font-black text-sm">
              <Shield className="w-5 h-5 text-brand-accent" />
              {ar ? "لوحة التحكم" : "Dashboard"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(ar ? "en" : "ar")}
              aria-label={ar ? "EN, switch to English" : "عربي، التبديل إلى العربية"}
              className="px-3 py-2 rounded-xl border border-white/20 bg-brand-navy hover:bg-blue-600 text-xs font-black flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{ar ? "EN" : "عربي"}</span>
            </button>
            {user && (
              <button type="button" onClick={logout} className="px-3 py-2 rounded-xl bg-white text-brand-black hover:bg-brand-grey text-xs font-black flex items-center gap-1.5">
                <LogOut className="w-3.5 h-3.5 text-brand-blue" />
                <span>{ar ? "خروج" : "Sign out"}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {error ? (
          <LoadError error={error} retry={reload} />
        ) : !session ? (
          <Loading />
        ) : !user ? (
          <div className="max-w-md mx-auto rounded-3xl border-4 border-brand-black bg-white p-6 sm:p-8 space-y-5">
            <h1 className="text-2xl font-black">{ar ? "دخول الإدارة" : "Dashboard sign-in"}</h1>
            <LoginForm onSuccess={reload} />
          </div>
        ) : user.role !== "ADMIN" ? (
          <div className="max-w-md mx-auto space-y-4 text-center">
            <Notice kind="error">{ar ? "هذه الصفحة لإدارة الموقع فقط." : "This page is only for the site's administrators."}</Notice>
            <Link to="/client" className="inline-block font-black text-blue-700 underline">
              {ar ? "الذهاب إلى حسابي" : "Go to my account"}
            </Link>
          </div>
        ) : user.forcePasswordChange ? (
          <ForcedPasswordChange onDone={reload} />
        ) : (
          <Dashboard user={user} reloadSession={reload} />
        )}
      </main>
    </div>
  );
}

function Loading() {
  const { lang } = useApp();
  return (
    <p role="status" className="text-center py-20 font-bold">
      {lang === "ar" ? "جاري التحميل..." : "Loading..."}
    </p>
  );
}

function LoadError({ error, retry }: { error: unknown; retry: () => Promise<void> }) {
  const { lang } = useApp();
  return (
    <div className="max-w-md mx-auto space-y-4 text-center">
      <Notice kind="error">{errorMessage(error, lang)}</Notice>
      <Button onClick={retry}>{lang === "ar" ? "إعادة المحاولة" : "Try again"}</Button>
    </div>
  );
}

interface Data {
  site: SiteBundle;
  subscriptions: Subscription[];
  weeklyPlans: WeeklyPlan[];
}

function Dashboard({ user, reloadSession }: { user: User; reloadSession: () => Promise<void> }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [site, lists] = await Promise.all([api.admin.site(), api.admin.subscriptions()]);
      setData({ site, ...lists });
    } catch (err) {
      setError(err);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <LoadError error={error} retry={load} />;
  if (!data) return <Loading />;
  return <DashboardTabs user={user} initial={data} reloadSession={reloadSession} />;
}

function DashboardTabs({ user, initial, reloadSession }: { user: User; initial: Data; reloadSession: () => Promise<void> }) {
  const { lang, refreshSiteData } = useApp();
  const [params, setParams] = useSearchParams();
  const [site, setSite] = useState(initial.site);
  const [subscriptions, setSubscriptions] = useState(initial.subscriptions);
  const [weeklyPlans, setWeeklyPlans] = useState(initial.weeklyPlans);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (toast?.kind !== "success") return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const tx = (ar: string, en: string) => (lang === "ar" ? ar : en);
  const requested = params.get("tab");
  const tab = TABS.find((t) => t.id === requested)?.id ?? "overview";
  const goTo = (id: string, subscription?: string) => {
    setToast(null);
    setParams({ tab: id, ...(subscription && { subscription }) });
  };

  const run: AdminState["run"] = async (action, message) => {
    setBusy(true);
    setToast(null);
    try {
      await action();
      if (message) setToast({ kind: "success", text: message });
      return true;
    } catch (err) {
      setToast({ kind: "error", text: errorMessage(err, lang) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const state: AdminState = {
    user,
    site,
    subscriptions,
    weeklyPlans,
    setSubscriptions,
    setWeeklyPlans,
    setSite,
    lang,
    tx,
    run,
    busy,
    saveSite: (updates, message) =>
      run(async () => {
        setSite(await api.admin.saveSite(updates));
        await refreshSiteData();
      }, message ?? tx("تم الحفظ وتحديث الموقع.", "Saved and live on the site.")),
    openPlanFor: (id) => goTo("plans", id),
  };

  return (
    <AdminProvider value={state}>
      <div className="space-y-6">
        <h1 className="sr-only">{tx("لوحة التحكم", "Dashboard")}</h1>
        <nav aria-label={tx("أقسام لوحة التحكم", "Dashboard sections")} className="flex gap-2 overflow-x-auto lg:flex-wrap pb-2">
          {TABS.map(({ id, icon: Icon, ...names }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => goTo(id)}
              className={`shrink-0 px-4 py-2.5 rounded-xl text-sm font-black flex items-center gap-2 border-2 ${
                tab === id ? "bg-brand-black border-brand-black text-white" : "bg-white border-brand-grey-mid hover:border-brand-blue"
              }`}
            >
              <Icon className="w-4 h-4" />
              {names[lang]}
            </button>
          ))}
        </nav>

        {tab === "overview" && <OverviewTab onTab={goTo} />}
        {tab === "subscriptions" && <SubscriptionsTab />}
        {tab === "plans" && (
          <PlansTab subscriptionId={params.get("subscription") ?? ""} onSubscription={(id) => goTo("plans", id)} />
        )}
        {tab === "exercises" && <ExercisesTab />}
        {tab === "pricing" && <PricingTab />}
        {tab === "content" && <ContentTab />}
        {tab === "quiz" && <QuizTab />}
        {tab === "emails" && <EmailsTab />}
        {tab === "account" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2">
              <Card title={tx("بياناتي", "My details")}>
                <ProfileForm user={user} onSaved={reloadSession} />
              </Card>
            </div>
            <Card title={tx("كلمة المرور", "Password")}>
              <ChangePasswordForm />
            </Card>
          </div>
        )}
      </div>
      {toast && (
        <div className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:end-6 sm:max-w-md z-50 shadow-xl">
          <Notice kind={toast.kind}>
            <span className="flex items-start justify-between gap-3">
              <span>{toast.text}</span>
              <button type="button" onClick={() => setToast(null)} aria-label={tx("إغلاق", "Close")} className="font-black px-1">
                ×
              </button>
            </span>
          </Notice>
        </div>
      )}
    </AdminProvider>
  );
}
