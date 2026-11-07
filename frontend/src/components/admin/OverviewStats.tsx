import React from "react";
import { Subscription } from "../../../../shared/types";
import {
  Users,
  CheckCircle2,
  Dumbbell,
  Trophy,
  ArrowUpRight,
  Plus,
  RefreshCw,
  Download,
  Calendar,
  Sparkles,
  TrendingUp,
  CreditCard,
  Layers,
} from "lucide-react";

export function OverviewStats({
  subscriptions,
  exercisesCount,
  weeklyPlansCount,
  revenueCurrency,
  setRevenueCurrency,
  displayedRevenue,
  lang,
  onNavigateTab,
  onSyncRates,
}: {
  subscriptions: Subscription[];
  exercisesCount: number;
  weeklyPlansCount: number;
  revenueCurrency: "EGP" | "USD";
  setRevenueCurrency: (c: "EGP" | "USD") => void;
  displayedRevenue: string;
  lang: "ar" | "en";
  onNavigateTab?: (tab: string) => void;
  onSyncRates?: () => void;
}) {
  const activeSubs = subscriptions.filter(
    (s) => s.status === "ACTIVE" || s.status === "PAID"
  );
  const activeSubsCount = activeSubs.length;
  const expiredCount = subscriptions.filter((s) => s.status === "EXPIRED").length;
  const pendingCount = subscriptions.filter((s) => s.status === "PENDING").length;

  const levelCounts = {
    BEGINNER: subscriptions.filter((s) => s.assessedLevel === "BEGINNER").length,
    INTERMEDIATE: subscriptions.filter((s) => s.assessedLevel === "INTERMEDIATE").length,
    ADVANCED: subscriptions.filter((s) => s.assessedLevel === "ADVANCED").length,
  };

  const totalSubs = subscriptions.length || 1;
  const activePercent = Math.round((activeSubsCount / totalSubs) * 100);

  // All 12 verified photos of Captain EL Masry
  const coachPhotos = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  return (
    <div className="space-y-6">
      {/* =====================================================================
          1. QUICK ACTIONS COMMAND BAR (Baby blue & clean white-grey styling)
         ===================================================================== */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white border border-sky-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center font-bold shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-slate-900">
              {lang === "ar" ? "لوحة الإجراءات السريعة للإدارة" : "Admin Quick Action Hub"}
            </h4>
            <p className="text-[11px] text-slate-500">
              {lang === "ar"
                ? "اختصارات لإتمام مهام التدريب والمتابعة بضغطة واحدة"
                : "Fast 1-click shortcuts for daily coaching & workout management"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateTab && (
            <>
              <button
                type="button"
                onClick={() => onNavigateTab("PLANS")}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm shadow-sky-500/20 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === "ar" ? "إنشاء جدول أسبوعي" : "New Workout Plan"}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab("EXERCISES")}
                className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center gap-1.5 transition-all"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>{lang === "ar" ? "+ تمرين جديد" : "+ Add Exercise"}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab("SUBSCRIPTIONS")}
                className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <Users className="w-3.5 h-3.5 text-sky-600" />
                <span>{lang === "ar" ? "قائمة المتدربين" : "View Athletes"}</span>
              </button>
            </>
          )}

          {onSyncRates && (
            <button
              type="button"
              onClick={onSyncRates}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1.5 transition-all"
              title={lang === "ar" ? "تحديث أسعار الصرف الحية" : "Sync Live Exchange Rates"}
            >
              <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden sm:inline">
                {lang === "ar" ? "تحديث العملات" : "Sync Rates"}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* =====================================================================
          2. CORE METRICS TILES (Comfortable Eye-Friendly Baby Blue & White)
         ===================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Total Athletes */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-sky-300 transition-all shadow-sm flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="uppercase tracking-wider">
              {lang === "ar" ? "إجمالي المتدربين والاشتراكات" : "Total Subscriptions"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-display font-black text-slate-900">
              {subscriptions.length}
            </span>
            <span className="text-xs font-bold">
              {pendingCount > 0 ? (
                <span className="text-amber-600 font-black">
                  {pendingCount} {lang === "ar" ? "قيد التأكيد" : "pending"}
                </span>
              ) : (
                <span className="text-emerald-600 font-black">
                  {lang === "ar" ? "بيانات مكتملة" : "All verified"}
                </span>
              )}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>{lang === "ar" ? "منتهي:" : "Expired:"} {expiredCount}</span>
            <span>{lang === "ar" ? "نشط:" : "Active:"} {activeSubsCount}</span>
          </div>
        </div>

        {/* Metric 2: Active Subscriptions */}
        <div className="p-5 rounded-2xl bg-white border border-sky-200/80 shadow-sm hover:border-sky-300 transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="uppercase tracking-wider">
              {lang === "ar" ? "الاشتراكات النشطة حالياً" : "Active Athletes"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-display font-black text-slate-900">
              {activeSubsCount}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black">
              {activePercent}% {lang === "ar" ? "معدل النشاط" : "Active"}
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all"
              style={{ width: `${Math.max(activePercent, 10)}%` }}
            />
          </div>
        </div>

        {/* Metric 3: Total Revenue */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-sky-100/50 to-white border border-sky-200 shadow-sm hover:border-sky-300 transition-all flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-sky-800">
            <span className="uppercase tracking-wider">
              {lang === "ar" ? "إجمالي الإيرادات" : "Total Revenue"}
            </span>
            <div className="flex bg-white p-0.5 rounded-lg border border-sky-200 shadow-xs">
              <button
                type="button"
                onClick={() => setRevenueCurrency("EGP")}
                className={`px-2 py-0.5 rounded text-[10px] font-black transition-all ${
                  revenueCurrency === "EGP"
                    ? "bg-sky-500 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                EGP
              </button>
              <button
                type="button"
                onClick={() => setRevenueCurrency("USD")}
                className={`px-2 py-0.5 rounded text-[10px] font-black transition-all ${
                  revenueCurrency === "USD"
                    ? "bg-sky-500 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                USD
              </button>
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-display font-black text-slate-900">
            {displayedRevenue}
          </div>
          <div className="text-[11px] font-bold text-sky-700 flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5" />
            <span>{lang === "ar" ? "مدفوع عبر إنستاباي وواتساب والبطاقات" : "InstaPay, Cards & Gateways"}</span>
          </div>
        </div>

        {/* Metric 4: Content Assets (Exercises & Weekly Plans) */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200/80 hover:border-sky-300 transition-all shadow-sm flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span className="uppercase tracking-wider">
              {lang === "ar" ? "التمارين والجداول المنشورة" : "Workouts & Exercises"}
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center">
              <Dumbbell className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-3xl font-display font-black text-slate-900">
              {exercisesCount}
              <span className="text-sm font-sans font-bold text-slate-400 mx-1.5">/</span>
              <span className="text-sky-600">{weeklyPlansCount}</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              {lang === "ar" ? "تمارين / جداول" : "Exercises / Plans"}
            </span>
          </div>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
            <span>{lang === "ar" ? "سلاسل متعددة الفيديوهات" : "Multi-Video Series"}</span>
            <span className="text-sky-600 font-bold">5-Part Preset ✓</span>
          </div>
        </div>
      </div>

      {/* =====================================================================
          3. ATHLETE LEVEL DISTRIBUTION & VERIFIED MEDIA REPOSITORY
         ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Athlete Level Breakdown */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm sm:text-base text-slate-900">
                {lang === "ar"
                  ? "توزيع مستويات المتدربين (نتائج اختبار المستوى)"
                  : "Athlete Strength Tier Distribution"}
              </h3>
              <p className="text-xs text-slate-500">
                {lang === "ar"
                  ? "تصنيف المتدربين المسجلين لتخصيص البرامج الأسبوعية"
                  : "Based on 10-question calisthenics assessment results"}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
              {subscriptions.length} {lang === "ar" ? "متدرب" : "athletes"}
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {[
              {
                key: "BEGINNER",
                labelAr: "مبتدئ (Beginner)",
                labelEn: "Beginner Level",
                count: levelCounts.BEGINNER,
                color: "bg-slate-400",
                textColor: "text-slate-700",
              },
              {
                key: "INTERMEDIATE",
                labelAr: "متوسط (Intermediate)",
                labelEn: "Intermediate Level",
                count: levelCounts.INTERMEDIATE,
                color: "bg-sky-500",
                textColor: "text-sky-700",
              },
              {
                key: "ADVANCED",
                labelAr: "متقدم (Advanced)",
                labelEn: "Advanced Level",
                count: levelCounts.ADVANCED,
                color: "bg-blue-600",
                textColor: "text-blue-800",
              },
            ].map((item) => {
              const pct = subscriptions.length
                ? Math.round((item.count / subscriptions.length) * 100)
                : 0;
              return (
                <div
                  key={item.key}
                  className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/70 space-y-2"
                >
                  <div className="flex justify-between items-center text-xs font-bold">
                    <span className={`font-black ${item.textColor}`}>
                      {lang === "ar" ? item.labelAr : item.labelEn}
                    </span>
                    <span className="text-slate-700">
                      {item.count}{" "}
                      <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${item.color} rounded-full transition-all`}
                      style={{ width: `${Math.max(pct, item.count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Coach Verified Photo & Media Showcase (All 11 Photos) */}
        <div className="lg:col-span-6 p-6 rounded-2xl bg-white border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-sky-500" />
                <span>
                  {lang === "ar"
                    ? "مكتبة صور الكابتن المصري (١٢ صورة موثقة مع الماصل أب)"
                    : "COACH MEDIA REPOSITORY (12 VERIFIED ASSETS)"}
                </span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-black">
                100% Active ✓
              </span>
            </div>
            <p className="text-xs text-slate-500">
              {lang === "ar"
                ? "تشمل صور منصات التتويج، بطولات MOVE، Cali Coast، EGYFit، بطولة الجمهورية، و iFlag."
                : "Includes official podium handover photos, MOVE championships, Cali Coast, EGYFit, Nationals, and iFlag."}
            </p>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-6 gap-2 py-2">
            {coachPhotos.map((n) => (
              <div
                key={n}
                className="group relative rounded-xl overflow-hidden border border-slate-200 aspect-square bg-slate-100 hover:border-sky-400 shadow-xs hover:shadow-sm transition-all"
              >
                <img
                  src={`/images/coach/image${n}.jpeg`}
                  alt={`Coach Asset ${n}`}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-sky-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-black text-white">
                  #{n}
                </div>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-[#F8FAFC] border border-slate-200/70 flex items-center justify-between text-xs text-slate-500">
            <span>
              {lang === "ar"
                ? "مستخدمة في الهيرو، البوديم، الباقات، وبوابة المتدرب"
                : "Used across Hero, Podiums, Pricing, Exercises & Client Portal"}
            </span>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("CMS")}
                className="text-sky-600 hover:text-sky-800 font-bold flex items-center gap-1 text-[11px]"
              >
                <span>{lang === "ar" ? "تعديل في CMS" : "Edit in CMS"}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
