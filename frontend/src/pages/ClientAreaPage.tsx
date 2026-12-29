import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Calendar, CreditCard, Globe, LogOut, MessageCircle, Shield, Trophy, User as UserIcon } from "lucide-react";
import type { ClientAccountBundle } from "../../../shared/types";
import { ChangePasswordForm, ForcedPasswordChange, LoginForm, ProfileForm } from "../components/account/AccountForms";
import { CoachTab } from "../components/client/CoachTab";
import { SubscriptionTab } from "../components/client/SubscriptionTab";
import { WeeklyPlanViewer } from "../components/client/WeeklyPlanViewer";
import { ExerciseLibrary } from "../components/exercises/ExerciseLibrary";
import { Button, Notice, Select } from "../components/ui/form";
import { useApp } from "../context/AppContext";
import { api, errorMessage } from "../lib/api";
import { formatDate, label, LEVELS, num } from "../lib/format";
import { useSession } from "../lib/useSession";

const TABS = [
  { id: "schedule", ar: "جدولي", en: "Schedule", icon: Calendar },
  { id: "library", ar: "المكتبة", en: "Library", icon: BookOpen },
  { id: "subscription", ar: "الاشتراك", en: "Plan", icon: CreditCard },
  { id: "profile", ar: "بياناتي", en: "Profile", icon: UserIcon },
  { id: "coach", ar: "الكابتن", en: "Coach", icon: MessageCircle },
] as const;

export function ClientAreaPage() {
  const { lang, setLang } = useApp();
  const ar = lang === "ar";
  const [params, setParams] = useSearchParams();
  const { session, error, reload } = useSession();
  const user = session?.user;
  const isAdmin = user?.role === "ADMIN";

  // An admin looks at one client's account, chosen in the address.
  const clientId = params.get("client") ?? "";
  const [preview, setPreview] = useState<ClientAccountBundle | null>(null);
  const [previewError, setPreviewError] = useState<unknown>(null);
  const loadPreview = useCallback(async () => {
    setPreview(null);
    setPreviewError(null);
    if (!isAdmin || !clientId) return;
    try {
      setPreview(await api.admin.client(clientId));
    } catch (err) {
      setPreviewError(err);
    }
  }, [isAdmin, clientId]);
  useEffect(() => {
    void loadPreview();
  }, [loadPreview]);

  const bundle = isAdmin ? preview : user ? (session as ClientAccountBundle) : null;

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      await reload();
    }
  };

  return (
    <div className="min-h-screen bg-brand-grey text-brand-black">
      <header className="border-b-4 border-brand-blue bg-brand-black text-white sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2 text-xs sm:text-sm font-black text-brand-black bg-white hover:bg-brand-grey px-3 py-2 rounded-xl">
            <ArrowLeft className="w-4 h-4 text-brand-blue rtl:rotate-180" />
            <span>{ar ? "الرئيسية" : "Home"}</span>
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Link to="/admin" className="px-3 py-2 rounded-xl border border-white/20 bg-brand-navy hover:bg-blue-600 text-xs font-black flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                <span>{ar ? "لوحة التحكم" : "Dashboard"}</span>
              </Link>
            )}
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

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {error ? (
          <div className="max-w-md mx-auto space-y-4 text-center">
            <Notice kind="error">{errorMessage(error, lang)}</Notice>
            <Button onClick={reload}>{ar ? "إعادة المحاولة" : "Try again"}</Button>
          </div>
        ) : !session ? (
          <p role="status" className="text-center py-20 font-bold">
            {ar ? "جاري التحميل..." : "Loading..."}
          </p>
        ) : !user ? (
          <LoginCard onSuccess={reload} />
        ) : user.forcePasswordChange ? (
          <ForcedPasswordChange onDone={reload} />
        ) : (
          <>
            {isAdmin && (
              <div className="p-4 rounded-2xl bg-white border-2 border-brand-blue space-y-3">
                <Select
                  label={ar ? "عرض حساب متدرب (للقراءة فقط)" : "View a client's account (read only)"}
                  value={clientId}
                  onChange={(value) => setParams(value ? { client: value } : {})}
                  options={[
                    { value: "", label: ar ? "اختر متدرباً" : "Choose a client" },
                    ...(session.clientAccounts ?? []).map((c) => ({ value: c.id, label: `${c.name} (${label(LEVELS, c.level, lang)})` })),
                  ]}
                />
                {previewError !== null && <Notice kind="error">{errorMessage(previewError, lang)}</Notice>}
              </div>
            )}
            {bundle && (
              <Portal
                key={bundle.user.id}
                bundle={bundle}
                readOnly={isAdmin}
                tab={params.get("tab") ?? "schedule"}
                onTab={(tab) => setParams({ ...(clientId && { client: clientId }), tab }, { replace: true })}
                onChanged={reload}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

function LoginCard({ onSuccess }: { onSuccess: () => Promise<void> }) {
  const { lang, setIsQuizModalOpen } = useApp();
  const ar = lang === "ar";
  return (
    <div className="max-w-4xl mx-auto rounded-3xl border-4 border-brand-black bg-white shadow-card-light overflow-hidden grid grid-cols-1 md:grid-cols-12">
      <div className="hidden md:block md:col-span-5 bg-brand-navy">
        <img src="/images/coach/image6.jpeg" alt="" className="w-full h-full object-cover object-top" />
      </div>
      <div className="md:col-span-7 p-6 sm:p-10 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-black">{ar ? "تسجيل الدخول" : "Sign in"}</h1>
          <p className="text-sm text-brand-black/75">
            {ar ? "جدولك الأسبوعي، مكتبة التمارين، واشتراكك في مكان واحد." : "Your weekly schedule, the exercise library and your subscription in one place."}
          </p>
        </div>
        <LoginForm onSuccess={onSuccess} />
        <p className="text-center text-sm">
          {ar ? "ليس لديك حساب؟ " : "No account yet? "}
          <button type="button" onClick={() => setIsQuizModalOpen(true)} className="font-black text-blue-700 underline">
            {ar ? "ابدأ باختبار المستوى" : "Start with the level quiz"}
          </button>
        </p>
      </div>
    </div>
  );
}

function Portal({
  bundle,
  readOnly,
  tab,
  onTab,
  onChanged,
}: {
  bundle: ClientAccountBundle;
  readOnly: boolean;
  tab: string;
  onTab: (tab: string) => void;
  onChanged: () => Promise<void>;
}) {
  const { lang, exercises } = useApp();
  const ar = lang === "ar";
  const { user, subscriptions, weeklyPlans, access } = bundle;
  const tabs = TABS.filter((t) => !readOnly || (t.id !== "profile" && t.id !== "coach"));
  const current = tabs.some((t) => t.id === tab) ? tab : "schedule";

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <section className="lg:col-span-7 rounded-3xl bg-brand-black text-white border-2 border-brand-blue p-5 sm:p-8 flex items-center gap-4 sm:gap-5">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-blue-600 border-2 border-white overflow-hidden flex items-center justify-center text-3xl font-black shrink-0">
            {user.photoUrl ? <img src={user.photoUrl} alt="" className="w-full h-full object-cover" /> : user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 space-y-1.5">
            <h1 className="text-xl sm:text-3xl font-black break-words">{user.name}</h1>
            <p className="text-xs text-brand-grey break-all" dir="auto">
              {user.email}
            </p>
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-navy border border-brand-blue/50 text-xs font-black">
              <Trophy className="w-3.5 h-3.5 text-brand-accent" />
              {label(LEVELS, user.level, lang)}
            </p>
          </div>
        </section>
        <section className="lg:col-span-5 rounded-3xl bg-white border-2 border-brand-black p-5 sm:p-8 space-y-3">
          <h2 className="text-sm font-black">{ar ? "اشتراكك" : "Your subscription"}</h2>
          {access.active ? (
            <>
              <p className="text-2xl font-black">
                {ar ? `متبقي ${num(access.daysRemaining, lang)} يوم` : `${access.daysRemaining} days left`}
              </p>
              <progress
                value={access.daysRemaining}
                max={access.totalDays}
                aria-label={ar ? "الأيام المتبقية" : "Days left"}
                className="quiz-progress !bg-brand-grey"
              />
              <p className="text-xs font-bold text-brand-black/75">
                {formatDate(access.startDate, lang)} - {formatDate(access.endDate, lang)}
              </p>
            </>
          ) : (
            <p className="text-sm font-bold">
              {subscriptions.some((s) => s.status === "PENDING" || s.status === "PAID")
                ? ar
                  ? "طلبك مسجل. يبدأ اشتراكك بعد أن يؤكد الكابتن الدفع."
                  : "Your request is saved. Your subscription starts once the coach confirms payment."
                : ar
                  ? "لا يوجد اشتراك سارٍ الآن."
                  : "You have no active subscription right now."}
            </p>
          )}
          {!readOnly && current !== "subscription" && (
            <Button look="dark" onClick={() => onTab("subscription")}>
              {ar ? "تفاصيل الاشتراك والتجديد" : "Subscription and renewal"}
            </Button>
          )}
        </section>
      </div>

      <nav
        aria-label={ar ? "أقسام الحساب" : "Account sections"}
        data-bottom-bar className="fixed bottom-0 inset-x-0 z-30 border-t-2 border-brand-blue lg:static lg:border-2 lg:rounded-2xl bg-brand-black p-1.5 flex gap-1"
      >
        {tabs.map(({ id, icon: Icon, ...names }) => (
          <button
            key={id}
            type="button"
            aria-current={current === id ? "page" : undefined}
            onClick={() => onTab(id)}
            className={`flex-1 py-2 lg:py-3 rounded-xl text-[11px] lg:text-sm font-black flex flex-col lg:flex-row items-center justify-center gap-1 lg:gap-2 ${
              current === id ? "bg-blue-600 text-white" : "text-brand-grey hover:bg-white/10"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{names[lang]}</span>
          </button>
        ))}
      </nav>

      {current === "schedule" &&
        (access.active ? (
          <WeeklyPlanViewer weeklyPlans={weeklyPlans} exercises={exercises} />
        ) : (
          <Notice kind="info">
            {ar ? "يظهر جدولك التدريبي هنا بعد تفعيل اشتراكك." : "Your training schedule appears here once your subscription is active."}
          </Notice>
        ))}
      {current === "library" &&
        (access.library ? (
          <ExerciseLibrary />
        ) : (
          <Notice kind="info">
            {access.active
              ? ar
                ? "المكتبة غير مفعلة في حسابك حالياً. تواصل مع الكابتن."
                : "The library is not enabled for your account. Please contact the coach."
              : ar
                ? "تُفتح المكتبة هنا بعد تفعيل اشتراكك."
                : "The library opens here once your subscription is active."}
          </Notice>
        ))}
      {current === "subscription" && (
        <SubscriptionTab user={user} subscriptions={subscriptions} readOnly={readOnly} onChanged={onChanged} />
      )}
      {current === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 rounded-3xl border-2 border-brand-black bg-white p-4 sm:p-8 space-y-5">
            <h2 className="text-xl font-black">{ar ? "بياناتي" : "My details"}</h2>
            <ProfileForm user={user} onSaved={onChanged} />
          </section>
          <section className="lg:col-span-4 rounded-3xl border-2 border-brand-black bg-white p-4 sm:p-8 space-y-5 self-start">
            <h2 className="text-xl font-black">{ar ? "كلمة المرور" : "Password"}</h2>
            <ChangePasswordForm />
          </section>
        </div>
      )}
      {current === "coach" && <CoachTab user={user} />}
    </>
  );
}
