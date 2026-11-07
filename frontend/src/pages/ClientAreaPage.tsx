import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import { authService } from "../services/authService";
import { subscriptionService } from "../services/subscriptionService";
import { WeeklyPlanViewer } from "../components/client/WeeklyPlanViewer";
import { CurrencySwitcher } from "../components/layout/CurrencySwitcher";
import { calculatePlanPrice, formatCurrencyPrice } from "../../../shared/pricing";
import { Subscription, WeeklyPlan, User, Exercise } from "../../../shared/types";
import {
  Dumbbell,
  Calendar,
  Play,
  MessageCircle,
  LogOut,
  Clock,
  Trophy,
  ArrowLeft,
  Globe,
  Shield,
  Video,
  CheckCircle2,
  Download,
  Layers,
  CreditCard,
  RefreshCw,
  BookOpen,
  UserCheck,
  Send,
  Search,
  Sparkles,
  Camera,
  Edit3,
  AlertCircle,
  Upload,
  User as UserIcon,
} from "lucide-react";

interface ClientAccountBundle {
  user: User;
  subscriptions: Subscription[];
  weeklyPlans: WeeklyPlan[];
}

export function ClientAreaPage() {
  const { lang, setLang, siteConfig, exercises, pricingPlans, currency } = useApp();
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [clientAccounts, setClientAccounts] = useState<ClientAccountBundle[]>([]);
  const [activeAccountIndex, setActiveAccountIndex] = useState<number>(0);

  const [user, setUser] = useState<User | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const [portalTab, setPortalTab] = useState<
    "SCHEDULE" | "SUBSCRIPTION" | "LIBRARY" | "COACH" | "PROFILE"
  >("SCHEDULE");

  const [email, setEmail] = useState("karim@example.com");
  const [password, setPassword] = useState("Client@2026");
  const [authError, setAuthError] = useState("");
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [selectedLibraryEx, setSelectedLibraryEx] = useState<Exercise | null>(null);
  const [activeSeriesIdx, setActiveSeriesIdx] = useState<number>(0);

  // Library Filters
  const [libSearch, setLibSearch] = useState("");
  const [libLevel, setLibLevel] = useState<"ALL" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED">("ALL");

  // Subscription Renewal State
  const [selectedRenewPlanId, setSelectedRenewPlanId] = useState<string>("plan-3");
  const [renewPaymentMethod, setRenewPaymentMethod] = useState<
    "INSTAPAY" | "WHATSAPP" | "PAYMOB" | "FAWRY"
  >("INSTAPAY");
  const [renewLoading, setRenewLoading] = useState(false);
  const [renewSuccessMsg, setRenewSuccessMsg] = useState("");

  // Coach Weekly Check-in Form State
  const [checkInWeight, setCheckInWeight] = useState("");
  const [checkInCompletedDays, setCheckInCompletedDays] = useState("4");
  const [checkInVideoLink, setCheckInVideoLink] = useState("");
  const [checkInNotes, setCheckInNotes] = useState("");

  // Client Profile Editing State
  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileAge, setProfileAge] = useState("");
  const [profileHeight, setProfileHeight] = useState("");
  const [profileWeight, setProfileWeight] = useState("");
  const [profileGoal, setProfileGoal] = useState("");
  const [profileInjuries, setProfileInjuries] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState("");
  const [profileError, setProfileError] = useState("");

  const applyAccountBundle = (bundle: ClientAccountBundle) => {
    setUser(bundle.user);
    setSubscriptions(bundle.subscriptions || []);
    setWeeklyPlans(bundle.weeklyPlans || []);
    if (bundle.user.weightKg) {
      setCheckInWeight(String(bundle.user.weightKg));
    }
    if (bundle.subscriptions?.[0]?.planId) {
      setSelectedRenewPlanId(bundle.subscriptions[0].planId);
    }
    // Sync profile state
    setProfileName(bundle.user.name || "");
    setProfileEmail(bundle.user.email || "");
    setProfilePhone(bundle.user.phone || "");
    setProfileAge(bundle.user.age ? String(bundle.user.age) : "");
    setProfileHeight(bundle.user.heightCm ? String(bundle.user.heightCm) : "");
    setProfileWeight(bundle.user.weightKg ? String(bundle.user.weightKg) : "");
    setProfileGoal(bundle.user.goal || "");
    setProfileInjuries(bundle.user.injuries || "");
    setProfilePhotoUrl(bundle.user.photoUrl || "");
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSuccessMsg("");
    setProfileError("");
    try {
      const res = await authService.updateProfile({
        name: profileName,
        email: profileEmail,
        phone: profilePhone,
        age: profileAge ? Number(profileAge) : undefined,
        heightCm: profileHeight ? Number(profileHeight) : undefined,
        weightKg: profileWeight ? Number(profileWeight) : undefined,
        goal: profileGoal,
        injuries: profileInjuries,
        photoUrl: profilePhotoUrl,
      });

      if (res.user) {
        setUser(res.user);
        if (sessionUser?.id === res.user.id) {
          setSessionUser(res.user);
        }
        setClientAccounts((prev) =>
          prev.map((acc) =>
            acc.user.id === res.user.id ? { ...acc, user: res.user } : acc
          )
        );
      }
      setProfileSuccessMsg(
        lang === "ar"
          ? "تم تحديث بيانات حسابك وصورتك الشخصية بنجاح!"
          : "Your account data & profile photo have been updated successfully!"
      );
      setTimeout(() => setProfileSuccessMsg(""), 4000);
    } catch (err: unknown) {
      setProfileError(
        err instanceof Error ? err.message : "Failed to update profile"
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePhotoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setProfilePhotoUrl(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const fetchSession = async () => {
    setLoading(true);
    try {
      const data = await authService.getSession();
      if (!data.user) {
        setSessionUser(null);
        setUser(null);
        return;
      }

      setSessionUser(data.user);
      const accounts: ClientAccountBundle[] = data.clientAccounts || [];
      setClientAccounts(accounts);

      // If logged in as ADMIN, automatically load the selected client account so the portal shows a real client profile
      if (data.user.role === "ADMIN" && accounts.length > 0) {
        const idx = Math.min(activeAccountIndex, accounts.length - 1);
        setActiveAccountIndex(idx);
        applyAccountBundle(accounts[idx]);
      } else {
        applyAccountBundle({
          user: data.user,
          subscriptions: data.subscriptions || [],
          weeklyPlans: data.weeklyPlans || [],
        });
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, []);

  const handleSwitchClientAccount = (index: number) => {
    setActiveAccountIndex(index);
    if (clientAccounts[index]) {
      applyAccountBundle(clientAccounts[index]);
      setRenewSuccessMsg("");
    }
  };

  const handleLogin = async (e: React.FormEvent, customEmail?: string, customPass?: string) => {
    e.preventDefault();
    setAuthError("");
    try {
      await authService.login(customEmail || email, customPass || password);
      await fetchSession();
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Invalid login credentials");
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setSessionUser(null);
    setUser(null);
  };

  const handleRenewSubscription = async () => {
    if (!user) return;
    setRenewLoading(true);
    setRenewSuccessMsg("");
    try {
      const chosenPlan =
        pricingPlans.find((p) => p.id === selectedRenewPlanId) || pricingPlans[0];
      const convertedAmount = calculatePlanPrice(
        chosenPlan.priceEgp,
        currency,
        chosenPlan.overrides
      );
      const currentSub = subscriptions[0];

      const res = await subscriptionService.renew({
        subscriptionId: currentSub?.id,
        userId: user.id,
        planId: chosenPlan.id,
        currencyCode: currency.code,
        exchangeRateUsed: currency.rateFromEgp,
        displayedAmount: convertedAmount,
        paymentMethod: renewPaymentMethod,
      });

      if (res.subscription) {
        const updatedSubs = currentSub
          ? subscriptions.map((s) => (s.id === currentSub.id ? res.subscription : s))
          : [res.subscription];
        setSubscriptions(updatedSubs);
        setRenewSuccessMsg(
          lang === "ar"
            ? `تم تجديد اشتراكك بنجاح (${chosenPlan.labelAr})! تاريخ الانتهاء الجديد: ${new Date(
                res.subscription.endDate
              ).toLocaleDateString()}`
            : `Subscription renewed (${chosenPlan.labelEn})! New Ending Date: ${new Date(
                res.subscription.endDate
              ).toLocaleDateString()}`
        );
      }
    } catch {
      // ignore
    } finally {
      setRenewLoading(false);
    }
  };

  const waNumber = (siteConfig.contact?.whatsappNumber || "201099999999").replace(/\D/g, "");
  const activeSub = subscriptions[0] || null;
  const daysRemaining = activeSub
    ? Math.max(
        0,
        Math.ceil(
          (new Date(activeSub.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      )
    : 0;
  const totalDurationDays = activeSub ? (activeSub.durationMonths || 3) * 30 : 90;
  const progressPercent = activeSub
    ? Math.min(100, Math.max(8, Math.round((daysRemaining / totalDurationDays) * 100)))
    : 0;

  const filteredLibraryExercises = exercises.filter((ex) => {
    const matchesLevel = libLevel === "ALL" || ex.level === libLevel;
    const q = libSearch.trim().toLowerCase();
    const matchesQuery =
      !q ||
      ex.titleEn.toLowerCase().includes(q) ||
      ex.titleAr.toLowerCase().includes(q) ||
      ex.skill.toLowerCase().includes(q);
    return matchesLevel && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-brand-grey text-brand-black">
      {/* Top Bar: Black & Electric Blue Contrast */}
      <header className="border-b-4 border-brand-blue bg-brand-black text-white sticky top-0 z-30 shadow-card-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="flex items-center gap-2 text-xs sm:text-sm font-black text-brand-black bg-white hover:bg-brand-grey px-3.5 py-1.5 rounded-xl transition-all"
            >
              <ArrowLeft className="w-4 h-4 text-brand-blue" />
              <span>{lang === "ar" ? "الرئيسية" : "Back to Home"}</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-blue flex items-center justify-center border border-white/20 shadow-glow">
                <Dumbbell className="w-4 h-4 text-white" />
              </div>
              <span className="font-black text-sm sm:text-base tracking-wide">
                {lang === "ar" ? "حساب المتدرب الشخصي — الكابتن المصري" : "EL MASRY CLIENT ACCOUNT PORTAL"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <CurrencySwitcher />
            <button
              type="button"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="px-3 py-1.5 rounded-xl border border-white/20 bg-brand-navy hover:bg-brand-blue text-xs font-black flex items-center gap-1.5 text-white"
            >
              <Globe className="w-3.5 h-3.5 text-brand-accent" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-xl bg-white text-brand-black hover:bg-brand-grey text-xs font-black flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5 text-brand-blue" />
                <span>{lang === "ar" ? "خروج" : "Logout"}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-20 text-brand-black/60 font-bold">
            {lang === "ar" ? "جاري تحميل حساب المتدرب..." : "Loading Client Account Portal..."}
          </div>
        ) : !user ? (
          /* Split Login Card + Quick Client Account Selector */
          <div className="max-w-4xl mx-auto rounded-3xl border-4 border-brand-black bg-white shadow-card-light overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 bg-gradient-to-b from-brand-royal via-brand-navy to-brand-black text-white p-6 flex flex-col justify-between relative overflow-hidden">
              <div className="space-y-3 relative z-10">
                <span className="inline-block px-3 py-1 rounded-full bg-brand-blue text-white text-[11px] font-black uppercase tracking-wider">
                  🇪🇬 EG • CLIENT PORTAL
                </span>
                <h2 className="font-display text-3xl font-black leading-tight text-brand-blue">
                  {lang === "ar"
                    ? "حساب خاص لكل متدرب لمتابعة التطور"
                    : "PERSONAL ACCOUNT FOR EVERY ATHLETE"}
                </h2>
                <p className="text-xs text-brand-grey leading-relaxed">
                  {lang === "ar"
                    ? "ادخل إلى حسابك الشخصي لاستعراض جدولك الأسبوعي، مكتبة التكنيك والأداء الصحيح، حالة اشتراكك وتجديده، والتواصل المباشر مع الكابتن المصري."
                    : "Sign in to your personal client account to access your weekly workout schedule, technique library, subscription renewal, and direct coach check-ins."}
                </p>
              </div>

              <div className="my-4 rounded-2xl overflow-hidden border-2 border-brand-blue aspect-[4/5] relative z-10 shadow-glow">
                <img
                  src="/images/coach/image6.jpeg"
                  alt="Coach EL Masry"
                  className="w-full h-full object-cover object-top"
                />
              </div>

              <div className="text-[11px] font-bold text-brand-grey flex items-center gap-2 relative z-10">
                <CheckCircle2 className="w-4 h-4 text-brand-accent shrink-0" />
                <span>Weekly Schedule • Library • Subscription Renewal</span>
              </div>
            </div>

            <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6 bg-white text-brand-black">
              <div className="space-y-1.5">
                <div className="w-12 h-12 rounded-2xl bg-brand-blue text-white flex items-center justify-center shadow-glow mb-2">
                  <UserCheck className="w-6 h-6" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-black text-brand-black">
                  {lang === "ar" ? "تسجيل دخول حساب المتدرب" : "CLIENT ACCOUNT LOGIN"}
                </h1>
                <p className="text-xs sm:text-sm text-brand-black/70 font-medium">
                  {lang === "ar"
                    ? "شاهد جدولك الأسبوعي، تواصل مع الكابتن، افتح مكتبة التمارين، وجدد اشتراكك"
                    : "Access your weekly schedule, contact Coach EL Masry, open the training library & renew your plan"}
                </p>
              </div>

              {authError && (
                <div className="p-3.5 rounded-xl bg-brand-black text-white border-s-4 border-brand-blue text-xs font-bold">
                  {authError}
                </div>
              )}

              <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-black text-brand-black mb-1.5">
                    {lang === "ar" ? "البريد الإلكتروني للمتدرب" : "Client Email Address"}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl bg-brand-grey border-2 border-brand-grey-mid focus:border-brand-blue px-4 py-3 text-sm font-bold text-brand-black outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-brand-black mb-1.5">
                    {lang === "ar" ? "كلمة المرور" : "Password"}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl bg-brand-grey border-2 border-brand-grey-mid focus:border-brand-blue px-4 py-3 text-sm font-bold text-brand-black outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-4 rounded-xl bg-brand-blue hover:bg-brand-navy text-white font-black text-sm shadow-glow transition-all"
                >
                  {lang === "ar" ? "دخول إلى حساب المتدرب" : "Sign In to Client Account"}
                </button>
              </form>

              {/* 1-Click Demo Client Account Buttons */}
              <div className="p-4 rounded-2xl bg-brand-grey border-2 border-brand-grey-mid space-y-2.5">
                <div className="text-xs font-black text-brand-blue">
                  {lang === "ar"
                    ? "دخول سريع لحسابات المتدربين المسجلين (بضغطة واحدة):"
                    : "Quick 1-Click Login to Registered Client Accounts:"}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      setEmail("karim@example.com");
                      setPassword("Client@2026");
                      handleLogin(e, "karim@example.com", "Client@2026");
                    }}
                    className="p-2.5 rounded-xl bg-white hover:bg-brand-black hover:text-white text-brand-black border border-brand-grey-mid text-start transition-all"
                  >
                    <div className="font-black text-xs">👤 Karim Adel</div>
                    <div className="text-[10px] opacity-75">Intermediate • 3 Months Plan</div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      setEmail("fahad@example.com");
                      setPassword("Client@2026");
                      handleLogin(e, "fahad@example.com", "Client@2026");
                    }}
                    className="p-2.5 rounded-xl bg-white hover:bg-brand-black hover:text-white text-brand-black border border-brand-grey-mid text-start transition-all"
                  >
                    <div className="font-black text-xs">👤 Fahad Al-Otaibi</div>
                    <div className="text-[10px] opacity-75">Advanced • 12 Months VIP</div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Client Account Switcher Bar (Visible when multiple client accounts exist so you can inspect any client's portal) */}
            {clientAccounts.length > 0 && (
              <div className="p-4 rounded-2xl bg-brand-black text-white border-2 border-brand-blue shadow-card-dark flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-5 h-5 text-brand-blue shrink-0" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-brand-accent block">
                      {sessionUser?.role === "ADMIN"
                        ? lang === "ar"
                          ? "وضع معاينة حسابات المتدربين (الأدمن)"
                          : "COACH VIEW • SWITCH BETWEEN SUBSCRIBED CLIENT ACCOUNTS"
                        : lang === "ar"
                        ? "حساب المتدرب النشط حالياً"
                        : "ACTIVE CLIENT ACCOUNT"}
                    </span>
                    <span className="text-xs sm:text-sm font-black">
                      {lang === "ar"
                        ? `أنت تستعرض الآن حساب المتدرب: ${user.name}`
                        : `Viewing Personal Portal for: ${user.name} (${user.email})`}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {clientAccounts.map((acc, idx) => {
                    const isSelected = user.id === acc.user.id;
                    return (
                      <button
                        key={acc.user.id}
                        type="button"
                        onClick={() => handleSwitchClientAccount(idx)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                          isSelected
                            ? "bg-brand-blue text-white shadow-glow"
                            : "bg-brand-navy text-brand-grey hover:bg-white hover:text-brand-black"
                        }`}
                      >
                        <span>👤 {acc.user.name}</span>
                        <span className="text-[10px] opacity-80">({acc.user.level})</span>
                      </button>
                    );
                  })}

                  {sessionUser?.role === "ADMIN" && (
                    <Link
                      to="/admin"
                      className="px-3.5 py-2 rounded-xl bg-white text-brand-black hover:bg-brand-grey text-xs font-black flex items-center gap-1.5"
                    >
                      <Shield className="w-3.5 h-3.5 text-brand-blue" />
                      <span>{lang === "ar" ? "لوحة الإدارة" : "Admin Dashboard"}</span>
                    </Link>
                  )}
                </div>
              </div>
            )}

            {/* =====================================================================
                CLIENT ACCOUNT HERO SUMMARY & SUBSCRIPTION OVERVIEW
               ===================================================================== */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Client Profile Banner */}
              <div className="lg:col-span-7 p-6 sm:p-7 rounded-3xl border-2 border-brand-blue bg-gradient-to-r from-brand-black via-brand-navy to-brand-royal text-white shadow-card-dark flex flex-col justify-between gap-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative group w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-brand-blue text-white font-display text-3xl sm:text-4xl font-black flex items-center justify-center border-2 border-white shadow-glow shrink-0">
                      {user.photoUrl ? (
                        <img
                          src={user.photoUrl}
                          alt={user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.name.charAt(0).toUpperCase()
                      )}
                      <button
                        type="button"
                        onClick={() => setPortalTab("PROFILE")}
                        title={lang === "ar" ? "تغيير الصورة الشخصية" : "Change Profile Photo"}
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-pointer text-white"
                      >
                        <Camera className="w-6 h-6 text-brand-accent" />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-brand-accent block">
                          {lang === "ar" ? "حساب المتدرب الرسمي" : "VERIFIED CLIENT ACCOUNT"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPortalTab("PROFILE")}
                          className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-brand-blue text-white text-[10px] font-black flex items-center gap-1 transition-all"
                        >
                          <Edit3 className="w-3 h-3 text-brand-accent" />
                          <span>{lang === "ar" ? "تعديل بياناتي وصورتي" : "Edit Profile & Photo"}</span>
                        </button>
                      </div>
                      <h1 className="text-2xl sm:text-4xl font-black text-white">{user.name}</h1>
                      <p className="text-xs text-brand-grey font-bold">
                        {user.email} • {user.phone}
                      </p>
                      <p className="text-xs sm:text-sm text-brand-grey font-medium pt-0.5">
                        {lang === "ar" ? "الهدف التدريبي:" : "Current Goal:"}{" "}
                        <span className="text-white font-black">
                          {user.goal ||
                            (lang === "ar"
                              ? "إتقان القوة والمهارات"
                              : "Master Calisthenics Skills")}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-white text-brand-black border-2 border-brand-blue shadow-md">
                    <Trophy className="w-5 h-5 text-brand-blue" />
                    <div>
                      <div className="text-[10px] text-brand-black/60 font-bold uppercase">
                        {lang === "ar" ? "المستوى المصنف" : "Assessed Level"}
                      </div>
                      <div className="text-sm font-black text-brand-black">{user.level}</div>
                    </div>
                  </div>
                </div>

                {/* Quick Action Bar Inside Profile */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-4 border-t border-white/15">
                  <button
                    type="button"
                    onClick={() => setPortalTab("SCHEDULE")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-brand-blue text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Calendar className="w-4 h-4 text-brand-accent" />
                    <span>{lang === "ar" ? "جدولي الأسبوعي" : "Weekly Schedule"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab("LIBRARY")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-brand-blue text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all"
                  >
                    <BookOpen className="w-4 h-4 text-brand-accent" />
                    <span>{lang === "ar" ? "مكتبة التمارين" : "Training Library"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab("SUBSCRIPTION")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-brand-blue text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all"
                  >
                    <RefreshCw className="w-4 h-4 text-brand-accent" />
                    <span>{lang === "ar" ? "تجديد الاشتراك" : "Renew Plan"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab("PROFILE")}
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-brand-blue text-white text-xs font-black flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Edit3 className="w-4 h-4 text-brand-accent" />
                    <span>{lang === "ar" ? "تعديل بياناتي" : "Edit Profile"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalTab("COACH")}
                    className="p-2.5 rounded-xl bg-white text-brand-black hover:bg-brand-grey text-xs font-black flex items-center justify-center gap-1.5 transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-brand-blue" />
                    <span>{lang === "ar" ? "تواصل مع الكابتن" : "Contact Coach"}</span>
                  </button>
                </div>
              </div>

              {/* Active Subscription Summary & Quick Renew Card */}
              <div className="lg:col-span-5 p-6 rounded-3xl border-2 border-brand-black bg-white text-brand-black shadow-card-light flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-brand-blue">
                      {lang === "ar" ? "اشتراكك الحالي" : "MY SUBSCRIPTION STATUS"}
                    </span>
                    {activeSub && (
                      <span className="px-3 py-0.5 rounded-full text-xs font-black bg-brand-blue text-white shadow-glow">
                        {activeSub.status}
                      </span>
                    )}
                  </div>

                  {!activeSub ? (
                    <div className="p-4 rounded-2xl bg-brand-grey text-xs font-bold text-brand-black/80 space-y-2">
                      <p>
                        {lang === "ar"
                          ? "لا يوجد اشتراك نشط حالياً. يمكنك تفعيل أو تجديد باقتك الآن."
                          : "No active subscription found. You can activate or renew your coaching plan below."}
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-baseline justify-between">
                        <h2 className="text-2xl font-black text-brand-black">
                          {lang === "ar" ? activeSub.planLabelAr : activeSub.planLabelEn}
                        </h2>
                        <span className="text-xs font-black text-brand-blue">
                          {lang === "ar"
                            ? `متبقي ${daysRemaining} يوم`
                            : `${daysRemaining} Days Remaining`}
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full h-2.5 rounded-full bg-brand-grey overflow-hidden border border-brand-grey-mid">
                        <div
                          className="h-full bg-brand-blue rounded-full transition-all"
                          style={{ width: `${progressPercent}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs font-bold bg-brand-grey p-3.5 rounded-2xl border border-brand-grey-mid">
                        <div>
                          <div className="text-[10px] text-brand-black/60 uppercase flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-brand-blue" />
                            <span>{lang === "ar" ? "تاريخ البداية" : "Start Date"}</span>
                          </div>
                          <div className="font-black text-brand-black mt-0.5">
                            {new Date(activeSub.startDate).toLocaleDateString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] text-brand-black/60 uppercase flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-brand-blue" />
                            <span>{lang === "ar" ? "تاريخ الانتهاء" : "Ending Date"}</span>
                          </div>
                          <div className="font-black text-brand-blue mt-0.5">
                            {new Date(activeSub.endDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPortalTab("SUBSCRIPTION")}
                    className="flex-1 py-3 rounded-xl bg-brand-blue hover:bg-brand-navy text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-glow transition-all"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>
                      {lang === "ar"
                        ? "تجديد أو ترقية الاشتراك الآن"
                        : "Renew or Upgrade Subscription"}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* =====================================================================
                CLIENT PORTAL 5-TAB NAVIGATION BAR (2x2 GRID ON MOBILE, FLEX ON DESKTOP)
               ===================================================================== */}
            <div className="grid grid-cols-2 lg:flex gap-2 p-2 rounded-2xl bg-brand-black border-2 border-brand-blue shadow-card-dark">
              {[
                {
                  id: "SCHEDULE",
                  labelAr: "١. جدولي الأسبوعي",
                  labelEn: "1. Weekly Schedule",
                  icon: Calendar,
                },
                {
                  id: "LIBRARY",
                  labelAr: "٢. مكتبة التمارين",
                  labelEn: "2. Training Library",
                  icon: BookOpen,
                },
                {
                  id: "SUBSCRIPTION",
                  labelAr: "٣. الاشتراك والتجديد",
                  labelEn: "3. Plan & Renew",
                  icon: CreditCard,
                },
                {
                  id: "PROFILE",
                  labelAr: "٤. بيانات الحساب والصورة",
                  labelEn: "4. Edit Profile & Photo",
                  icon: UserIcon,
                },
                {
                  id: "COACH",
                  labelAr: "٥. تواصل مع الكابتن",
                  labelEn: "5. Contact Coach",
                  icon: MessageCircle,
                },
              ].map((tItem) => {
                const Icon = tItem.icon;
                const isActive = portalTab === tItem.id;
                return (
                  <button
                    key={tItem.id}
                    type="button"
                    onClick={() => setPortalTab(tItem.id as typeof portalTab)}
                    className={`lg:flex-1 px-3 sm:px-4 py-3 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 sm:gap-2 transition-all ${
                      isActive
                        ? "bg-brand-blue text-white shadow-glow"
                        : "bg-brand-navy/60 text-brand-grey hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{lang === "ar" ? tItem.labelAr : tItem.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* =====================================================================
                TAB 1: MY WEEKLY WORKOUT SCHEDULE
               ===================================================================== */}
            {portalTab === "SCHEDULE" && (
              <WeeklyPlanViewer
                weeklyPlans={weeklyPlans}
                exercises={exercises}
                lang={lang}
                onSelectVideo={(url) => setActiveVideoUrl(url)}
              />
            )}

            {/* =====================================================================
                TAB 2: FULL TRAINING & TECHNIQUE LIBRARY (INSIDE CLIENT ACCOUNT)
               ===================================================================== */}
            {portalTab === "LIBRARY" && (
              <div className="space-y-6">
                <div className="p-6 rounded-3xl border-2 border-brand-black bg-white shadow-card-light space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-brand-blue block">
                        {lang === "ar"
                          ? "مكتبة المتدرب الحصرية لتعلم الأداء والتكنيك الصحيح"
                          : "EXCLUSIVE CLIENT ACCESS • RIGHT TECHNIQUE & FORM LIBRARY"}
                      </span>
                      <h2 className="font-display text-2xl sm:text-4xl font-black text-brand-black">
                        {lang === "ar"
                          ? "مكتبة التمارين والسلاسل التعليمية الكاملة"
                          : "COMPLETE TRAINING & FORM VIDEO LIBRARY"}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative min-w-[220px]">
                        <Search className="w-4 h-4 text-brand-black/50 absolute start-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={libSearch}
                          onChange={(e) => setLibSearch(e.target.value)}
                          placeholder={
                            lang === "ar" ? "ابحث عن تمرين أو مهارة..." : "Search exercise or skill..."
                          }
                          className="w-full rounded-xl bg-brand-grey border border-brand-grey-mid ps-9 pe-3 py-2 text-xs font-bold text-brand-black outline-none"
                        />
                      </div>

                      {(["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setLibLevel(lvl)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                            libLevel === lvl
                              ? "bg-brand-blue text-white shadow-glow"
                              : "bg-brand-grey text-brand-black hover:bg-brand-black hover:text-white"
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Exercise Cards with Technique Cues, Multi-Video Series & Download */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredLibraryExercises.map((ex, idx) => {
                    const isDark = idx % 2 === 1;
                    const seriesCount = ex.videoSeries?.length || 1;
                    const dlHref =
                      ex.downloadUrl ||
                      `/api/exercises/download?slug=${encodeURIComponent(
                        ex.slug || ex.id
                      )}&step=1&title=${encodeURIComponent(ex.slug || ex.id)}`;
                    const cues = lang === "ar" ? ex.cuesAr : ex.cuesEn;

                    return (
                      <div
                        key={ex.id}
                        className={`rounded-3xl border-2 overflow-hidden flex flex-col justify-between transition-all ${
                          isDark
                            ? "bg-brand-black text-white border-brand-blue shadow-card-dark"
                            : "bg-white text-brand-black border-brand-black shadow-card-light"
                        }`}
                      >
                        <div>
                          <div
                            onClick={() => {
                              setSelectedLibraryEx(ex);
                              setActiveSeriesIdx(0);
                            }}
                            className="cursor-pointer relative aspect-video bg-brand-navy overflow-hidden group"
                          >
                            <img
                              src={ex.thumbnailUrl}
                              alt={lang === "ar" ? ex.titleAr : ex.titleEn}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                            <div className="absolute top-3 start-3 flex items-center gap-1.5">
                              <span className="px-2.5 py-1 rounded-full bg-brand-blue text-white text-[10px] font-black uppercase">
                                {ex.level}
                              </span>
                              {seriesCount > 1 && (
                                <span className="px-2.5 py-1 rounded-full bg-white text-brand-black text-[10px] font-black flex items-center gap-1">
                                  <Layers className="w-3 h-3 text-brand-blue" />
                                  {seriesCount} {lang === "ar" ? "فيديوهات" : "Videos"}
                                </span>
                              )}
                            </div>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-12 h-12 rounded-2xl bg-brand-blue text-white flex items-center justify-center shadow-glow group-hover:scale-110 transition-transform">
                                <Play className="w-5 h-5 fill-current" />
                              </div>
                            </div>
                          </div>

                          <div className="p-5 space-y-3">
                            <h3 className="font-black text-base sm:text-lg">
                              {lang === "ar" ? ex.titleAr : ex.titleEn}
                            </h3>
                            <p
                              className={`text-xs leading-relaxed font-medium ${
                                isDark ? "text-brand-grey" : "text-brand-black/75"
                              }`}
                            >
                              {lang === "ar" ? ex.descriptionAr : ex.descriptionEn}
                            </p>

                            {/* Right Technique & Form Cues */}
                            {cues.length > 0 && (
                              <div
                                className={`p-3 rounded-2xl border text-[11px] space-y-1 ${
                                  isDark
                                    ? "bg-brand-navy/80 border-white/15 text-brand-grey"
                                    : "bg-brand-grey border-brand-grey-mid text-brand-black"
                                }`}
                              >
                                <div className="font-black text-brand-blue flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>
                                    {lang === "ar"
                                      ? "نقاط الأداء والتكنيك الصحيح:"
                                      : "Right Technique & Form Cues:"}
                                  </span>
                                </div>
                                <ul className="list-disc ps-4 space-y-0.5 font-semibold">
                                  {cues.map((c, cIdx) => (
                                    <li key={cIdx}>{c}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>

                        <div
                          className={`px-5 py-3.5 border-t flex items-center justify-between gap-2 ${
                            isDark ? "border-white/15 bg-brand-navy/60" : "border-brand-grey-mid bg-brand-grey"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLibraryEx(ex);
                              setActiveSeriesIdx(0);
                            }}
                            className="px-3.5 py-2 rounded-xl bg-brand-blue hover:bg-brand-accent text-white text-xs font-black flex items-center gap-1.5"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>
                              {seriesCount > 1
                                ? lang === "ar"
                                  ? `شاهد السلسلة (${seriesCount} فيديوهات)`
                                  : `Watch Series (${seriesCount} Videos)`
                                : lang === "ar"
                                ? "شاهد شرح التكنيك"
                                : "Watch Technique Guide"}
                            </span>
                          </button>

                          <a
                            href={dlHref}
                            download
                            className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1 ${
                              isDark
                                ? "bg-white text-brand-black hover:bg-brand-grey"
                                : "bg-brand-black text-white hover:bg-brand-blue"
                            }`}
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{lang === "ar" ? "تحميل MP4" : "Download"}</span>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* =====================================================================
                TAB 3: MY SUBSCRIPTION DETAILS & INSTANT RENEWAL STUDIO
               ===================================================================== */}
            {portalTab === "SUBSCRIPTION" && (
              <div className="space-y-6">
                {renewSuccessMsg && (
                  <div className="p-5 rounded-2xl bg-brand-black text-white border-2 border-brand-blue shadow-glow flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-brand-blue shrink-0" />
                      <span className="font-black text-sm sm:text-base">{renewSuccessMsg}</span>
                    </div>
                    <a
                      href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                        `مرحباً كابتن المصري، قمت بتجديد اشتراكي في حسابي (${user.name}).`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-black flex items-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>
                        {lang === "ar"
                          ? "تأكيد التجديد مع الكابتن على واتساب"
                          : "Send Renewal Receipt on WhatsApp"}
                      </span>
                    </a>
                  </div>
                )}

                <div className="p-6 sm:p-8 rounded-3xl border-2 border-brand-black bg-white text-brand-black shadow-card-light space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-brand-grey pb-4">
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-brand-blue block">
                        {lang === "ar"
                          ? "إدارة الاشتراك وتجديد الباقة من داخل حسابك"
                          : "MANAGE & RENEW YOUR COACHING SUBSCRIPTION"}
                      </span>
                      <h2 className="font-display text-2xl sm:text-4xl font-black text-brand-black">
                        {lang === "ar"
                          ? "اختر مدة التجديد أو الترقية لباقتك"
                          : "SELECT A PLAN TO RENEW OR UPGRADE"}
                      </h2>
                    </div>
                    <CurrencySwitcher />
                  </div>

                  {/* Plan Selection Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {pricingPlans.map((plan) => {
                      const amt = calculatePlanPrice(plan.priceEgp, currency, plan.overrides);
                      const formattedTotal = formatCurrencyPrice(amt, currency, lang);
                      const isChosen = selectedRenewPlanId === plan.id;
                      return (
                        <div
                          key={plan.id}
                          onClick={() => setSelectedRenewPlanId(plan.id)}
                          className={`cursor-pointer p-5 rounded-2xl border-2 transition-all flex flex-col justify-between gap-4 ${
                            isChosen
                              ? "bg-brand-black text-white border-brand-blue shadow-glow scale-[1.02]"
                              : "bg-brand-grey text-brand-black border-brand-grey-mid hover:border-brand-blue"
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-1">
                              <span
                                className={`text-xs font-black uppercase ${
                                  isChosen ? "text-brand-accent" : "text-brand-blue"
                                }`}
                              >
                                {lang === "ar" ? plan.labelAr : plan.labelEn}
                              </span>
                              {plan.savingPercent > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-brand-blue text-white text-[10px] font-black">
                                  Save {plan.savingPercent}%
                                </span>
                              )}
                            </div>
                            <div className="text-2xl font-black">
                              {formattedTotal}
                            </div>
                            <div
                              className={`text-[11px] font-bold ${
                                isChosen ? "text-brand-grey" : "text-brand-black/60"
                              }`}
                            >
                              +{plan.durationMonths * 30}{" "}
                              {lang === "ar" ? "يوم إضافي لحسابك" : "Extra Days Added"}
                            </div>
                          </div>

                          <div
                            className={`w-full py-2 rounded-xl text-center text-xs font-black ${
                              isChosen
                                ? "bg-brand-blue text-white"
                                : "bg-white text-brand-black"
                            }`}
                          >
                            {isChosen
                              ? lang === "ar"
                                ? "الباقة المحددة ✓"
                                : "Selected ✓"
                              : lang === "ar"
                              ? "اختر للتجديد"
                              : "Select Plan"}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Payment Method & Confirm Renewal */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center pt-4 border-t border-brand-grey-mid">
                    <div className="md:col-span-7 space-y-2">
                      <label className="block text-xs font-black text-brand-black uppercase">
                        {lang === "ar"
                          ? "اختر وسيلة الدفع المفضلة للتجديد:"
                          : "Preferred Renewal Payment Method:"}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {(["INSTAPAY", "WHATSAPP", "PAYMOB", "FAWRY"] as const).map((pm) => (
                          <button
                            key={pm}
                            type="button"
                            onClick={() => setRenewPaymentMethod(pm)}
                            className={`py-2.5 px-3 rounded-xl text-xs font-black border-2 transition-all ${
                              renewPaymentMethod === pm
                                ? "bg-brand-blue text-white border-brand-blue shadow-glow"
                                : "bg-brand-grey text-brand-black border-brand-grey-mid"
                            }`}
                          >
                            {pm}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="md:col-span-5 flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={renewLoading}
                        onClick={handleRenewSubscription}
                        className="w-full py-4 rounded-2xl bg-brand-blue hover:bg-brand-navy text-white font-black text-sm sm:text-base shadow-glow flex items-center justify-center gap-2 transition-all"
                      >
                        <RefreshCw className={`w-5 h-5 ${renewLoading ? "animate-spin" : ""}`} />
                        <span>
                          {lang === "ar"
                            ? "تأكيد تجديد الاشتراك وتمديد تاريخ الانتهاء"
                            : "Renew Subscription & Extend End Date Now"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =====================================================================
                TAB 4: CONTACT COACH EL MASRY & WEEKLY FORM CHECK-IN HUB
               ===================================================================== */}
            {portalTab === "COACH" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Weekly Check-In Form */}
                <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl border-2 border-brand-black bg-white text-brand-black shadow-card-light space-y-5">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wider text-brand-blue block">
                      {lang === "ar"
                        ? "نموذج المتابعة الأسبوعية المباشرة مع الكابتن المصري"
                        : "DIRECT WEEKLY PROGRESS & FORM CHECK-IN"}
                    </span>
                    <h2 className="font-display text-2xl sm:text-4xl font-black text-brand-black mt-1">
                      {lang === "ar"
                        ? "أرسل تقرير أسبوعك وفيديوهات تمرينك للكابتن"
                        : "SEND YOUR WEEKLY REPORT & FORM VIDEOS"}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-black text-brand-black mb-1.5">
                        {lang === "ar" ? "الوزن الحالي (كجم)" : "Current Weight (kg)"}
                      </label>
                      <input
                        type="text"
                        value={checkInWeight}
                        onChange={(e) => setCheckInWeight(e.target.value)}
                        placeholder="74 kg"
                        className="w-full rounded-xl bg-brand-grey border border-brand-grey-mid px-3.5 py-2.5 text-sm font-bold text-brand-black"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-brand-black mb-1.5">
                        {lang === "ar"
                          ? "عدد أيام التمرين المنجزة هذا الأسبوع"
                          : "Completed Training Days This Week"}
                      </label>
                      <select
                        value={checkInCompletedDays}
                        onChange={(e) => setCheckInCompletedDays(e.target.value)}
                        className="w-full rounded-xl bg-brand-grey border border-brand-grey-mid px-3.5 py-2.5 text-sm font-bold text-brand-black"
                      >
                        <option value="1">1 Day</option>
                        <option value="2">2 Days</option>
                        <option value="3">3 Days</option>
                        <option value="4">4 Days</option>
                        <option value="5">5 Days</option>
                        <option value="6">6 Days</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-brand-black mb-1.5">
                      {lang === "ar"
                        ? "رابط فيديو التمرين لمراجعة التكنيك (اختياري — أو أرسله في المحادثة)"
                        : "Workout Form Video Link (Optional — or attach directly in WhatsApp)"}
                    </label>
                    <input
                      type="text"
                      value={checkInVideoLink}
                      onChange={(e) => setCheckInVideoLink(e.target.value)}
                      placeholder="https://drive.google.com/... or Instagram/YouTube link"
                      className="w-full rounded-xl bg-brand-grey border border-brand-grey-mid px-3.5 py-2.5 text-sm font-bold text-brand-black"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-brand-black mb-1.5">
                      {lang === "ar"
                        ? "ملاحظاتك، أوزانك/عداتك الجديدة، أو أي ألم في المفاصل"
                        : "Your Progress Notes, PRs, or Joint Feedback for Coach EL Masry"}
                    </label>
                    <textarea
                      rows={3}
                      value={checkInNotes}
                      onChange={(e) => setCheckInNotes(e.target.value)}
                      placeholder={
                        lang === "ar"
                          ? "أتممت جميع مجموعات العقلة والماصل أب بنجاح وأريد زيادة المستوى في الأسبوع القادم..."
                          : "Hit all my pull-up and muscle-up sets cleanly, ready to progress next week..."
                      }
                      className="w-full rounded-xl bg-brand-grey border border-brand-grey-mid p-3.5 text-sm font-bold text-brand-black"
                    />
                  </div>

                  <a
                    href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                      `مرحباً كابتن المصري 💪\nتقرير المتابعة الأسبوعية للمتدرب: ${user.name}\n• المستوى: ${user.level}\n• الوزن الحالي: ${
                        checkInWeight || "—"
                      } كجم\n• أيام التمرين المنجزة: ${checkInCompletedDays} أيام\n• رابط فيديو الأداء: ${
                        checkInVideoLink || "سأرفق الفيديو في المحادثة"
                      }\n• ملاحظاتي: ${checkInNotes || "جاهز لتحديث الأسبوع القادم!"}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-4 rounded-2xl bg-brand-blue hover:bg-brand-navy text-white font-black text-sm sm:text-base shadow-glow flex items-center justify-center gap-2 transition-all"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {lang === "ar"
                        ? "إرسال تقرير المتابعة الأسبوعية للكابتن عبر واتساب"
                        : "Send Weekly Check-In Report to Coach EL Masry on WhatsApp"}
                    </span>
                  </a>
                </div>

                {/* Direct Coach Channels */}
                <div className="lg:col-span-5 p-6 sm:p-8 rounded-3xl border-2 border-brand-blue bg-brand-black text-white shadow-card-dark flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <img
                        src="/images/coach/image7.jpeg"
                        alt="Captain EL Masry"
                        className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-brand-blue"
                      />
                      <div>
                        <span className="text-[11px] font-black uppercase text-brand-accent block">
                          DIRECT VIP COACHING SUPPORT
                        </span>
                        <h3 className="text-xl font-black text-white">CAPTAIN EL MASRY</h3>
                        <p className="text-xs text-brand-grey">
                          {lang === "ar"
                            ? "متابعة شخصية وتصحيح للتكنيك خطوة بخطوة"
                            : "Personal 1-on-1 form correction & plan updates"}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <a
                        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                          `مرحباً كابتن المصري، أنا المتدرب ${user.name}، لدي استفسار بخصوص التمرين:`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full p-4 rounded-2xl bg-brand-navy hover:bg-brand-blue border border-brand-blue/40 text-white font-black text-xs sm:text-sm flex items-center justify-between transition-all"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessageCircle className="w-5 h-5 text-brand-accent" />
                          <span>
                            {lang === "ar"
                              ? "محادثة مباشرة مع الكابتن على واتساب"
                              : "Direct WhatsApp Chat with Coach EL Masry"}
                          </span>
                        </span>
                        <span>→</span>
                      </a>

                      <a
                        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                          `مرحباً كابتن المصري، أنا المتدرب ${user.name}، أرسل لك فيديو لمراجعة التكنيك والأداء الصحيح:`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full p-4 rounded-2xl bg-brand-navy hover:bg-brand-blue border border-brand-blue/40 text-white font-black text-xs sm:text-sm flex items-center justify-between transition-all"
                      >
                        <span className="flex items-center gap-2.5">
                          <Video className="w-5 h-5 text-brand-accent" />
                          <span>
                            {lang === "ar"
                              ? "إرسال فيديو لتصحيح الأداء الحركي"
                              : "Submit Exercise Video for Form Correction"}
                          </span>
                        </span>
                        <span>→</span>
                      </a>

                      <a
                        href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                          `مرحباً كابتن المصري، أنا المتدرب ${user.name}، أرغب في تعديل تمرين في جدولي الأسبوعي:`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full p-4 rounded-2xl bg-brand-navy hover:bg-brand-blue border border-brand-blue/40 text-white font-black text-xs sm:text-sm flex items-center justify-between transition-all"
                      >
                        <span className="flex items-center gap-2.5">
                          <Sparkles className="w-5 h-5 text-brand-accent" />
                          <span>
                            {lang === "ar"
                              ? "طلب تعديل الجدول أو بدائل التمارين"
                              : "Request Exercise Modification / Substitution"}
                          </span>
                        </span>
                        <span>→</span>
                      </a>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-brand-grey leading-relaxed">
                    {lang === "ar"
                      ? "مواعيد مراجعة الفيديوهات وتحديث الجداول الأسبوعية: يراجع الكابتن المصري جميع رسائل المتدربين شخصياً ويقوم بتحديث جدولك الأسبوعي في حسابك."
                      : "Coach EL Masry personally reviews all athlete form videos and updates your next week's schedule directly in your account."}
                  </div>
                </div>
              </div>
            )}

            {/* =====================================================================
                TAB 5: EDIT PROFILE DATA & ATTACH PHOTO
               ===================================================================== */}
            {portalTab === "PROFILE" && (
              <div className="p-6 sm:p-8 rounded-3xl border-2 border-brand-blue bg-gradient-to-b from-brand-black via-brand-navy to-[#05070B] text-white shadow-card-dark space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-4">
                  <div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-brand-accent block">
                      {lang === "ar" ? "إعدادات الحساب الشخصي" : "ATHLETE ACCOUNT SETTINGS"}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      {lang === "ar"
                        ? "تعديل البيانات الشخصية وإرفاق صورتك"
                        : "Edit Personal Profile, Contact & Photo"}
                    </h2>
                    <p className="text-xs text-brand-grey font-medium mt-1">
                      {lang === "ar"
                        ? "يمكنك تعديل اسمك، بريدك، هاتفك، قياساتك البدنية، وإرفاق صورتك الشخصية."
                        : "Update your name, contact information, biometric measurements, and profile photo."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPortalTab("SCHEDULE")}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all"
                  >
                    {lang === "ar" ? "← العودة للجدول التدريبي" : "← Back to Workout Plan"}
                  </button>
                </div>

                {profileSuccessMsg && (
                  <div className="p-4 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 text-emerald-200 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-glow">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>{profileSuccessMsg}</span>
                  </div>
                )}

                {profileError && (
                  <div className="p-4 rounded-2xl bg-red-500/20 border-2 border-red-500 text-red-200 text-xs sm:text-sm font-bold flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  {/* Photo Upload Section */}
                  <div className="p-5 rounded-2xl bg-black/40 border border-white/15 space-y-4">
                    <div className="text-xs font-black uppercase text-brand-accent flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-brand-blue" />
                      <span>
                        {lang === "ar" ? "الصورة الشخصية للمتدرب" : "Athlete Profile Photo"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-5">
                      <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-brand-navy border-2 border-brand-blue shadow-glow shrink-0 flex items-center justify-center">
                        {profilePhotoUrl ? (
                          <img
                            src={profilePhotoUrl}
                            alt="Profile"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-display text-4xl font-black text-white">
                            {(profileName || user.name || "A").charAt(0).toUpperCase()}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-[260px] space-y-2.5">
                        <div className="flex flex-wrap gap-2">
                          <label className="cursor-pointer px-4 py-2 rounded-xl bg-brand-blue hover:bg-brand-navy text-white text-xs font-black flex items-center gap-2 shadow-glow transition-all">
                            <Upload className="w-4 h-4 text-white" />
                            <span>
                              {lang === "ar"
                                ? "اختر صورة من جهازك"
                                : "Choose Image from Device"}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handlePhotoFileUpload}
                            />
                          </label>

                          {profilePhotoUrl && (
                            <button
                              type="button"
                              onClick={() => setProfilePhotoUrl("")}
                              className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 text-xs font-bold transition-all"
                            >
                              {lang === "ar" ? "إزالة الصورة" : "Remove Photo"}
                            </button>
                          )}
                        </div>

                        <div>
                          <label className="block text-[11px] text-white/60 font-bold mb-1">
                            {lang === "ar"
                              ? "أو ادخل رابط الصورة مباشرة (URL):"
                              : "Or enter direct image URL:"}
                          </label>
                          <input
                            type="text"
                            value={profilePhotoUrl}
                            onChange={(e) => setProfilePhotoUrl(e.target.value)}
                            placeholder="https://example.com/my-photo.jpg or /images/coach/image1.jpeg"
                            className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2 text-xs text-white outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Personal Contact Details */}
                  <div className="p-5 rounded-2xl bg-black/40 border border-white/15 space-y-4">
                    <div className="text-xs font-black uppercase text-brand-accent flex items-center gap-1.5">
                      <UserIcon className="w-4 h-4 text-brand-blue" />
                      <span>
                        {lang === "ar" ? "البيانات الأساسية والتواصل" : "Account & Contact Information"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "الاسم الكامل" : "Full Name"} *
                        </label>
                        <input
                          type="text"
                          required
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "البريد الإلكتروني" : "Email Address"} *
                        </label>
                        <input
                          type="email"
                          required
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "رقم الهاتف / واتساب" : "Phone / WhatsApp"} *
                        </label>
                        <input
                          type="tel"
                          required
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Biometrics & Training Goals */}
                  <div className="p-5 rounded-2xl bg-black/40 border border-white/15 space-y-4">
                    <div className="text-xs font-black uppercase text-brand-accent flex items-center gap-1.5">
                      <Dumbbell className="w-4 h-4 text-brand-blue" />
                      <span>
                        {lang === "ar" ? "البيانات البدنية والهدف الرياضي" : "Biometrics & Training Goals"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "العمر (سنة)" : "Age (Years)"}
                        </label>
                        <input
                          type="number"
                          min={12}
                          max={99}
                          value={profileAge}
                          onChange={(e) => setProfileAge(e.target.value)}
                          placeholder="24"
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "الطول (سم)" : "Height (cm)"}
                        </label>
                        <input
                          type="number"
                          min={100}
                          max={230}
                          value={profileHeight}
                          onChange={(e) => setProfileHeight(e.target.value)}
                          placeholder="178"
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-white/70 font-bold mb-1">
                          {lang === "ar" ? "الوزن الحالي (كجم)" : "Current Weight (kg)"}
                        </label>
                        <input
                          type="number"
                          step="0.5"
                          min={35}
                          max={250}
                          value={profileWeight}
                          onChange={(e) => setProfileWeight(e.target.value)}
                          placeholder="74"
                          className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-white/70 font-bold mb-1">
                        {lang === "ar" ? "الهدف التدريبي الأساسي" : "Primary Training Goal"}
                      </label>
                      <input
                        type="text"
                        value={profileGoal}
                        onChange={(e) => setProfileGoal(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "مثال: إتقان الماصل أب، نزول نسبة الدهون، القوة العضلية"
                            : "e.g., Master Bar Muscle-up, Front Lever, Fat Loss"
                        }
                        className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm text-white font-bold outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-white/70 font-bold mb-1">
                        {lang === "ar"
                          ? "إصابات سابقة أو ملاحظات صحية للكابتن"
                          : "Past Injuries or Health Notes for the Coach"}
                      </label>
                      <textarea
                        rows={2}
                        value={profileInjuries}
                        onChange={(e) => setProfileInjuries(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "اكتب أي إصابة في الكتف أو المعصم أو ملاحظات لياقية..."
                            : "Any shoulder, wrist issues or fitness notes..."
                        }
                        className="w-full rounded-xl bg-black/60 border border-white/20 focus:border-brand-blue px-3.5 py-2 text-xs text-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="flex-1 py-4 rounded-xl bg-brand-blue hover:bg-brand-navy text-white font-black text-xs sm:text-sm shadow-glow flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                    >
                      {profileSaving ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>
                        {profileSaving
                          ? lang === "ar"
                            ? "جاري حفظ التعديلات..."
                            : "Saving Profile Changes..."
                          : lang === "ar"
                          ? "حفظ بيانات الحساب والصورة"
                          : "Save Account Data & Photo"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPortalTab("SCHEDULE")}
                      className="px-5 py-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-black text-xs sm:text-sm transition-all"
                    >
                      {lang === "ar" ? "إلغاء" : "Cancel"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Multi-Video Series Modal for Client Training Library */}
      {selectedLibraryEx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-black/85 backdrop-blur-md">
          <div className="w-full max-w-4xl rounded-3xl border-2 border-brand-blue bg-brand-black text-white overflow-hidden shadow-glow-lg">
            <div className="flex justify-between items-center px-6 py-4 border-b border-white/15 bg-brand-navy">
              <div>
                <span className="text-[10px] font-black uppercase text-brand-accent block">
                  {selectedLibraryEx.level} • {selectedLibraryEx.skill}
                </span>
                <span className="font-black text-sm sm:text-base">
                  {lang === "ar" ? selectedLibraryEx.titleAr : selectedLibraryEx.titleEn}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLibraryEx(null)}
                className="px-3.5 py-1.5 rounded-xl bg-white text-brand-black text-xs font-black"
              >
                {lang === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 bg-black aspect-video flex items-center justify-center">
                {(() => {
                  const currentUrl =
                    selectedLibraryEx.videoSeries?.[activeSeriesIdx]?.videoUrl ||
                    selectedLibraryEx.videoUrl ||
                    "";
                  const isDirectVideo =
                    currentUrl.endsWith(".mp4") ||
                    currentUrl.includes("/videos/") ||
                    currentUrl.startsWith("blob:") ||
                    currentUrl.startsWith("data:video");

                  return isDirectVideo ? (
                    <video
                      key={currentUrl}
                      src={currentUrl}
                      controls
                      autoPlay
                      playsInline
                      className="w-full h-full object-contain bg-black"
                    />
                  ) : (
                    <iframe
                      key={currentUrl}
                      src={currentUrl}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  );
                })()}
              </div>
              <div className="lg:col-span-4 p-5 bg-brand-navy flex flex-col justify-between space-y-4 max-h-[420px] overflow-y-auto">
                <div className="space-y-3">
                  <div className="text-xs font-black uppercase text-brand-accent">
                    {lang === "ar"
                      ? "أجزاء السلسلة التعليمية والتكنيك:"
                      : "Progression Series & Form Steps:"}
                  </div>
                  {(selectedLibraryEx.videoSeries && selectedLibraryEx.videoSeries.length > 0
                    ? selectedLibraryEx.videoSeries
                    : [
                        {
                          id: "main",
                          stepNumber: 1,
                          titleAr: selectedLibraryEx.titleAr,
                          titleEn: selectedLibraryEx.titleEn,
                          level: selectedLibraryEx.level,
                          videoUrl: selectedLibraryEx.videoUrl,
                        },
                      ]
                  ).map((step, sIdx) => (
                    <button
                      key={step.id || sIdx}
                      type="button"
                      onClick={() => setActiveSeriesIdx(sIdx)}
                      className={`w-full p-3 rounded-xl text-start text-xs font-bold border transition-all flex items-center justify-between gap-2 ${
                        activeSeriesIdx === sIdx
                          ? "bg-brand-blue text-white border-white shadow-glow"
                          : "bg-black/40 text-brand-grey border-white/10 hover:border-brand-blue"
                      }`}
                    >
                      <span className="truncate">
                        {sIdx + 1}. {lang === "ar" ? step.titleAr : step.titleEn}
                      </span>
                      <Play className="w-3.5 h-3.5 shrink-0 fill-current" />
                    </button>
                  ))}
                </div>

                <div className="space-y-2 border-t border-white/15 pt-3">
                  <div className="text-xs font-black text-white">
                    {lang === "ar" ? "خطوات التكنيك الصحيح:" : "Key Form Cues:"}
                  </div>
                  <ul className="text-[11px] text-brand-grey space-y-1 list-disc ps-4">
                    {(lang === "ar" ? selectedLibraryEx.cuesAr : selectedLibraryEx.cuesEn).map(
                      (c, i) => (
                        <li key={i}>{c}</li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-black/85 backdrop-blur-md">
          <div className="w-full max-w-3xl rounded-3xl border-2 border-brand-blue bg-brand-black text-white overflow-hidden">
            <div className="flex justify-between items-center px-6 py-4 border-b border-white/15 bg-brand-navy">
              <span className="font-black text-sm">
                {lang === "ar" ? "فيديو شرح التمرين" : "Exercise Explanation Video"}
              </span>
              <button
                type="button"
                onClick={() => setActiveVideoUrl(null)}
                className="px-3 py-1 rounded-lg bg-white text-brand-black text-xs font-black"
              >
                {lang === "ar" ? "إغلاق" : "Close"}
              </button>
            </div>
            <div className="aspect-video w-full bg-black flex items-center justify-center">
              {(() => {
                const url = activeVideoUrl || "";
                const isDirect =
                  url.endsWith(".mp4") ||
                  url.includes("/videos/") ||
                  url.startsWith("blob:") ||
                  url.startsWith("data:video");
                return isDirect ? (
                  <video
                    key={url}
                    src={url}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <iframe src={url} className="w-full h-full" allowFullScreen />
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar for Client Account Portal */}
      {user && (
        <nav
          aria-label="Client Portal Mobile Navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#05070B]/95 backdrop-blur-xl border-t-2 border-brand-blue px-2 py-1.5 shadow-[0_-10px_30px_rgba(0,0,0,0.85)]"
        >
          <div className="grid grid-cols-5 items-center gap-1 max-w-md mx-auto">
            {[
              { id: "SCHEDULE", ar: "جدولي", en: "Schedule", icon: Calendar },
              { id: "LIBRARY", ar: "المكتبة", en: "Library", icon: BookOpen },
              { id: "SUBSCRIPTION", ar: "اشتراكي", en: "Renew", icon: CreditCard },
              { id: "PROFILE", ar: "حسابي", en: "Profile", icon: UserIcon },
              { id: "COACH", ar: "الكابتن", en: "Coach", icon: MessageCircle },
            ].map((item) => {
              const Icon = item.icon;
              const isAct = portalTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPortalTab(item.id as typeof portalTab)}
                  className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-black transition-all ${
                    isAct
                      ? "bg-brand-blue text-white shadow-glow"
                      : "text-brand-grey hover:text-white"
                  }`}
                >
                  <Icon className="w-4 h-4 mb-0.5" />
                  <span>{lang === "ar" ? item.ar : item.en}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
