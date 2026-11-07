import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useApp } from "../../context/AppContext";
import { authService } from "../../services/authService";
import { siteService } from "../../services/siteService";
import { subscriptionService } from "../../services/subscriptionService";
import { weeklyPlanService } from "../../services/weeklyPlanService";
import { currencyService } from "../../services/currencyService";
import { OverviewStats } from "../../components/admin/OverviewStats";
import {
  Subscription,
  WeeklyPlan,
  WeeklyPlanDay,
  PricingPlan,
  Exercise,
  ExerciseVideoItem,
  Transformation,
  CurrencyConfig,
  User,
} from "../../../../shared/types";
import {
  Shield,
  Users,
  TrendingUp,
  Search,
  Download,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  LogOut,
  ArrowLeft,
  Globe,
  CheckCircle2,
  Calendar,
  Dumbbell,
  FileText,
  HelpCircle,
  Coins,
  KeyRound,
  Layers,
  Edit3,
  Upload,
  Clock,
  BookOpen,
  Moon,
  Play,
  MessageCircle,
  Star,
  Award,
  Sparkles,
  Trophy,
  Image as ImageIcon,
} from "lucide-react";

export function AdminDashboardPage() {
  const {
    lang,
    setLang,
    siteConfig,
    pricingPlans,
    currencies,
    exercises,
    quizConfig,
    transformations,
    refreshSiteData,
  } = useApp();

  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    "OVERVIEW" | "SUBSCRIPTIONS" | "PLANS" | "EXERCISES" | "CURRENCIES" | "CMS" | "QUIZ"
  >("OVERVIEW");

  const [loginEmail, setLoginEmail] = useState("admin@elmasry.com");
  const [loginPassword, setLoginPassword] = useState("ElMasry@2026");
  const [loginError, setLoginError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdError, setPwdError] = useState("");

  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [weeklyPlans, setWeeklyPlans] = useState<WeeklyPlan[]>([]);
  const [revenueCurrency, setRevenueCurrency] = useState<"EGP" | "USD">("EGP");
  const [saveBanner, setSaveBanner] = useState("");

  const [subSearch, setSubSearch] = useState("");
  const [subStatusFilter, setSubStatusFilter] = useState("ALL");
  const [subLevelFilter, setSubLevelFilter] = useState("ALL");

  const [editSiteConfig, setEditSiteConfig] = useState(siteConfig);
  const [editPricingPlans, setEditPricingPlans] = useState<PricingPlan[]>(pricingPlans);
  const [editCurrencies, setEditCurrencies] = useState<CurrencyConfig[]>(currencies);
  const [editExercises, setEditExercises] = useState<Exercise[]>(exercises);
  const [editQuizConfig, setEditQuizConfig] = useState(quizConfig);
  const [editTransformations, setEditTransformations] =
    useState<Transformation[]>(transformations);

  // CMS Sub-Tab State
  const [cmsSubTab, setCmsSubTab] = useState<
    "TROPHIES" | "TRANSFORMATIONS" | "REVIEWS" | "GENERAL"
  >("TROPHIES");

  // CMS Transformations Form State
  const [editingTransId, setEditingTransId] = useState<string | null>(null);
  const [transClientNameAr, setTransClientNameAr] = useState("");
  const [transClientNameEn, setTransClientNameEn] = useState("");
  const [transDurationAr, setTransDurationAr] = useState("١٢ أسبوع");
  const [transDurationEn, setTransDurationEn] = useState("12 Weeks");
  const [transQuoteAr, setTransQuoteAr] = useState("");
  const [transQuoteEn, setTransQuoteEn] = useState("");
  const [transLevel, setTransLevel] = useState("INTERMEDIATE");
  const [transBeforePhoto, setTransBeforePhoto] = useState("/images/coach/image1.jpeg");
  const [transAfterPhoto, setTransAfterPhoto] = useState("/images/coach/image2.jpeg");
  const [transVideoUrl, setTransVideoUrl] = useState("");
  const [transFeatured, setTransFeatured] = useState(true);

  // CMS Reviews / Testimonials Form State
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewNameAr, setReviewNameAr] = useState("");
  const [reviewNameEn, setReviewNameEn] = useState("");
  const [reviewLevelAr, setReviewLevelAr] = useState("متدرب مستوى متوسط");
  const [reviewLevelEn, setReviewLevelEn] = useState("Intermediate Athlete");
  const [reviewTextAr, setReviewTextAr] = useState("");
  const [reviewTextEn, setReviewTextEn] = useState("");
  const [reviewRating, setReviewRating] = useState(5);

  // CMS Trophies & Championship Honors Form State
  const [editingTrophyId, setEditingTrophyId] = useState<string | null>(null);
  const [trophyMedal, setTrophyMedal] = useState("🥇");
  const [trophyRankAr, setTrophyRankAr] = useState("المركز الأول 1st Place");
  const [trophyRankEn, setTrophyRankEn] = useState("1st Place Gold Medalist");
  const [trophyTitleAr, setTrophyTitleAr] = useState("");
  const [trophyTitleEn, setTrophyTitleEn] = useState("");
  const [trophyYear, setTrophyYear] = useState("2025");
  const [trophyCategoryAr, setTrophyCategoryAr] = useState("فئة القوة والتحمل (Strength & Endurance)");
  const [trophyCategoryEn, setTrophyCategoryEn] = useState("Strength & Endurance Category");

  const [editingExId, setEditingExId] = useState<string | null>(null);
  const [newExTitleAr, setNewExTitleAr] = useState("");
  const [newExTitleEn, setNewExTitleEn] = useState("");
  const [newExDescAr, setNewExDescAr] = useState("");
  const [newExDescEn, setNewExDescEn] = useState("");
  const [newExLevel, setNewExLevel] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">("BEGINNER");
  const [newExMuscle, setNewExMuscle] = useState("BACK");
  const [newExSkill, setNewExSkill] = useState("PULL_UPS");
  const [newExVideo, setNewExVideo] = useState("https://www.youtube.com/embed/eGo4IYlbE5g");
  const [newExDownloadUrl, setNewExDownloadUrl] = useState("");
  const [newExThumb, setNewExThumb] = useState("/images/coach/image1.jpeg");
  const [showThumbUrlInput, setShowThumbUrlInput] = useState(false);
  const [newExSeries, setNewExSeries] = useState<ExerciseVideoItem[]>([
    {
      id: "step-1",
      stepNumber: 1,
      titleAr: "الجزء ١: الأساسيات وتجهيز المفاصل",
      titleEn: "Part 1: Beginner Foundation & Scapular Prep",
      level: "BEGINNER",
      videoUrl: "https://www.youtube.com/embed/eGo4IYlbE5g",
      downloadUrl: "",
      duration: "04:00",
      notesAr: "ابدأ بهذا التمرين التأسيسي قبل الانتقال للمستوى التالي",
      notesEn: "Master this foundational progression before advancing",
    },
  ]);

  const [editingWpId, setEditingWpId] = useState<string | null>(null);
  const [selectedSubId, setSelectedSubId] = useState<string>("");
  const [wpLibraryAccess, setWpLibraryAccess] = useState<boolean>(true);
  const [wpTitleAr, setWpTitleAr] = useState("");
  const [wpTitleEn, setWpTitleEn] = useState("");
  const [wpWeekNumber, setWpWeekNumber] = useState(1);
  const [wpTargetLevel, setWpTargetLevel] = useState<"BEGINNER" | "INTERMEDIATE" | "ADVANCED">("BEGINNER");
  const [wpNotesAr, setWpNotesAr] = useState("");
  const [wpNotesEn, setWpNotesEn] = useState("");
  const [wpDays, setWpDays] = useState<WeeklyPlanDay[]>([
    {
      dayNumber: 1,
      titleAr: "اليوم الأول: قوة السحب والماصل أب",
      titleEn: "Day 1: Pulling Power & Muscle-Up Progression",
      isRestDay: false,
      exercises: [
        {
          exerciseId: "ex-1",
          titleAr: "العقلة القياسية (Strict Pull-ups)",
          titleEn: "Strict Scapular Pull-ups",
          sets: 4,
          reps: "8-10",
          restSeconds: 90,
          notesAr: "تحكم كامل في النزول لمدة ثانيتين",
          notesEn: "Control 2s eccentric on every rep",
          videoUrl: "https://www.youtube.com/embed/eGo4IYlbE5g",
          cuesAr: [
            "ابدأ من التعلق الكامل بفرط الذراعين",
            "اسحب لوحي الكتف للأسفل قبل ثني الكوع",
          ],
          cuesEn: [
            "Start from a dead hang with active shoulders",
            "Depress scapulae before bending elbows",
          ],
        },
      ],
    },
    {
      dayNumber: 2,
      titleAr: "اليوم الثاني: راحة واستشفاء عضلي ومرونة المفاصل",
      titleEn: "Day 2: Rest & Active Joint Mobility Recovery",
      isRestDay: true,
      restNotesAr: "يوم راحة واستشفاء — ١٥ دقيقة إطالات للكتف والمعصم مع نوم ٨ ساعات.",
      restNotesEn: "Active recovery day — 15m shoulder & wrist mobility, hydration, and 8h sleep.",
      exercises: [],
    },
  ]);

  const showSavedToast = (msg: string) => {
    setSaveBanner(msg);
    setTimeout(() => setSaveBanner(""), 3500);
  };

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const authData = await authService.getSession();
      if (authData.user && authData.user.role === "ADMIN") {
        setAdminUser(authData.user);
        const [subData, siteData] = await Promise.all([
          subscriptionService.getAll(),
          siteService.fetchPublicBundle(),
        ]);
        setSubscriptions(subData.subscriptions || []);
        setWeeklyPlans(subData.weeklyPlans || []);
        setEditSiteConfig(siteData.siteConfig);
        setEditPricingPlans(siteData.pricingPlans);
        setEditCurrencies(siteData.currencies);
        setEditExercises(siteData.exercises);
        setEditQuizConfig(siteData.quizConfig);
        setEditTransformations(siteData.transformations);
      } else {
        setAdminUser(null);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    try {
      const data = await authService.login(loginEmail, loginPassword);
      if (data.user?.role !== "ADMIN") {
        setLoginError("This account does not have Admin privileges.");
        return;
      }
      await loadAdminData();
    } catch (err: unknown) {
      setLoginError(err instanceof Error ? err.message : "Invalid admin credentials");
    }
  };

  const handleForcePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError("");
    if (newPassword.length < 6) {
      setPwdError("Password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("Passwords do not match");
      return;
    }
    try {
      await authService.changePassword(newPassword);
      showSavedToast(lang === "ar" ? "تم تحديث كلمة المرور بنجاح!" : "Admin password updated!");
      await loadAdminData();
    } catch {
      setPwdError("Failed to update password");
    }
  };

  const handleLogout = async () => {
    await authService.logout();
    setAdminUser(null);
  };

  const handleSaveSiteData = async (payload: Record<string, unknown>, message: string) => {
    await siteService.updateSiteBundle(payload);
    await refreshSiteData();
    showSavedToast(message);
  };

  const handleUpdateSubscription = async (id: string, updates: Record<string, unknown>) => {
    const data = await subscriptionService.update(id, updates);
    setSubscriptions((prev) => prev.map((s) => (s.id === id ? data.subscription : s)));
    showSavedToast(lang === "ar" ? "تم تحديث حالة الاشتراك" : "Subscription updated");
  };

  const handleDeleteSubscription = async (id: string) => {
    await subscriptionService.remove(id);
    setSubscriptions((prev) => prev.filter((s) => s.id !== id));
    showSavedToast(lang === "ar" ? "تم حذف الاشتراك" : "Subscription deleted");
  };

  const handleExportCsv = () => {
    window.open("/api/subscriptions/export/csv", "_blank");
  };

  const handleSyncExchangeRates = async () => {
    const data = await currencyService.syncLiveRates();
    setEditCurrencies(data.currencies);
    await refreshSiteData();
    showSavedToast(
      lang === "ar" ? "تم تحديث أسعار الصرف بنجاح!" : "Exchange rates synced & cached!"
    );
  };

  const selectedAthleteSub = subscriptions.find((s) => s.id === selectedSubId) || null;

  const handleSelectAthleteForPlan = (sub: Subscription | null) => {
    if (!sub) {
      setSelectedSubId("");
      setEditingWpId(null);
      setWpTitleAr("");
      setWpTitleEn("");
      return;
    }
    setSelectedSubId(sub.id);
    setWpTargetLevel(sub.assessedLevel);
    setWpLibraryAccess(true);

    // Check if this athlete already has an assigned weekly plan
    const existingPlan = weeklyPlans.find(
      (wp) => wp.subscriptionId === sub.id || (sub.userId && wp.userId === sub.userId)
    );
    if (existingPlan) {
      setEditingWpId(existingPlan.id);
      setWpTitleAr(existingPlan.titleAr);
      setWpTitleEn(existingPlan.titleEn);
      setWpWeekNumber(existingPlan.weekNumber);
      setWpTargetLevel(existingPlan.targetLevel || sub.assessedLevel);
      setWpNotesAr(existingPlan.notesAr || "");
      setWpNotesEn(existingPlan.notesEn || "");
      setWpLibraryAccess(existingPlan.libraryAccessGranted ?? true);
      setWpDays(existingPlan.days);
    } else {
      setEditingWpId(null);
      setWpTitleAr(`البرنامج الأسبوعي المخصص — ${sub.clientName} (الأسبوع ١)`);
      setWpTitleEn(`Personalized Weekly Program — ${sub.clientName} (Week 1)`);
      setWpWeekNumber(1);
      setWpNotesAr(
        `برنامج مخصص للبطل ${sub.clientName} لتحقيق هدف: ${sub.goal || "بناء القوة والمهارات"} — مع صلاحية كاملة لمكتبة التمارين لتعلم الأداء الصحيح.`
      );
      setWpNotesEn(
        `Custom weekly program for ${sub.clientName} targeting: ${sub.goal || "Strength & Skill Mastery"} — with full Training Library form access.`
      );
    }
  };

  const handleSelectWeeklyPlanForEdit = (wp: WeeklyPlan) => {
    setEditingWpId(wp.id);
    setSelectedSubId(wp.subscriptionId || "");
    setWpTitleAr(wp.titleAr);
    setWpTitleEn(wp.titleEn);
    setWpWeekNumber(wp.weekNumber);
    setWpTargetLevel(wp.targetLevel || "BEGINNER");
    setWpNotesAr(wp.notesAr || "");
    setWpNotesEn(wp.notesEn || "");
    setWpLibraryAccess(wp.libraryAccessGranted ?? true);
    setWpDays(wp.days);
  };

  const handleDeleteWeeklyPlan = async (id: string) => {
    await weeklyPlanService.remove(id);
    setWeeklyPlans((prev) => prev.filter((w) => w.id !== id));
    if (editingWpId === id) {
      setEditingWpId(null);
    }
    showSavedToast(lang === "ar" ? "تم حذف الجدول الأسبوعي" : "Weekly plan deleted");
  };

  const handleCreateWeeklyPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      id: editingWpId || undefined,
      titleAr:
        wpTitleAr ||
        (selectedAthleteSub
          ? `البرنامج الأسبوعي — ${selectedAthleteSub.clientName}`
          : "جدول تدريبي أسبوعي جديد"),
      titleEn:
        wpTitleEn ||
        (selectedAthleteSub
          ? `Weekly Program — ${selectedAthleteSub.clientName}`
          : "New Structured Weekly Plan"),
      weekNumber: wpWeekNumber,
      targetLevel: wpTargetLevel,
      userId: selectedAthleteSub?.userId,
      subscriptionId: selectedAthleteSub?.id,
      clientName: selectedAthleteSub?.clientName,
      subscriptionStartDate: selectedAthleteSub?.startDate,
      subscriptionEndDate: selectedAthleteSub?.endDate,
      libraryAccessGranted: wpLibraryAccess,
      notesAr: wpNotesAr,
      notesEn: wpNotesEn,
      days: wpDays.map((d, idx) => ({
        ...d,
        dayNumber: idx + 1,
      })),
    };
    const data = await weeklyPlanService.save(payload);
    if (editingWpId) {
      setWeeklyPlans((prev) =>
        prev.map((w) => (w.id === editingWpId ? data.weeklyPlan : w))
      );
    } else {
      setWeeklyPlans((prev) => [data.weeklyPlan, ...prev]);
    }
    setEditingWpId(data.weeklyPlan.id);
    showSavedToast(
      lang === "ar"
        ? "تم حفظ ونشر البرنامج التدريبي الأسبوعي للمتدرب بنجاح!"
        : "Athlete Weekly Workout Program saved & published!"
    );
  };

  const handleSelectExerciseForEdit = (ex: Exercise) => {
    setEditingExId(ex.id);
    setNewExTitleAr(ex.titleAr);
    setNewExTitleEn(ex.titleEn);
    setNewExDescAr(ex.descriptionAr);
    setNewExDescEn(ex.descriptionEn);
    setNewExLevel(ex.level);
    setNewExMuscle(ex.muscleGroup);
    setNewExSkill(ex.skill);
    setNewExVideo(ex.videoUrl);
    setNewExDownloadUrl(ex.downloadUrl || "");
    setNewExThumb(ex.thumbnailUrl);
    if (ex.videoSeries && ex.videoSeries.length > 0) {
      setNewExSeries(ex.videoSeries);
    } else {
      setNewExSeries([
        {
          id: `${ex.id}-step-1`,
          stepNumber: 1,
          titleAr: ex.titleAr,
          titleEn: ex.titleEn,
          level: ex.level,
          videoUrl: ex.videoUrl,
          downloadUrl: ex.downloadUrl || "",
          duration: "04:00",
          notesAr: "",
          notesEn: "",
        },
      ]);
    }
  };

  const handleLoadMuscleUp5VideoPreset = () => {
    setNewExTitleAr("دليل إتقان الماصل أب: من المبتدئ إلى المتقدم (سلسلة الفيديوهات الحصرية)");
    setNewExTitleEn("How to Muscle-Up: Beginner to Advanced Guide (Official Video Series)");
    setNewExDescAr(
      "دليل عملي وتطبيقي شامل مرتب خطوة بخطوة بالفيديو مع الكابتن المصري. يبدأ من تأسيس السحب العالي والـ C-Swing، مروراً بتكنيك الانتقال السريع فوق البار بمساعدة أستك المقاومة، وصولاً إلى الماصل أب الكامل الحر والتثبيت التام."
    );
    setNewExDescEn(
      "Step-by-step video guide coached by EL Masry covering the complete progression from explosive high pulls to band-assisted wrist turnover and full strict Bar Muscle-Up execution with dip lockout."
    );
    setNewExLevel("INTERMEDIATE");
    setNewExMuscle("FULL_BODY");
    setNewExSkill("MUSCLE_UP");
    setNewExThumb("/images/coach/image12.jpeg");
    setNewExSeries([
      {
        id: `mu-1-${Date.now()}`,
        stepNumber: 1,
        titleAr: "الخطوة ١: السحب الانفجاري وحركة القوس C-Shape Swing (تأسيس المبتدئ)",
        titleEn: "Step 1: Explosive Pull & C-Shape Swing Mechanics (Beginner Base)",
        level: "BEGINNER",
        videoUrl: "/videos/muscle-up/step-1.mp4",
        downloadUrl: "/videos/muscle-up/step-1.mp4",
        duration: "00:45",
        notesAr: "التركيز على مسار سحب انفجاري يبدأ من مسافة مائلة أمام البار لتحويل قوة التأرجح إلى صعود رأسي قوي.",
        notesEn: "Focus on explosive pulling speed initiated slightly in front of the bar to convert horizontal tension into vertical velocity.",
      },
      {
        id: `mu-2-${Date.now()}`,
        stepNumber: 2,
        titleAr: "الخطوة ٢: السحب العالي لخط الصدر والبطن والتوقيت الزمني (مرحلة التطور)",
        titleEn: "Step 2: High Chest-to-Bar Pull & Kinetic Timing (Progression)",
        level: "INTERMEDIATE",
        videoUrl: "/videos/muscle-up/step-2.mp4",
        downloadUrl: "/videos/muscle-up/step-2.mp4",
        duration: "00:50",
        notesAr: "سحب البار مباشرة لأسفل مستوى الصدر والبطن العلوية مع ثبات الجذع واستقامة الساقين.",
        notesEn: "Drive the bar down below chest level with active core compression and straight legs.",
      },
      {
        id: `mu-3-${Date.now()}`,
        stepNumber: 3,
        titleAr: "الخطوة ٣: تقنية الانتقال السريع فوق البار بأستك المقاومة (Band-Assisted Transition)",
        titleEn: "Step 3: Band-Assisted Turnover & Shoulder Drive Over the Bar (Transition)",
        level: "INTERMEDIATE",
        videoUrl: "/videos/muscle-up/step-3.mp4",
        downloadUrl: "/videos/muscle-up/step-3.mp4",
        duration: "00:40",
        notesAr: "استخدام أستك المقاومة لتعلم الدوران السريع للمعصم ودفع الصدر والكتفين للأمام فوق البار بأمان تام.",
        notesEn: "Use the resistance band to master the rapid wrist snap and driving shoulders over the bar safely without elbow flare.",
      },
      {
        id: `mu-4-${Date.now()}`,
        stepNumber: 4,
        titleAr: "الخطوة ٤: الماصل أب الكامل النظيف والدفع التام لنهاية المدى (Advanced Lockout)",
        titleEn: "Step 4: Clean Bar Muscle-Up & Straight-Bar Dip Lockout (Advanced)",
        level: "ADVANCED",
        videoUrl: "/videos/muscle-up/step-4.mp4",
        downloadUrl: "/videos/muscle-up/step-4.mp4",
        duration: "00:35",
        notesAr: "إتقان الصعود الانفجاري بدون مرجحة زائدة والدفع المباشر للأعلى حتى فرد المرفقين تماماً (Full Lockout).",
        notesEn: "Achieve the full unassisted bar muscle-up with clean turnover directly into full straight-bar dip lockout.",
      },
    ]);
  };

  // Upload & optimize exercise cover photo from device
  const handleExThumbFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (!dataUrl) return;

      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1280;
        const maxHeight = 1280;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setNewExThumb(canvas.toDataURL("image/jpeg", 0.88));
        } else {
          setNewExThumb(dataUrl);
        }
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAddExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedSeries = newExSeries.map((item, idx) => ({
      ...item,
      id: item.id || `step-${Date.now()}-${idx}`,
      stepNumber: idx + 1,
    }));
    const primaryVideoUrl = normalizedSeries[0]?.videoUrl || newExVideo;
    const primaryDownloadUrl = normalizedSeries[0]?.downloadUrl || newExDownloadUrl;

    const exPayload: Exercise = {
      id: editingExId || `ex-${Date.now()}`,
      slug: newExTitleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-") || `ex-${Date.now()}`,
      titleAr: newExTitleAr,
      titleEn: newExTitleEn,
      descriptionAr: newExDescAr,
      descriptionEn: newExDescEn,
      level: newExLevel,
      muscleGroup: newExMuscle,
      skill: newExSkill,
      videoUrl: primaryVideoUrl,
      downloadUrl: primaryDownloadUrl,
      videoSeries: normalizedSeries,
      thumbnailUrl: newExThumb,
      photos: [newExThumb],
      cuesAr: ["حافظ على الأداء الصحيح والتحكم الكامل"],
      cuesEn: ["Maintain strict form and full range of motion"],
      featured: true,
    };

    const updated = editingExId
      ? editExercises.map((item) => (item.id === editingExId ? exPayload : item))
      : [exPayload, ...editExercises];

    setEditExercises(updated);
    await handleSaveSiteData(
      { exercises: updated },
      editingExId
        ? lang === "ar"
          ? "تم تحديث التمرين وسلسلة الفيديوهات بنجاح!"
          : "Exercise & Video Series updated!"
        : lang === "ar"
        ? "تمت إضافة التمرين وسلسلة الفيديوهات للمكتبة!"
        : "Exercise & Video Series added to library!"
    );
    setEditingExId(null);
    setNewExTitleAr("");
    setNewExTitleEn("");
    setNewExDescAr("");
    setNewExDescEn("");
  };

  // --- TRANSFORMATION HANDLERS ---
  const handleSaveTransformation = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Transformation = {
      id: editingTransId || `tr-${Date.now()}`,
      clientNameAr: transClientNameAr,
      clientNameEn: transClientNameEn,
      durationAr: transDurationAr,
      durationEn: transDurationEn,
      quoteAr: transQuoteAr,
      quoteEn: transQuoteEn,
      beforePhoto: transBeforePhoto || "/images/coach/image1.jpeg",
      afterPhoto: transAfterPhoto || "/images/coach/image2.jpeg",
      videoUrl: transVideoUrl || undefined,
      levelAchieved: transLevel || "INTERMEDIATE",
      featured: transFeatured,
    };

    const updated = editingTransId
      ? editTransformations.map((t) => (t.id === editingTransId ? payload : t))
      : [payload, ...editTransformations];

    setEditTransformations(updated);
    await handleSaveSiteData(
      { siteConfig: editSiteConfig, transformations: updated },
      editingTransId
        ? lang === "ar"
          ? "تم تحديث نتيجة وتحول البطل بنجاح!"
          : "Athlete transformation updated!"
        : lang === "ar"
        ? "تمت إضافة نتيجة وتحول البطل للموقع!"
        : "Athlete transformation published!"
    );
    setEditingTransId(null);
    setTransClientNameAr("");
    setTransClientNameEn("");
    setTransQuoteAr("");
    setTransQuoteEn("");
    setTransVideoUrl("");
  };

  const handleDeleteTransformation = async (id: string) => {
    const updated = editTransformations.filter((t) => t.id !== id);
    setEditTransformations(updated);
    if (editingTransId === id) setEditingTransId(null);
    await handleSaveSiteData(
      { siteConfig: editSiteConfig, transformations: updated },
      lang === "ar" ? "تم حذف نتيجة التحول" : "Transformation deleted"
    );
  };

  const handleSelectTransForEdit = (tr: Transformation) => {
    setEditingTransId(tr.id);
    setTransClientNameAr(tr.clientNameAr);
    setTransClientNameEn(tr.clientNameEn);
    setTransDurationAr(tr.durationAr);
    setTransDurationEn(tr.durationEn);
    setTransQuoteAr(tr.quoteAr);
    setTransQuoteEn(tr.quoteEn);
    setTransLevel(tr.levelAchieved);
    setTransBeforePhoto(tr.beforePhoto);
    setTransAfterPhoto(tr.afterPhoto);
    setTransVideoUrl(tr.videoUrl || "");
    setTransFeatured(tr.featured);
  };

  const handleTransPhotoUpload = (
    field: "before" | "after",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        if (field === "before") setTransBeforePhoto(dataUrl);
        else setTransAfterPhoto(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  // --- REVIEWS / TESTIMONIALS HANDLERS ---
  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const revPayload = {
      id: editingReviewId || `test-${Date.now()}`,
      nameAr: reviewNameAr,
      nameEn: reviewNameEn,
      levelAr: reviewLevelAr,
      levelEn: reviewLevelEn,
      textAr: reviewTextAr,
      textEn: reviewTextEn,
      rating: reviewRating,
    };

    const currentList = editSiteConfig.testimonials || [];
    const updated = editingReviewId
      ? currentList.map((r) => (r.id === editingReviewId ? revPayload : r))
      : [revPayload, ...currentList];

    const updatedConfig = { ...editSiteConfig, testimonials: updated };
    setEditSiteConfig(updatedConfig);
    await handleSaveSiteData(
      { siteConfig: updatedConfig, transformations: editTransformations },
      editingReviewId
        ? lang === "ar"
          ? "تم تحديث التقييم بنجاح!"
          : "Testimonial updated!"
        : lang === "ar"
        ? "تمت إضافة التقييم للموقع!"
        : "Testimonial added!"
    );
    setEditingReviewId(null);
    setReviewNameAr("");
    setReviewNameEn("");
    setReviewTextAr("");
    setReviewTextEn("");
  };

  const handleDeleteReview = async (id: string) => {
    const updated = (editSiteConfig.testimonials || []).filter((r) => r.id !== id);
    const updatedConfig = { ...editSiteConfig, testimonials: updated };
    setEditSiteConfig(updatedConfig);
    if (editingReviewId === id) setEditingReviewId(null);
    await handleSaveSiteData(
      { siteConfig: updatedConfig, transformations: editTransformations },
      lang === "ar" ? "تم حذف التقييم" : "Testimonial removed"
    );
  };

  const handleSelectReviewForEdit = (rev: (typeof editSiteConfig.testimonials)[0]) => {
    setEditingReviewId(rev.id);
    setReviewNameAr(rev.nameAr);
    setReviewNameEn(rev.nameEn);
    setReviewLevelAr(rev.levelAr);
    setReviewLevelEn(rev.levelEn);
    setReviewTextAr(rev.textAr);
    setReviewTextEn(rev.textEn);
    setReviewRating(rev.rating || 5);
  };

  // --- TROPHIES & CHAMPIONSHIPS HANDLERS ---
  const handleSaveTrophy = async (e: React.FormEvent) => {
    e.preventDefault();
    const trophyPayload = {
      id: editingTrophyId || `ach-${Date.now()}`,
      medal: trophyMedal,
      rankAr: trophyRankAr,
      rankEn: trophyRankEn,
      titleAr: trophyTitleAr,
      titleEn: trophyTitleEn,
      year: trophyYear,
      categoryAr: trophyCategoryAr,
      categoryEn: trophyCategoryEn,
    };

    const currentList = editSiteConfig.achievements || [];
    const updated = editingTrophyId
      ? currentList.map((a) => (a.id === editingTrophyId ? trophyPayload : a))
      : [trophyPayload, ...currentList];

    const updatedConfig = { ...editSiteConfig, achievements: updated };
    setEditSiteConfig(updatedConfig);
    await handleSaveSiteData(
      { siteConfig: updatedConfig, transformations: editTransformations },
      editingTrophyId
        ? lang === "ar"
          ? "تم تحديث الكأس / البطولة بنجاح!"
          : "Trophy updated!"
        : lang === "ar"
        ? "تمت إضافة الكأس والبطولة للموقع!"
        : "Championship Trophy published!"
    );
    setEditingTrophyId(null);
    setTrophyTitleAr("");
    setTrophyTitleEn("");
  };

  const handleDeleteTrophy = async (id: string) => {
    const updated = (editSiteConfig.achievements || []).filter((a) => a.id !== id);
    const updatedConfig = { ...editSiteConfig, achievements: updated };
    setEditSiteConfig(updatedConfig);
    if (editingTrophyId === id) setEditingTrophyId(null);
    await handleSaveSiteData(
      { siteConfig: updatedConfig, transformations: editTransformations },
      lang === "ar" ? "تم حذف البطولة" : "Trophy removed"
    );
  };

  const handleSelectTrophyForEdit = (ach: (typeof editSiteConfig.achievements)[0]) => {
    setEditingTrophyId(ach.id);
    setTrophyMedal(ach.medal);
    setTrophyRankAr(ach.rankAr);
    setTrophyRankEn(ach.rankEn);
    setTrophyTitleAr(ach.titleAr);
    setTrophyTitleEn(ach.titleEn);
    setTrophyYear(ach.year);
    setTrophyCategoryAr(ach.categoryAr);
    setTrophyCategoryEn(ach.categoryEn);
  };

  const filteredSubs = subscriptions.filter((s) => {
    const q = subSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      s.clientName.toLowerCase().includes(q) ||
      s.clientPhone.toLowerCase().includes(q) ||
      s.clientEmail.toLowerCase().includes(q) ||
      (s.goal || "").toLowerCase().includes(q);
    const matchStatus = subStatusFilter === "ALL" || s.status === subStatusFilter;
    const matchLevel = subLevelFilter === "ALL" || s.assessedLevel === subLevelFilter;
    return matchQ && matchStatus && matchLevel;
  });

  const usdRate = editCurrencies.find((c) => c.code === "USD")?.rateFromEgp || 0.0204;
  const totalRevenueEgp = subscriptions
    .filter((s) => s.status === "ACTIVE" || s.status === "PAID")
    .reduce((acc, s) => acc + s.basePriceEgp, 0);
  const displayedRevenue =
    revenueCurrency === "EGP"
      ? `${totalRevenueEgp.toLocaleString()} EGP`
      : `$${Math.round(totalRevenueEgp * usdRate).toLocaleString()} USD`;

  return (
    <div className="min-h-screen bg-[#F0F4F8] text-slate-800 font-sans">
      <header className="sticky top-0 z-30 border-b border-sky-200/80 bg-white/95 backdrop-blur-md shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-3.5 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-black flex items-center gap-1.5 border border-sky-200 transition-all shadow-xs"
            >
              <ArrowLeft className="w-4 h-4 text-sky-500" />
              <span>{lang === "ar" ? "عرض الموقع" : "Live Site"}</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-500 text-white flex items-center justify-center shadow-sm shadow-sky-500/20">
                <Shield className="w-4 h-4 text-white" />
              </div>
              <span className="font-black text-sm sm:text-base tracking-wide text-slate-900">
                {lang === "ar" ? "لوحة تحكم الكابتن المصري" : "EL MASRY ADMIN DASHBOARD"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {saveBanner && (
              <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-black flex items-center gap-1.5 shadow-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{saveBanner}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-black flex items-center gap-1.5 shadow-xs transition-all"
            >
              <Globe className="w-3.5 h-3.5 text-sky-600" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>

            {adminUser && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black flex items-center gap-1.5 border border-slate-200 transition-all"
              >
                <LogOut className="w-3.5 h-3.5 text-sky-600" />
                <span>{lang === "ar" ? "خروج" : "Logout"}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-20 text-slate-500 font-bold">Loading Admin Panel...</div>
        ) : !adminUser ? (
          <div className="max-w-md mx-auto rounded-3xl border border-slate-200 bg-white p-8 shadow-xl space-y-6 my-8 text-slate-800">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 border border-sky-200 flex items-center justify-center mx-auto text-sky-600">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-slate-900">
                {lang === "ar" ? "تسجيل دخول الإدارة" : "ADMIN DASHBOARD LOGIN"}
              </h1>
            </div>

            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">
                  {lang === "ar" ? "البريد الإلكتروني للإدارة" : "Admin Email"}
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 focus:ring-2 focus:ring-sky-100 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">
                  {lang === "ar" ? "كلمة المرور" : "Password"}
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 focus:ring-2 focus:ring-sky-100 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm shadow-md shadow-sky-500/25 transition-all"
              >
                {lang === "ar" ? "دخول لوحة التحكم" : "Sign In to Admin Panel"}
              </button>
            </form>

            <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-sky-800">
                {lang === "ar" ? "بيانات الدخول الافتراضية:" : "Default Seeded Admin Account:"}
              </div>
              <div>
                Email: <code className="text-slate-900 font-bold">admin@elmasry.com</code>
              </div>
              <div>
                Password: <code className="text-slate-900 font-bold">ElMasry@2026</code>
              </div>
            </div>
          </div>
        ) : adminUser.forcePasswordChange ? (
          <div className="max-w-md mx-auto rounded-3xl border border-amber-300 bg-white p-8 shadow-xl space-y-6 my-8 text-slate-800">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center mx-auto text-amber-600">
                <KeyRound className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-slate-900">
                {lang === "ar"
                  ? "تغيير كلمة المرور الافتراضية (تسجيل الدخول الأول)"
                  : "Security Requirement: Change Default Password"}
              </h2>
            </div>

            {pwdError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-bold">
                {pwdError}
              </div>
            )}

            <form onSubmit={handleForcePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">
                  {lang === "ar" ? "كلمة المرور الجديدة" : "New Password"}
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 focus:ring-2 focus:ring-sky-100 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 font-bold mb-1">
                  {lang === "ar" ? "تأكيد كلمة المرور الجديدة" : "Confirm New Password"}
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 focus:ring-2 focus:ring-sky-100 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all"
                />
              </div>
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-sm shadow-md shadow-sky-500/25 transition-all"
              >
                {lang === "ar" ? "حفظ كلمة المرور والمتابعة" : "Save New Password & Continue"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 p-2 sm:p-2.5 rounded-2xl bg-white border border-slate-200 shadow-sm">
              {[
                { id: "OVERVIEW", labelAr: "نظرة عامة والإحصائيات", labelEn: "Overview & Analytics", icon: TrendingUp },
                { id: "SUBSCRIPTIONS", labelAr: "الاشتراكات والمتدربين", labelEn: "Subscriptions & Clients", icon: Users },
                { id: "PLANS", labelAr: "الجداول التدريبية الأسبوعية", labelEn: "Weekly Workout Plans", icon: Calendar },
                { id: "EXERCISES", labelAr: "مكتبة التمارين والفيديوهات", labelEn: "Exercise Library", icon: Dumbbell },
                { id: "CURRENCIES", labelAr: "إدارة العملات والأسعار", labelEn: "Currencies & Pricing", icon: Coins },
                { id: "CMS", labelAr: "تعديل محتوى الموقع (CMS)", labelEn: "Website CMS & Media", icon: FileText },
                { id: "QUIZ", labelAr: "أسئلة ونقاط اختبار المستوى", labelEn: "Quiz & Scoring", icon: HelpCircle },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`shrink-0 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all ${
                      active
                        ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                        : "text-slate-600 hover:text-slate-900 hover:bg-sky-50/70"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{lang === "ar" ? tab.labelAr : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === "OVERVIEW" && (
              <OverviewStats
                subscriptions={subscriptions}
                exercisesCount={editExercises.length}
                weeklyPlansCount={weeklyPlans.length}
                revenueCurrency={revenueCurrency}
                setRevenueCurrency={setRevenueCurrency}
                displayedRevenue={displayedRevenue}
                lang={lang}
                onNavigateTab={(tab) => setActiveTab(tab as typeof activeTab)}
                onSyncRates={handleSyncExchangeRates}
              />
            )}

            {activeTab === "SUBSCRIPTIONS" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="relative min-w-[240px]">
                      <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={subSearch}
                        onChange={(e) => setSubSearch(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "ابحث بالاسم أو الهاتف أو الهدف..."
                            : "Search name, phone, email..."
                        }
                        className="w-full rounded-xl bg-white border border-slate-200 ps-10 pe-3 py-2 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:border-sky-400 shadow-xs outline-none"
                      />
                    </div>

                    <select
                      value={subStatusFilter}
                      onChange={(e) => setSubStatusFilter(e.target.value)}
                      className="rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 shadow-xs outline-none font-bold"
                    >
                      <option value="ALL">{lang === "ar" ? "كل الحالات" : "All Statuses"}</option>
                      <option value="PENDING">PENDING</option>
                      <option value="PAID">PAID</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>

                    <select
                      value={subLevelFilter}
                      onChange={(e) => setSubLevelFilter(e.target.value)}
                      className="rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 shadow-xs outline-none font-bold"
                    >
                      <option value="ALL">{lang === "ar" ? "كل المستويات" : "All Levels"}</option>
                      <option value="BEGINNER">BEGINNER</option>
                      <option value="INTERMEDIATE">INTERMEDIATE</option>
                      <option value="ADVANCED">ADVANCED</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>{lang === "ar" ? "تصدير إلى CSV / Excel" : "Export CSV / Excel"}</span>
                  </button>
                </div>

                <div className="rounded-3xl border border-slate-200/90 bg-white overflow-x-auto shadow-sm">
                  <table className="w-full text-start text-xs sm:text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px] font-black">
                      <tr>
                        <th className="p-4 text-start">{lang === "ar" ? "المتدرب" : "Client"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "الباقة" : "Plan"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "المستوى" : "Level"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "المبلغ والعملة" : "Billing"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "الحالة" : "Status"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "تاريخ الانتهاء" : "End Date"}</th>
                        <th className="p-4 text-start">{lang === "ar" ? "إجراءات" : "Actions"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubs.map((sub) => (
                        <tr key={sub.id} className="hover:bg-sky-50/40 transition-colors">
                          <td className="p-4">
                            <div className="font-bold text-slate-900">{sub.clientName}</div>
                            <div className="text-xs text-slate-500">{sub.clientPhone}</div>
                            {sub.goal && (
                              <div className="text-[11px] text-sky-700 font-bold mt-0.5">{sub.goal}</div>
                            )}
                          </td>
                          <td className="p-4 font-bold text-slate-800">
                            {lang === "ar" ? sub.planLabelAr : sub.planLabelEn}
                          </td>
                          <td className="p-4">
                            <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold">
                              {sub.assessedLevel} ({sub.quizScore})
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="font-bold text-slate-900">
                              {sub.displayedAmount} {sub.currencyCode}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Base: {sub.basePriceEgp} EGP ({sub.paymentMethod})
                            </div>
                          </td>
                          <td className="p-4">
                            <select
                              value={sub.status}
                              onChange={(e) =>
                                handleUpdateSubscription(sub.id, { status: e.target.value })
                              }
                              className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-800 outline-none"
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="PAID">PAID</option>
                              <option value="ACTIVE">ACTIVE</option>
                              <option value="EXPIRED">EXPIRED</option>
                            </select>
                          </td>
                          <td className="p-4 text-xs font-medium text-slate-600">
                            {new Date(sub.endDate).toLocaleDateString()}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-1.5">
                              <a
                                href={`https://wa.me/${(sub.clientPhone || "201099999999").replace(/\D/g, "")}?text=${encodeURIComponent(
                                  lang === "ar"
                                    ? `مرحباً ${sub.clientName} 💪، معك الكابتن المصري بخصوص جدولك التدريبي ومتابعتك الأسبوعية:`
                                    : `Hello ${sub.clientName} 💪, Coach EL Masry here regarding your training program and weekly check-in:`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors"
                                title={lang === "ar" ? "مراسلة المتدرب على واتساب" : "Message Athlete on WhatsApp"}
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  handleSelectAthleteForPlan(sub);
                                  setActiveTab("PLANS");
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs font-black flex items-center gap-1 shadow-xs transition-all"
                              >
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{lang === "ar" ? "جدول المتدرب" : "Weekly Plan"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateSubscription(sub.id, { extendDays: 30 })
                                }
                                className="px-2 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold transition-all"
                              >
                                +30d
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubscription(sub.id)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "PLANS" && (
              <div className="space-y-8">
                {/* =====================================================================
                    STEP 1: CHOOSE SUBSCRIBED ATHLETE & VIEW SUBSCRIPTION START/END DATES
                   ===================================================================== */}
                <div className="p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-[0.22em] text-sky-600 block">
                        {lang === "ar"
                          ? "الخطوة ١ • اختر المتدرب المشترك لعرض اشتراكه وتصميم جدوله الأسبوعي"
                          : "STEP 1 • SELECT SUBSCRIBED ATHLETE TO INSPECT DATES & BUILD WEEKLY PROGRAM"}
                      </span>
                      <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
                        {lang === "ar"
                          ? "قائمة المتدربين المشتركين (اضغط على المتدرب لعرض بداية ونهاية اشتراكه)"
                          : "Subscribed Athletes Roster (Click an Athlete to View Subscription & Build Plan)"}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectAthleteForPlan(null)}
                      className={`px-4 py-2 rounded-xl text-xs font-black border transition-all ${
                        !selectedAthleteSub
                          ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/20"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-300 hover:bg-sky-50/50"
                      }`}
                    >
                      {lang === "ar"
                        ? "جدول عام للمستوى (بدون متدرب محدد)"
                        : "General Level Group Template"}
                    </button>
                  </div>

                  {/* Clickable Subscribed Athlete Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {subscriptions.map((sub) => {
                      const isSelected = selectedSubId === sub.id;
                      const startMs = new Date(sub.startDate).getTime();
                      const endMs = new Date(sub.endDate).getTime();
                      const nowMs = Date.now();
                      const daysLeft = Math.max(
                        0,
                        Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24))
                      );
                      const hasPersonalPlan = weeklyPlans.some(
                        (wp) =>
                          wp.subscriptionId === sub.id ||
                          (sub.userId && wp.userId === sub.userId)
                      );

                      return (
                        <div
                          key={sub.id}
                          onClick={() => handleSelectAthleteForPlan(sub)}
                          className={`cursor-pointer p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                            isSelected
                              ? "bg-sky-50/90 text-slate-900 border-2 border-sky-500 shadow-md shadow-sky-500/10 scale-[1.01]"
                              : "bg-[#F8FAFC] text-slate-800 border-slate-200 hover:border-sky-300 hover:bg-white"
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-black text-base text-slate-900 flex items-center gap-1.5">
                                  <span>{sub.clientName}</span>
                                  {isSelected && (
                                    <CheckCircle2 className="w-4 h-4 text-sky-500 shrink-0" />
                                  )}
                                </div>
                                <div className="text-[11px] font-bold text-slate-500">
                                  {sub.clientPhone} • {sub.clientEmail}
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                  sub.status === "ACTIVE" || sub.status === "PAID"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-amber-50 text-amber-700 border border-amber-200"
                                }`}
                              >
                                {sub.status}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                              <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200">
                                {sub.assessedLevel}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700">
                                {lang === "ar" ? sub.planLabelAr : sub.planLabelEn}
                              </span>
                              {hasPersonalPlan && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  {lang === "ar" ? "لديه جدول مخصص ✓" : "Has Custom Plan ✓"}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-slate-200 text-[11px] font-bold space-y-1 text-slate-500">
                            <div className="flex items-center justify-between">
                              <span>
                                {lang === "ar" ? "تاريخ البداية:" : "Start Date:"}{" "}
                                <strong className="text-slate-800">{new Date(startMs).toLocaleDateString()}</strong>
                              </span>
                              <span className="text-sky-600 font-black">
                                {lang === "ar" ? `متبقي ${daysLeft} يوم` : `${daysLeft}d left`}
                              </span>
                            </div>
                            <div>
                              {lang === "ar" ? "تاريخ الانتهاء:" : "Ending Date:"}{" "}
                              <strong className="text-slate-800">{new Date(endMs).toLocaleDateString()}</strong>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Selected Athlete Detailed Subscription & Library Access Inspector */}
                  {selectedAthleteSub && (
                    <div className="p-5 rounded-2xl bg-sky-50/70 text-slate-800 border border-sky-200 shadow-sm space-y-4">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                        <div className="lg:col-span-5 space-y-1">
                          <span className="px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-black uppercase">
                            {lang === "ar" ? "بيانات المتدرب المحدد حالياً" : "SELECTED ATHLETE PROFILE"}
                          </span>
                          <h4 className="text-xl font-black text-slate-900">
                            {selectedAthleteSub.clientName} ({selectedAthleteSub.assessedLevel})
                          </h4>
                          <p className="text-xs font-bold text-slate-600">
                            {lang === "ar" ? "الهدف التدريبي:" : "Training Goal:"}{" "}
                            <span className="text-sky-600 font-black">
                              {selectedAthleteSub.goal ||
                                (lang === "ar" ? "إتقان القوة والمهارات" : "Master Calisthenics Skills")}
                            </span>
                          </p>
                        </div>

                        <div className="lg:col-span-4 grid grid-cols-2 gap-2.5 bg-white p-3 rounded-xl border border-sky-100 shadow-xs">
                          <div>
                            <div className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-sky-500" />
                              <span>{lang === "ar" ? "تاريخ بداية الاشتراك" : "SUBSCRIPTION START"}</span>
                            </div>
                            <div className="text-sm font-black text-slate-900 mt-0.5">
                              {new Date(selectedAthleteSub.startDate).toLocaleDateString()}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-sky-500" />
                              <span>{lang === "ar" ? "تاريخ انتهاء الاشتراك" : "SUBSCRIPTION END"}</span>
                            </div>
                            <div className="text-sm font-black text-sky-600 mt-0.5">
                              {new Date(selectedAthleteSub.endDate).toLocaleDateString()}
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-3 flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => setWpLibraryAccess((prev) => !prev)}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all border ${
                              wpLibraryAccess
                                ? "bg-sky-500 text-white border-sky-500 shadow-sm shadow-sky-500/20"
                                : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span>
                              {wpLibraryAccess
                                ? lang === "ar"
                                  ? "مكتبة التمارين والتكنيك: مفعّلة ✓"
                                  : "Training Library Access: ON ✓"
                                : lang === "ar"
                                ? "تفعيل مكتبة التمارين للمتدرب"
                                : "Grant Training Library Access"}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab("EXERCISES")}
                            className="w-full px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 hover:border-sky-300 text-[11px] font-black flex items-center justify-center gap-1.5 transition-all shadow-xs"
                          >
                            <Play className="w-3 h-3 text-sky-500" />
                            <span>
                              {lang === "ar"
                                ? "استعراض مكتبة التمارين والفيديوهات"
                                : "Open Exercise Library Videos"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* =====================================================================
                    STEP 2: WEEKLY WORKOUT PROGRAM BUILDER (DAYS, SETS, REST DAYS & LIBRARY)
                   ===================================================================== */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <form
                    onSubmit={handleCreateWeeklyPlan}
                    className="lg:col-span-7 p-6 rounded-3xl border border-sky-200/80 bg-white space-y-5 self-start shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-[11px] font-black uppercase tracking-wider text-sky-600 block">
                          {selectedAthleteSub
                            ? lang === "ar"
                              ? `تصميم جدول أسبوعي مخصص للمتدرب: ${selectedAthleteSub.clientName}`
                              : `CUSTOM WEEKLY PROGRAM FOR: ${selectedAthleteSub.clientName.toUpperCase()}`
                            : lang === "ar"
                            ? "تصميم جدول تدريبي أسبوعي عام"
                            : "GENERAL LEVEL WEEKLY WORKOUT BUILDER"}
                        </span>
                        <h3 className="text-xl font-black text-slate-900">
                          {editingWpId
                            ? lang === "ar"
                              ? "تعديل البرنامج التدريبي الأسبوعي"
                              : "Edit Weekly Workout Program"
                            : lang === "ar"
                            ? "إنشاء برنامج تدريبي أسبوعي جديد"
                            : "Create New Weekly Workout Program"}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setWpDays([
                            {
                              dayNumber: 1,
                              titleAr: "اليوم ١: قوة السحب والماصل أب (Pull & Muscle-Up)",
                              titleEn: "Day 1: Pulling Strength & Muscle-Up Progression",
                              isRestDay: false,
                              exercises: [
                                {
                                  exerciseId: "ex-2",
                                  titleAr: "الماصل أب على البار (Bar Muscle-Up)",
                                  titleEn: "Explosive Bar Muscle-Up",
                                  sets: 5,
                                  reps: "3-5 عدات",
                                  restSeconds: 120,
                                  notesAr: "شاهد سلسلة الـ ٥ فيديوهات في المكتبة لإتقان التكنيك",
                                  notesEn: "Follow the 5-video series in the Training Library for strict form",
                                  videoUrl: "https://www.youtube.com/embed/pS1A6ys82bA",
                                  cuesAr: [
                                    "استخدم قبضة شبه كاذبة (Semi-False Grip)",
                                    "اسحب بقوة لأسفل الصدر واقلب المعصم بسرعة",
                                  ],
                                  cuesEn: [
                                    "Use a semi-false grip for smooth transition",
                                    "Pull explosively to lower chest and snap wrists over",
                                  ],
                                },
                                {
                                  exerciseId: "ex-1",
                                  titleAr: "العقلة القياسية (Strict Pull-ups)",
                                  titleEn: "Strict Scapular Pull-ups",
                                  sets: 4,
                                  reps: "8-12",
                                  restSeconds: 90,
                                  notesAr: "نزول بطيء في ثانيتين",
                                  notesEn: "2-second controlled eccentric",
                                  videoUrl: "https://www.youtube.com/embed/eGo4IYlbE5g",
                                },
                              ],
                            },
                            {
                              dayNumber: 2,
                              titleAr: "اليوم ٢: راحة واستشفاء عضلي ومرونة المفاصل",
                              titleEn: "Day 2: Rest & Active Mobility Recovery",
                              isRestDay: true,
                              restNotesAr:
                                "يوم راحة من التمارين الشاقة — ١٥ دقيقة إطالات للكتف والمعصم مع شرب ٣ لتر ماء.",
                              restNotesEn:
                                "Active recovery day — 15m wrist & shoulder mobility drills + hydration.",
                              exercises: [],
                            },
                            {
                              dayNumber: 3,
                              titleAr: "اليوم ٣: توازن الهاند ستاند وقوة الدفع (Push & Handstand)",
                              titleEn: "Day 3: Handstand Balance & Pushing Power",
                              isRestDay: false,
                              exercises: [
                                {
                                  exerciseId: "ex-5",
                                  titleAr: "الوقوف على اليدين الحر (Freestanding Handstand)",
                                  titleEn: "Freestanding Handstand Balance",
                                  sets: 5,
                                  reps: "30 ثانية ثبات",
                                  restSeconds: 90,
                                  notesAr: "افرد الكوع تماماً ووزع الضغط على الأصابع",
                                  notesEn: "Lock elbows 100% and balance through fingertips",
                                  videoUrl: "https://www.youtube.com/embed/tW5p6P9B8eE",
                                },
                                {
                                  exerciseId: "ex-6",
                                  titleAr: "المتوازي العميق (Deep Parallel Bar Dips)",
                                  titleEn: "Deep Parallel Bar Dips",
                                  sets: 4,
                                  reps: "10-12",
                                  restSeconds: 90,
                                  notesAr: "فرد كامل في الأعلى",
                                  notesEn: "Full lockout at the top",
                                  videoUrl: "https://www.youtube.com/embed/2z8JmcrW-As",
                                },
                              ],
                            },
                            {
                              dayNumber: 4,
                              titleAr: "اليوم ٤: راحة واستشفاء الجهاز العصبي والأوتار",
                              titleEn: "Day 4: Full CNS & Tendon Rest Day",
                              isRestDay: true,
                              restNotesAr: "راحة تامة للاستشفاء وبناء القوة قبل يوم المهارات الثابتة.",
                              restNotesEn: "Complete rest day for tendon recovery before static skills day.",
                              exercises: [],
                            },
                            {
                              dayNumber: 5,
                              titleAr: "اليوم ٥: مهارات الثبات والبطن (Planche & Front Lever)",
                              titleEn: "Day 5: Static Holds (Planche, Front Lever & Core)",
                              isRestDay: false,
                              exercises: [
                                {
                                  exerciseId: "ex-4",
                                  titleAr: "ثبات الفرونت ليفر (Front Lever)",
                                  titleEn: "Full Front Lever",
                                  sets: 5,
                                  reps: "10-15 ثانية",
                                  restSeconds: 120,
                                  notesAr: "ذراع مفرود تماماً",
                                  notesEn: "Straight-arm scapular depression",
                                  videoUrl: "https://www.youtube.com/embed/AGhb8bdE2hU",
                                },
                                {
                                  exerciseId: "ex-7",
                                  titleAr: "ثبات حرف L على المتوازي (L-Sit Hold)",
                                  titleEn: "Strict Parallel Bar L-Sit",
                                  sets: 4,
                                  reps: "20 ثانية",
                                  restSeconds: 60,
                                  notesAr: "شد عضلات الفخذ والبطن",
                                  notesEn: "Lock knees and point toes",
                                  videoUrl: "https://www.youtube.com/embed/IUZJoSP66HI",
                                },
                              ],
                            },
                          ]);
                          showSavedToast(
                            lang === "ar"
                              ? "تم تحميل جدول ٥ أيام الاحترافي (٣ أيام تمرين + يومين راحة)!"
                              : "Loaded 5-Day Pro Split (3 Training Days + 2 Rest Days)!"
                          );
                        }}
                        className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center gap-1.5 transition-all shadow-xs"
                      >
                        <Layers className="w-3.5 h-3.5 text-sky-600" />
                        <span>
                          {lang === "ar"
                            ? "تحميل جدول ٥ أيام جاهز (تمرين + راحة)"
                            : "Load 5-Day Split Preset"}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar" ? "عنوان البرنامج (عربي)" : "Program Title (Arabic)"}
                        </label>
                        <input
                          type="text"
                          required
                          value={wpTitleAr}
                          onChange={(e) => setWpTitleAr(e.target.value)}
                          placeholder="برنامج القوة والمهارات - الأسبوع ١"
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2.5 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar" ? "عنوان البرنامج (إنجليزي)" : "Program Title (English)"}
                        </label>
                        <input
                          type="text"
                          required
                          value={wpTitleEn}
                          onChange={(e) => setWpTitleEn(e.target.value)}
                          placeholder="Strength & Statics - Week 1"
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2.5 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar" ? "رقم الأسبوع" : "Week Number"}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={wpWeekNumber}
                          onChange={(e) => setWpWeekNumber(Number(e.target.value))}
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2.5 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar" ? "المستوى المستهدف" : "Target Level Group"}
                        </label>
                        <select
                          value={wpTargetLevel}
                          onChange={(e) =>
                            setWpTargetLevel(e.target.value as typeof wpTargetLevel)
                          }
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2.5 text-xs text-slate-900 outline-none transition-all"
                        >
                          <option value="BEGINNER">BEGINNER</option>
                          <option value="INTERMEDIATE">INTERMEDIATE</option>
                          <option value="ADVANCED">ADVANCED</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar"
                            ? "صلاحية مكتبة التمارين والتكنيك"
                            : "Training Library Access"}
                        </label>
                        <button
                          type="button"
                          onClick={() => setWpLibraryAccess((prev) => !prev)}
                          className={`w-full rounded-xl px-3 py-2.5 text-xs font-black flex items-center justify-center gap-1.5 border transition-all ${
                            wpLibraryAccess
                              ? "bg-sky-50 border-sky-300 text-sky-700"
                              : "bg-slate-50 border-slate-200 text-slate-500"
                          }`}
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {wpLibraryAccess
                              ? lang === "ar"
                                ? "مفعّلة للمتدرب ✓"
                                : "Full Library Access ON ✓"
                              : lang === "ar"
                              ? "غير مفعّلة"
                              : "Library Access OFF"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar"
                            ? "توجيهات الكابتن الأسبوعية (عربي)"
                            : "Coach Weekly Notes (Arabic)"}
                        </label>
                        <input
                          type="text"
                          value={wpNotesAr}
                          onChange={(e) => setWpNotesAr(e.target.value)}
                          placeholder="ركز على الإحماء الجيد ومشاهدة فيديوهات الأداء الصحيح في المكتبة..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-700 font-bold mb-1">
                          {lang === "ar"
                            ? "توجيهات الكابتن الأسبوعية (إنجليزي)"
                            : "Coach Weekly Notes (English)"}
                        </label>
                        <input
                          type="text"
                          value={wpNotesEn}
                          onChange={(e) => setWpNotesEn(e.target.value)}
                          placeholder="Warm up wrists for 10m and watch the linked library form videos..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Day-by-Day Builder Header */}
                    <div className="space-y-4 border-t border-slate-100 pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-black text-slate-900">
                          {lang === "ar"
                            ? `جدول أيام الأسبوع (${wpDays.length} أيام: أيام تمرين + أيام راحة)`
                            : `Weekly Schedule (${wpDays.length} Days: Training & Rest Days)`}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setWpDays([
                                ...wpDays,
                                {
                                  dayNumber: wpDays.length + 1,
                                  titleAr: `اليوم ${wpDays.length + 1}: تمرين قوة ومهارات`,
                                  titleEn: `Day ${wpDays.length + 1}: Strength & Skill Session`,
                                  isRestDay: false,
                                  exercises: [
                                    {
                                      exerciseId: editExercises[0]?.id || "ex-1",
                                      titleAr:
                                        editExercises[0]?.titleAr || "العقلة القياسية (Pull-ups)",
                                      titleEn:
                                        editExercises[0]?.titleEn || "Strict Scapular Pull-ups",
                                      sets: 4,
                                      reps: "8-10",
                                      restSeconds: 90,
                                      notesAr: "تحكم كامل في الأداء",
                                      notesEn: "Strict controlled form",
                                      videoUrl:
                                        editExercises[0]?.videoUrl ||
                                        "https://www.youtube.com/embed/eGo4IYlbE5g",
                                      cuesAr: editExercises[0]?.cuesAr || [],
                                      cuesEn: editExercises[0]?.cuesEn || [],
                                    },
                                  ],
                                },
                              ])
                            }
                            className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-black flex items-center gap-1 shadow-sm shadow-sky-500/20 transition-all"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{lang === "ar" ? "+ يوم تمرين" : "+ Training Day"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setWpDays([
                                ...wpDays,
                                {
                                  dayNumber: wpDays.length + 1,
                                  titleAr: `اليوم ${wpDays.length + 1}: راحة واستشفاء عضلي`,
                                  titleEn: `Day ${wpDays.length + 1}: Rest & Active Recovery`,
                                  isRestDay: true,
                                  restNotesAr:
                                    "يوم راحة واستشفاء — تمارين إطالة خفيفة للمفاصل وشرب المياه الكافية.",
                                  restNotesEn:
                                    "Active recovery day — Light joint mobility, hydration, and 8h sleep.",
                                  exercises: [],
                                },
                              ])
                            }
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-black flex items-center gap-1 transition-all"
                          >
                            <Moon className="w-3.5 h-3.5 text-slate-600" />
                            <span>
                              {lang === "ar" ? "+ يوم راحة واستشفاء" : "+ Rest Day"}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Interactive List of Days */}
                      <div className="space-y-4 max-h-[680px] overflow-y-auto pe-1">
                        {wpDays.map((day, dIdx) => {
                          const isRest = Boolean(day.isRestDay);
                          return (
                            <div
                              key={dIdx}
                              className={`p-4 rounded-2xl border space-y-3 transition-all ${
                                isRest
                                  ? "bg-amber-50/40 border-dashed border-amber-300"
                                  : "bg-[#F8FAFC] border-slate-200"
                              }`}
                            >
                              {/* Day Header */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-xs font-black">
                                    {lang === "ar" ? `اليوم ${dIdx + 1}` : `Day #${dIdx + 1}`}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updated = [...wpDays];
                                      const nextRest = !isRest;
                                      updated[dIdx] = {
                                        ...updated[dIdx],
                                        isRestDay: nextRest,
                                        titleAr: nextRest
                                          ? `اليوم ${dIdx + 1}: راحة واستشفاء عضلي`
                                          : `اليوم ${dIdx + 1}: تمرين قوة ومهارات`,
                                        titleEn: nextRest
                                          ? `Day ${dIdx + 1}: Rest & Active Recovery`
                                          : `Day ${dIdx + 1}: Strength & Skill Session`,
                                        restNotesAr:
                                          updated[dIdx].restNotesAr ||
                                          "يوم راحة واستشفاء عضلي — ركز على تمارين المرونة والنوم الجيد.",
                                        restNotesEn:
                                          updated[dIdx].restNotesEn ||
                                          "Active recovery day — Focus on mobility and quality sleep.",
                                      };
                                      setWpDays(updated);
                                    }}
                                    className={`px-3 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border transition-all ${
                                      isRest
                                        ? "bg-amber-100 text-amber-800 border-amber-300"
                                        : "bg-emerald-100 text-emerald-800 border-emerald-300"
                                    }`}
                                  >
                                    {isRest ? (
                                      <>
                                        <Moon className="w-3 h-3" />
                                        <span>
                                          {lang === "ar"
                                            ? "يوم راحة واستشفاء (اضغط لتحويله ليوم تمرين)"
                                            : "REST DAY (Click to switch to Training)"}
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Dumbbell className="w-3 h-3" />
                                        <span>
                                          {lang === "ar"
                                            ? "يوم تمرين (اضغط لتحويله ليوم راحة)"
                                            : "TRAINING DAY (Click to switch to Rest)"}
                                        </span>
                                      </>
                                    )}
                                  </button>
                                </div>

                                {wpDays.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setWpDays(wpDays.filter((_, idx) => idx !== dIdx))
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[11px] font-bold flex items-center gap-1 transition-all"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>{lang === "ar" ? "حذف اليوم" : "Remove Day"}</span>
                                  </button>
                                )}
                              </div>

                              {/* Day Titles */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <input
                                  type="text"
                                  value={day.titleAr}
                                  onChange={(e) => {
                                    const updated = [...wpDays];
                                    updated[dIdx] = { ...updated[dIdx], titleAr: e.target.value };
                                    setWpDays(updated);
                                  }}
                                  placeholder="عنوان اليوم بالعربية"
                                  className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none"
                                />
                                <input
                                  type="text"
                                  value={day.titleEn}
                                  onChange={(e) => {
                                    const updated = [...wpDays];
                                    updated[dIdx] = { ...updated[dIdx], titleEn: e.target.value };
                                    setWpDays(updated);
                                  }}
                                  placeholder="Day Title in English"
                                  className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none"
                                />
                              </div>

                              {/* Rest Day Protocol OR Training Day Exercises */}
                              {isRest ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                  <div>
                                    <label className="block text-[11px] text-amber-700 font-bold mb-1">
                                      {lang === "ar"
                                        ? "تعليمات الراحة والاستشفاء (عربي)"
                                        : "Rest & Recovery Instructions (Arabic)"}
                                    </label>
                                    <input
                                      type="text"
                                      value={day.restNotesAr || ""}
                                      onChange={(e) => {
                                        const updated = [...wpDays];
                                        updated[dIdx] = {
                                          ...updated[dIdx],
                                          restNotesAr: e.target.value,
                                        };
                                        setWpDays(updated);
                                      }}
                                      placeholder="إطالات للكتف والمعصم لمدة ١٥ دقيقة + نوم ٨ ساعات"
                                      className="w-full rounded-xl bg-white border border-amber-200 px-3 py-2 text-xs text-slate-900 outline-none"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-amber-700 font-bold mb-1">
                                      {lang === "ar"
                                        ? "تعليمات الراحة والاستشفاء (إنجليزي)"
                                        : "Rest & Recovery Instructions (English)"}
                                    </label>
                                    <input
                                      type="text"
                                      value={day.restNotesEn || ""}
                                      onChange={(e) => {
                                        const updated = [...wpDays];
                                        updated[dIdx] = {
                                          ...updated[dIdx],
                                          restNotesEn: e.target.value,
                                        };
                                        setWpDays(updated);
                                      }}
                                      placeholder="15m wrist & shoulder mobility + 8h sleep"
                                      className="w-full rounded-xl bg-white border border-amber-200 px-3 py-2 text-xs text-slate-900 outline-none"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-3 pt-1">
                                  {/* Attach Exercise from Training Library Picker */}
                                  <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[11px] font-black text-sky-800 flex items-center gap-1.5">
                                      <BookOpen className="w-3.5 h-3.5" />
                                      <span>
                                        {lang === "ar"
                                          ? "إرفاق تمرين من مكتبة التمارين (يرفق الفيديو وخطوات الأداء الصحيح تلقائياً):"
                                          : "Attach Exercise from Training Library (Auto-attaches Form Video & Cues):"}
                                      </span>
                                    </span>

                                    <select
                                      defaultValue=""
                                      onChange={(e) => {
                                        const chosenId = e.target.value;
                                        if (!chosenId) return;
                                        const libEx = editExercises.find(
                                          (ex) => ex.id === chosenId
                                        );
                                        if (!libEx) return;
                                        const updated = [...wpDays];
                                        updated[dIdx] = {
                                          ...updated[dIdx],
                                          exercises: [
                                            ...updated[dIdx].exercises,
                                            {
                                              exerciseId: libEx.id,
                                              titleAr: libEx.titleAr,
                                              titleEn: libEx.titleEn,
                                              sets: 4,
                                              reps: "8-10",
                                              restSeconds: 90,
                                              notesAr:
                                                "راجع فيديو التمرين وخطوات الأداء الصحيح من المكتبة",
                                              notesEn:
                                                "Follow linked Training Library video & form cues",
                                              videoUrl: libEx.videoUrl,
                                              downloadUrl: libEx.downloadUrl,
                                              cuesAr: libEx.cuesAr,
                                              cuesEn: libEx.cuesEn,
                                            },
                                          ],
                                        };
                                        setWpDays(updated);
                                        e.target.value = "";
                                      }}
                                      className="rounded-lg bg-sky-500 hover:bg-sky-600 text-white px-3 py-1.5 text-xs font-black outline-none cursor-pointer transition-all shadow-xs"
                                    >
                                      <option value="">
                                        {lang === "ar"
                                          ? "+ اختر تمريناً من المكتبة لإضافته لهذا اليوم..."
                                          : "+ Pick Exercise from Library to Attach..."}
                                      </option>
                                      {editExercises.map((ex) => (
                                        <option key={ex.id} value={ex.id} className="bg-white text-slate-800">
                                          {lang === "ar" ? ex.titleAr : ex.titleEn} ({ex.level})
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  {/* Attached Exercises List for this Day */}
                                  <div className="space-y-2.5">
                                    {day.exercises.map((ex, eIdx) => (
                                      <div
                                        key={eIdx}
                                        className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5 shadow-xs"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="text-[11px] font-black text-sky-700 flex items-center gap-1.5">
                                            <Dumbbell className="w-3.5 h-3.5" />
                                            <span>
                                              {lang === "ar"
                                                ? `التمرين #${eIdx + 1}`
                                                : `Exercise #${eIdx + 1}`}
                                            </span>
                                            {ex.exerciseId && (
                                              <span className="px-2 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-bold">
                                                {lang === "ar"
                                                  ? "مرتبط بمكتبة التمارين والتكنيك ✓"
                                                  : "Linked to Training Library ✓"}
                                              </span>
                                            )}
                                          </span>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updated = [...wpDays];
                                              updated[dIdx] = {
                                                ...updated[dIdx],
                                                exercises: updated[dIdx].exercises.filter(
                                                  (_, i) => i !== eIdx
                                                ),
                                              };
                                              setWpDays(updated);
                                            }}
                                            className="text-red-500 hover:text-red-700 text-[11px] font-bold flex items-center gap-1 transition-colors"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>{lang === "ar" ? "حذف" : "Remove"}</span>
                                          </button>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                          <input
                                            type="text"
                                            value={ex.titleAr}
                                            onChange={(e) => {
                                              const updated = [...wpDays];
                                              const exList = [...updated[dIdx].exercises];
                                              exList[eIdx] = {
                                                ...exList[eIdx],
                                                titleAr: e.target.value,
                                              };
                                              updated[dIdx] = {
                                                ...updated[dIdx],
                                                exercises: exList,
                                              };
                                              setWpDays(updated);
                                            }}
                                            placeholder="اسم التمرين (عربي)"
                                            className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                                          />
                                          <input
                                            type="text"
                                            value={ex.titleEn}
                                            onChange={(e) => {
                                              const updated = [...wpDays];
                                              const exList = [...updated[dIdx].exercises];
                                              exList[eIdx] = {
                                                ...exList[eIdx],
                                                titleEn: e.target.value,
                                              };
                                              updated[dIdx] = {
                                                ...updated[dIdx],
                                                exercises: exList,
                                              };
                                              setWpDays(updated);
                                            }}
                                            placeholder="Exercise Title (English)"
                                            className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                                          />
                                        </div>

                                        {/* Sets, Reps, Rest Seconds */}
                                        <div className="grid grid-cols-3 gap-2">
                                          <div>
                                            <label className="block text-[10px] text-slate-500 font-bold mb-0.5">
                                              {lang === "ar" ? "المجموعات (Sets)" : "Sets"}
                                            </label>
                                            <input
                                              type="number"
                                              min={1}
                                              value={ex.sets}
                                              onChange={(e) => {
                                                const updated = [...wpDays];
                                                const exList = [...updated[dIdx].exercises];
                                                exList[eIdx] = {
                                                  ...exList[eIdx],
                                                  sets: Number(e.target.value),
                                                };
                                                updated[dIdx] = {
                                                  ...updated[dIdx],
                                                  exercises: exList,
                                                };
                                                setWpDays(updated);
                                              }}
                                              className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 font-bold outline-none"
                                            />
                                          </div>
                                          <div>
                                            <label className="block text-[10px] text-slate-500 font-bold mb-0.5">
                                              {lang === "ar"
                                                ? "العدات / الثبات (Reps)"
                                                : "Reps / Hold"}
                                            </label>
                                            <input
                                              type="text"
                                              value={ex.reps}
                                              onChange={(e) => {
                                                const updated = [...wpDays];
                                                const exList = [...updated[dIdx].exercises];
                                                exList[eIdx] = {
                                                  ...exList[eIdx],
                                                  reps: e.target.value,
                                                };
                                                updated[dIdx] = {
                                                  ...updated[dIdx],
                                                  exercises: exList,
                                                };
                                                setWpDays(updated);
                                              }}
                                              placeholder="8-12 or 15s"
                                              className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 font-bold outline-none"
                                            />
                                          </div>
                                          <div>
                                            <label className="block text-[10px] text-slate-500 font-bold mb-0.5">
                                              {lang === "ar"
                                                ? "الراحة بالثواني (Rest)"
                                                : "Rest (Seconds)"}
                                            </label>
                                            <input
                                              type="number"
                                              min={0}
                                              step={15}
                                              value={ex.restSeconds}
                                              onChange={(e) => {
                                                const updated = [...wpDays];
                                                const exList = [...updated[dIdx].exercises];
                                                exList[eIdx] = {
                                                  ...exList[eIdx],
                                                  restSeconds: Number(e.target.value),
                                                };
                                                updated[dIdx] = {
                                                  ...updated[dIdx],
                                                  exercises: exList,
                                                };
                                                setWpDays(updated);
                                              }}
                                              className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 font-bold outline-none"
                                            />
                                          </div>
                                        </div>

                                        {/* Form & Technique Notes */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                          <input
                                            type="text"
                                            value={ex.notesAr || ""}
                                            onChange={(e) => {
                                              const updated = [...wpDays];
                                              const exList = [...updated[dIdx].exercises];
                                              exList[eIdx] = {
                                                ...exList[eIdx],
                                                notesAr: e.target.value,
                                              };
                                              updated[dIdx] = {
                                                ...updated[dIdx],
                                                exercises: exList,
                                              };
                                              setWpDays(updated);
                                            }}
                                            placeholder="ملاحظات التكنيك والأداء الصحيح (عربي)"
                                            className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                                          />
                                          <input
                                            type="text"
                                            value={ex.notesEn || ""}
                                            onChange={(e) => {
                                              const updated = [...wpDays];
                                              const exList = [...updated[dIdx].exercises];
                                              exList[eIdx] = {
                                                ...exList[eIdx],
                                                notesEn: e.target.value,
                                              };
                                              updated[dIdx] = {
                                                ...updated[dIdx],
                                                exercises: exList,
                                              };
                                              setWpDays(updated);
                                            }}
                                            placeholder="Right technique & form cues (English)"
                                            className="w-full rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                                          />
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2">
                      <button
                        type="submit"
                        className="flex-1 py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs sm:text-sm shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all"
                      >
                        <Save className="w-4 h-4" />
                        <span>
                          {editingWpId
                            ? lang === "ar"
                              ? "حفظ التعديلات على الجدول الأسبوعي للمتدرب"
                              : "Update Athlete Weekly Workout Program"
                            : lang === "ar"
                            ? "حفظ ونشر الجدول الأسبوعي للمتدرب"
                            : "Publish Athlete Weekly Workout Program"}
                        </span>
                      </button>

                      {editingWpId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingWpId(null);
                            setWpTitleAr("");
                            setWpTitleEn("");
                          }}
                          className="px-4 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                        >
                          {lang === "ar" ? "إنشاء كجدول جديد" : "Create as New"}
                        </button>
                      )}
                    </div>
                  </form>

                  {/* =====================================================================
                      STEP 3: ASSIGNED & PUBLISHED WEEKLY WORKOUT PLANS OVERVIEW
                     ===================================================================== */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-slate-900">
                        {lang === "ar"
                          ? "البرامج الأسبوعية المنشورة للمتدربين"
                          : "Published Athlete Weekly Programs"}
                      </h3>
                      <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-xs font-black">
                        {weeklyPlans.length} {lang === "ar" ? "برامج" : "Programs"}
                      </span>
                    </div>

                    {weeklyPlans.map((wp) => {
                      const matchedSub = subscriptions.find(
                        (s) =>
                          s.id === wp.subscriptionId ||
                          (wp.userId && s.userId === wp.userId)
                      );
                      const athleteLabel = wp.clientName || matchedSub?.clientName;
                      const startStr = wp.subscriptionStartDate || matchedSub?.startDate;
                      const endStr = wp.subscriptionEndDate || matchedSub?.endDate;
                      const trainCount = wp.days.filter((d) => !d.isRestDay).length;
                      const restCount = wp.days.filter((d) => d.isRestDay).length;

                      return (
                        <div
                          key={wp.id}
                          className={`p-5 rounded-3xl border transition-all space-y-3 ${
                            editingWpId === wp.id
                              ? "border-2 border-sky-500 bg-sky-50/60 shadow-md shadow-sky-500/10"
                              : "border-slate-200/90 bg-white hover:border-sky-300 hover:shadow-xs"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-sky-500 text-white text-xs font-black">
                                Week #{wp.weekNumber} • {wp.targetLevel}
                              </span>
                              {athleteLabel && (
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200 text-xs font-black">
                                  👤 {athleteLabel}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectWeeklyPlanForEdit(wp)}
                                className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center gap-1 transition-all"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>{lang === "ar" ? "تعديل" : "Edit"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteWeeklyPlan(wp.id)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="font-black text-base text-slate-900">
                            {lang === "ar" ? wp.titleAr : wp.titleEn}
                          </div>

                          {(startStr || endStr) && (
                            <div className="p-2.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-[11px] font-bold text-slate-600 flex flex-wrap items-center justify-between gap-2">
                              {startStr && (
                                <span>
                                  {lang === "ar" ? "بداية الاشتراك:" : "Start:"}{" "}
                                  <strong className="text-slate-800">
                                    {new Date(startStr).toLocaleDateString()}
                                  </strong>
                                </span>
                              )}
                              {endStr && (
                                <span>
                                  {lang === "ar" ? "نهاية الاشتراك:" : "End:"}{" "}
                                  <strong className="text-sky-600 font-black">
                                    {new Date(endStr).toLocaleDateString()}
                                  </strong>
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                              💪 {trainCount}{" "}
                              {lang === "ar" ? "أيام تمرين" : "Training Days"}
                            </span>
                            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                              🛌 {restCount} {lang === "ar" ? "أيام راحة" : "Rest Days"}
                            </span>
                            {(wp.libraryAccessGranted ?? true) && (
                              <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
                                📚{" "}
                                {lang === "ar"
                                  ? "مكتبة التكنيك مفعّلة"
                                  : "Library Form Guide ON"}
                              </span>
                            )}
                          </div>

                          {/* Quick Day Summary Pills */}
                          <div className="space-y-1.5 pt-1 border-t border-slate-100">
                            {wp.days.map((d, idx) => (
                              <div
                                key={idx}
                                className="text-[11px] flex items-center justify-between text-slate-700 bg-[#F8FAFC] px-2.5 py-1.5 rounded-lg border border-slate-100"
                              >
                                <span className="font-bold truncate text-slate-800">
                                  {d.isRestDay ? "🛌 " : "💪 "}
                                  {lang === "ar" ? d.titleAr : d.titleEn}
                                </span>
                                <span className="text-sky-600 font-black shrink-0 ms-2">
                                  {d.isRestDay
                                    ? lang === "ar"
                                      ? "راحة واستشفاء"
                                      : "Rest Day"
                                    : `${d.exercises.length} ${
                                        lang === "ar" ? "تمارين" : "Ex"
                                      }`}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "EXERCISES" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleAddExercise}
                  className="lg:col-span-6 p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 self-start shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                        {lang === "ar"
                          ? "نظام السلاسل التعليمية (مبتدئ ← متوسط ← متقدم)"
                          : "MULTI-VIDEO PROGRESSION BUILDER"}
                      </span>
                      <h3 className="text-lg font-black text-slate-900">
                        {editingExId
                          ? lang === "ar"
                            ? "تعديل التمرين وسلسلة الفيديوهات"
                            : "Edit Exercise & Video Series"
                          : lang === "ar"
                          ? "إضافة تمرين أو سلسلة فيديوهات (٥+ فيديوهات)"
                          : "Add Exercise or Multi-Video Series"}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleLoadMuscleUp5VideoPreset}
                        className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-black flex items-center gap-1 shadow-xs transition-all"
                      >
                        <Layers className="w-3.5 h-3.5 text-sky-600" />
                        <span>
                          {lang === "ar"
                            ? "قالب جاهز: دليل الماصل أب (٤ خطوات بالفيديو)"
                            : "Load 4-Step Muscle-Up Guide"}
                        </span>
                      </button>
                      {editingExId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExId(null);
                            setNewExTitleAr("");
                            setNewExTitleEn("");
                            setNewExDescAr("");
                            setNewExDescEn("");
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-all"
                        >
                          {lang === "ar" ? "إلغاء" : "Cancel"}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={newExTitleAr}
                      onChange={(e) => setNewExTitleAr(e.target.value)}
                      placeholder="اسم التمرين أو السلسلة بالعربية (مثال: سلسلة الماصل أب)"
                      className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none transition-all"
                    />
                    <input
                      type="text"
                      required
                      value={newExTitleEn}
                      onChange={(e) => setNewExTitleEn(e.target.value)}
                      placeholder="Series / Exercise Title in English (e.g., How to Muscle-Up)"
                      className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2.5 text-xs font-bold text-slate-900 outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <textarea
                      rows={2}
                      required
                      value={newExDescAr}
                      onChange={(e) => setNewExDescAr(e.target.value)}
                      placeholder="شرح التمرين أو السلسلة بالعربية..."
                      className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                    />
                    <textarea
                      rows={2}
                      required
                      value={newExDescEn}
                      onChange={(e) => setNewExDescEn(e.target.value)}
                      placeholder="Exercise or progression series description in English..."
                      className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={newExLevel}
                      onChange={(e) => setNewExLevel(e.target.value as typeof newExLevel)}
                      className="rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-2 text-xs font-bold text-slate-800 outline-none transition-all"
                    >
                      <option value="BEGINNER">BEGINNER</option>
                      <option value="INTERMEDIATE">INTERMEDIATE</option>
                      <option value="ADVANCED">ADVANCED</option>
                    </select>
                    <select
                      value={newExMuscle}
                      onChange={(e) => setNewExMuscle(e.target.value)}
                      className="rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-2 text-xs font-bold text-slate-800 outline-none transition-all"
                    >
                      <option value="BACK">BACK</option>
                      <option value="SHOULDERS">SHOULDERS</option>
                      <option value="CHEST">CHEST</option>
                      <option value="CORE">CORE</option>
                      <option value="LEGS">LEGS</option>
                      <option value="FULL_BODY">FULL_BODY</option>
                    </select>
                    <select
                      value={newExSkill}
                      onChange={(e) => setNewExSkill(e.target.value)}
                      className="rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-2 text-xs font-bold text-slate-800 outline-none transition-all"
                    >
                      <option value="PULL_UPS">PULL_UPS</option>
                      <option value="MUSCLE_UP">MUSCLE_UP</option>
                      <option value="PLANCHE">PLANCHE</option>
                      <option value="FRONT_LEVER">FRONT_LEVER</option>
                      <option value="HANDSTAND">HANDSTAND</option>
                      <option value="DIPS_PUSHUPS">DIPS_PUSHUPS</option>
                      <option value="FUNDAMENTALS">FUNDAMENTALS</option>
                    </select>
                  </div>

                  {/* EXERCISE COVER PHOTO (UPLOAD DIRECTLY FROM DEVICE OR SELECT PRESET) */}
                  <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-sky-600" />
                        <label className="text-xs font-black text-slate-900">
                          {lang === "ar"
                            ? "صورة غلاف التمرين / السلسلة (Cover Photo):"
                            : "Exercise & Series Cover Photo:"}
                        </label>
                      </div>

                      {newExThumb && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          {newExThumb.startsWith("data:")
                            ? lang === "ar"
                              ? "صورة مرفوعة من جهازك"
                              : "Uploaded from Device"
                            : lang === "ar"
                            ? "صورة محددة"
                            : "Selected Photo"}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5">
                      {/* Live Image Preview Thumbnail */}
                      <div className="relative group shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden bg-slate-50 border-2 border-dashed border-sky-300 flex items-center justify-center shadow-xs">
                        {newExThumb ? (
                          <>
                            <img
                              src={newExThumb}
                              alt="Cover Preview"
                              className="w-full h-full object-cover transition-transform group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setNewExThumb("")}
                                className="p-1.5 rounded-lg bg-red-600 text-white shadow-sm hover:bg-red-700 transition-all"
                                title={lang === "ar" ? "حذف الصورة" : "Remove photo"}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        ) : (
                          <div className="text-center p-2 text-slate-400">
                            <ImageIcon className="w-7 h-7 mx-auto mb-1 text-slate-300" />
                            <span className="text-[10px] font-bold block">
                              {lang === "ar" ? "لا توجد صورة" : "No Photo"}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Upload Controls & Actions */}
                      <div className="flex-1 space-y-2.5 w-full">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-black text-xs shadow-sm shadow-sky-500/25 hover:shadow-sky-500/40 transition-all">
                            <Upload className="w-4 h-4" />
                            <span>
                              {lang === "ar"
                                ? "اختيار صورة الغلاف من جهازك"
                                : "Upload Photo from Device"}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/jpg,image/*"
                              className="hidden"
                              onChange={handleExThumbFileUpload}
                            />
                          </label>

                          {newExThumb && (
                            <button
                              type="button"
                              onClick={() => setNewExThumb("")}
                              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-all"
                            >
                              {lang === "ar" ? "مسح الصورة" : "Clear"}
                            </button>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          {lang === "ar"
                            ? "اضغط لاختيار صورة من هاتفك أو جهازك (JPG, PNG, WebP) - سيتم معالجتها وعرضها كغلاف للتمرين مباشرة."
                            : "Select a photo directly from your phone or device (JPG, PNG, WebP) - auto-optimized for ultra-fast loading."}
                        </p>

                        {/* Quick Pick from Official Coach Photos (1-12) or URL */}
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold text-slate-500">
                              {lang === "ar"
                                ? "أو اختر بنقرة واحدة من صور الكابتن الرسمية:"
                                : "Or 1-click select from coach gallery:"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowThumbUrlInput(!showThumbUrlInput)}
                              className="text-[10px] font-bold text-sky-600 hover:text-sky-700 underline"
                            >
                              {showThumbUrlInput
                                ? lang === "ar"
                                  ? "إخفاء الرابط"
                                  : "Hide URL input"
                                : lang === "ar"
                                ? "إدخال رابط مخصص (URL)"
                                : "Enter custom URL"}
                            </button>
                          </div>

                          <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
                            {Array.from(
                              { length: 12 },
                              (_, i) => `/images/coach/image${i + 1}.jpeg`
                            ).map((imgUrl, i) => (
                              <button
                                key={imgUrl}
                                type="button"
                                onClick={() => setNewExThumb(imgUrl)}
                                className={`shrink-0 w-8 h-8 rounded-lg overflow-hidden border-2 transition-all ${
                                  newExThumb === imgUrl
                                    ? "border-sky-500 ring-2 ring-sky-400/40 scale-105"
                                    : "border-slate-200 hover:border-sky-300 opacity-70 hover:opacity-100"
                                }`}
                                title={`Coach Photo #${i + 1}`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`#${i + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>

                          {showThumbUrlInput && (
                            <input
                              type="text"
                              value={newExThumb}
                              onChange={(e) => setNewExThumb(e.target.value)}
                              placeholder="/images/coach/image12.jpeg"
                              className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-1.5 text-xs text-slate-800 outline-none transition-all mt-1"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* MULTI-VIDEO SERIES BUILDER (Attach 1, 5, or 10+ Videos per Exercise) */}
                  <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-sky-600" />
                        <span className="text-xs font-black text-slate-900">
                          {lang === "ar"
                            ? `فيديوهات السلسلة المرفقة (${newExSeries.length} فيديوهات)`
                            : `Attached Series Videos (${newExSeries.length} Videos)`}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setNewExSeries([
                            ...newExSeries,
                            {
                              id: `step-${Date.now()}`,
                              stepNumber: newExSeries.length + 1,
                              titleAr: `الجزء ${newExSeries.length + 1}: خطوة متقدمة في المهارة`,
                              titleEn: `Part ${newExSeries.length + 1}: Next Progression Step`,
                              level:
                                newExSeries.length === 0
                                   ? "BEGINNER"
                                  : newExSeries.length < 3
                                  ? "INTERMEDIATE"
                                  : "ADVANCED",
                              videoUrl: "https://www.youtube.com/embed/pS1A6ys82bA",
                              downloadUrl: `/api/exercises/download?slug=series&step=${
                                newExSeries.length + 1
                              }`,
                              duration: "05:00",
                              notesAr: "",
                              notesEn: "",
                            },
                          ])
                        }
                        className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-black flex items-center gap-1 shadow-sm shadow-sky-500/20 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {lang === "ar" ? "+ إضافة فيديو جديد للسلسلة" : "+ Add Video to Series"}
                        </span>
                      </button>
                    </div>

                    <div className="space-y-3 max-h-96 overflow-y-auto pe-1">
                      {newExSeries.map((vid, vIdx) => (
                        <div
                          key={vid.id || vIdx}
                          className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5 shadow-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-500 text-white text-[11px] font-black">
                              {lang === "ar" ? `فيديو رقم #${vIdx + 1}` : `Video #${vIdx + 1}`}
                            </span>

                            <div className="flex items-center gap-2">
                              <select
                                value={vid.level}
                                onChange={(e) => {
                                  const copy = [...newExSeries];
                                  copy[vIdx].level = e.target.value as ExerciseVideoItem["level"];
                                  setNewExSeries(copy);
                                }}
                                className="rounded-lg bg-slate-50 border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-800"
                              >
                                <option value="BEGINNER">BEGINNER</option>
                                <option value="INTERMEDIATE">INTERMEDIATE</option>
                                <option value="ADVANCED">ADVANCED</option>
                              </select>

                              {newExSeries.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNewExSeries(newExSeries.filter((_, i) => i !== vIdx))
                                  }
                                  className="p-1 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 transition-all"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={vid.titleAr}
                              onChange={(e) => {
                                const copy = [...newExSeries];
                                copy[vIdx].titleAr = e.target.value;
                                setNewExSeries(copy);
                              }}
                              placeholder="عنوان الفيديو (عربي)"
                              className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={vid.titleEn}
                              onChange={(e) => {
                                const copy = [...newExSeries];
                                copy[vIdx].titleEn = e.target.value;
                                setNewExSeries(copy);
                              }}
                              placeholder="Video Step Title (English)"
                              className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                            />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={vid.videoUrl}
                              onChange={(e) => {
                                const copy = [...newExSeries];
                                copy[vIdx].videoUrl = e.target.value;
                                setNewExSeries(copy);
                              }}
                              placeholder="Embed or Direct MP4 Video URL"
                              className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                            />
                            <input
                              type="text"
                              value={vid.downloadUrl || ""}
                              onChange={(e) => {
                                const copy = [...newExSeries];
                                copy[vIdx].downloadUrl = e.target.value;
                                setNewExSeries(copy);
                              }}
                              placeholder="Direct Download MP4 URL (or auto)"
                              className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none"
                            />
                          </div>

                          {/* Optional Local MP4 File Picker */}
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-[11px] font-black transition-all">
                              <Upload className="w-3.5 h-3.5 text-sky-600" />
                              <span>
                                {lang === "ar"
                                  ? "إرفاق ملف فيديو MP4 من جهازك"
                                  : "Attach Local MP4 Video File"}
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const blobUrl = URL.createObjectURL(file);
                                  const copy = [...newExSeries];
                                  copy[vIdx].videoUrl = blobUrl;
                                  copy[vIdx].downloadUrl = blobUrl;
                                  setNewExSeries(copy);
                                }}
                              />
                            </label>
                            <span className="text-[10px] text-slate-500">
                              {lang === "ar"
                                ? "يدعم روابط يوتيوب أو ملفات MP4 للتحميل المباشر"
                                : "Supports YouTube embeds & direct MP4 downloads"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs sm:text-sm shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>
                      {editingExId
                        ? lang === "ar"
                          ? `حفظ تعديلات السلسلة (${newExSeries.length} فيديوهات)`
                          : `Save Updated Series (${newExSeries.length} Videos)`
                        : lang === "ar"
                        ? `إضافة للمكتبة مع (${newExSeries.length}) فيديوهات`
                        : `Add to Library with (${newExSeries.length}) Videos`}
                    </span>
                  </button>
                </form>

                <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4 self-start">
                  {editExercises.map((ex) => {
                    const vCount = ex.videoSeries?.length || 1;
                    const dlHref =
                      ex.downloadUrl ||
                      `/api/exercises/download?slug=${encodeURIComponent(
                        ex.slug || ex.id
                      )}&step=1&title=${encodeURIComponent(ex.slug || ex.id)}`;

                    return (
                      <div
                        key={ex.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-sky-300 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between text-xs text-sky-600 font-black mb-1.5">
                            <span>{ex.level}</span>
                            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold flex items-center gap-1">
                              <Layers className="w-3 h-3 text-sky-600" />
                              <span>
                                {vCount} {lang === "ar" ? "فيديوهات" : "Videos"}
                              </span>
                            </span>
                          </div>
                          <div className="font-black text-sm text-slate-900">
                            {lang === "ar" ? ex.titleAr : ex.titleEn}
                          </div>
                          <div className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {lang === "ar" ? ex.descriptionAr : ex.descriptionEn}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSelectExerciseForEdit(ex)}
                              className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center gap-1 transition-all"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>
                                {lang === "ar" ? "تعديل / إضافة فيديوهات" : "Edit / Add Videos"}
                              </span>
                            </button>

                            <a
                              href={dlHref}
                              download
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-black flex items-center gap-1 transition-all"
                            >
                              <Download className="w-3.5 h-3.5 text-sky-600" />
                              <span>{lang === "ar" ? "تحميل" : "MP4"}</span>
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              const filtered = editExercises.filter((item) => item.id !== ex.id);
                              setEditExercises(filtered);
                              await handleSaveSiteData(
                                { exercises: filtered },
                                "Exercise deleted"
                              );
                            }}
                            className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "CURRENCIES" && (
              <div className="space-y-8">
                <div className="p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-black text-slate-900">
                        {lang === "ar"
                          ? "إدارة أسعار الباقات (بالجنيه المصري EGP) والأسعار الثابتة المخصصة"
                          : "Manage Plan Base Prices (EGP) & Fixed Currency Overrides"}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSaveSiteData(
                          { pricingPlans: editPricingPlans },
                          lang === "ar" ? "تم حفظ أسعار الباقات!" : "Pricing plans saved!"
                        )
                      }
                      className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm shadow-sky-500/20 transition-all"
                    >
                      <Save className="w-4 h-4" />
                      <span>{lang === "ar" ? "حفظ تعديلات الباقات" : "Save Plan Prices"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                    {editPricingPlans.map((plan, idx) => (
                      <div
                        key={plan.id}
                        className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2.5"
                      >
                        <div className="font-bold text-sm text-sky-700">
                          {plan.labelAr} / {plan.labelEn}
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            Base Price (EGP)
                          </label>
                          <input
                            type="number"
                            value={plan.priceEgp}
                            onChange={(e) => {
                              const copy = [...editPricingPlans];
                              copy[idx].priceEgp = Number(e.target.value);
                              setEditPricingPlans(copy);
                            }}
                            className="w-full rounded-lg bg-white border border-slate-200 focus:border-sky-400 px-2.5 py-1.5 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            USD Override ($)
                          </label>
                          <input
                            type="number"
                            value={plan.overrides?.USD || ""}
                            onChange={(e) => {
                              const copy = [...editPricingPlans];
                              copy[idx].overrides = {
                                ...copy[idx].overrides,
                                USD: Number(e.target.value),
                              };
                              setEditPricingPlans(copy);
                            }}
                            placeholder="Auto"
                            className="w-full rounded-lg bg-white border border-slate-200 focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            SAR Override (ر.س)
                          </label>
                          <input
                            type="number"
                            value={plan.overrides?.SAR || ""}
                            onChange={(e) => {
                              const copy = [...editPricingPlans];
                              copy[idx].overrides = {
                                ...copy[idx].overrides,
                                SAR: Number(e.target.value),
                              };
                              setEditPricingPlans(copy);
                            }}
                            placeholder="Auto"
                            className="w-full rounded-lg bg-white border border-slate-200 focus:border-sky-400 px-2.5 py-1.5 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h3 className="text-lg font-black text-slate-900">
                      {lang === "ar"
                        ? "إدارة الـ ٢٢ عملة (الدولار + جميع العملات العربية) وقواعد التقريب"
                        : "22 Supported Currencies (USD + All Arab Currencies) & Rounding Rules"}
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSyncExchangeRates}
                        className="px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {lang === "ar"
                            ? "تحديث تلقائي لأسعار الصرف"
                            : "Fetch Live Exchange Rates"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSaveSiteData(
                            { currencies: editCurrencies },
                            lang === "ar"
                              ? "تم حفظ إعدادات العملات!"
                              : "Currency settings saved!"
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-sky-500/20 transition-all"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{lang === "ar" ? "حفظ العملات" : "Save Currencies"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-start text-xs">
                      <thead className="bg-[#F8FAFC] text-slate-600 border-b border-slate-200 font-bold">
                        <tr>
                          <th className="p-3 text-start">Currency</th>
                          <th className="p-3 text-start">Rate (1 EGP =)</th>
                          <th className="p-3 text-start">Mode</th>
                          <th className="p-3 text-start">Rounding Rule</th>
                          <th className="p-3 text-start">Enabled</th>
                          <th className="p-3 text-start">Default</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-800">
                        {editCurrencies.map((curr, idx) => (
                          <tr key={curr.code} className="hover:bg-sky-50/40 transition-colors">
                            <td className="p-3 font-bold text-slate-900">
                              {curr.flag} {curr.code} ({curr.symbol}) —{" "}
                              {lang === "ar" ? curr.nameAr : curr.nameEn}
                            </td>
                            <td className="p-3">
                              <input
                                type="number"
                                step="any"
                                value={curr.rateFromEgp}
                                onChange={(e) => {
                                  const copy = [...editCurrencies];
                                  copy[idx].rateFromEgp = Number(e.target.value);
                                  setEditCurrencies(copy);
                                }}
                                className="w-28 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2 py-1 text-slate-900 outline-none"
                              />
                            </td>
                            <td className="p-3">
                              <select
                                value={curr.isAutoRate ? "AUTO" : "MANUAL"}
                                onChange={(e) => {
                                  const copy = [...editCurrencies];
                                  copy[idx].isAutoRate = e.target.value === "AUTO";
                                  setEditCurrencies(copy);
                                }}
                                className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2 py-1 text-slate-900 outline-none"
                              >
                                <option value="AUTO">Automatic API</option>
                                <option value="MANUAL">Manual Fixed</option>
                              </select>
                            </td>
                            <td className="p-3">
                              <select
                                value={curr.roundingRule}
                                onChange={(e) => {
                                  const copy = [...editCurrencies];
                                  copy[idx].roundingRule = Number(e.target.value);
                                  setEditCurrencies(copy);
                                }}
                                className="rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-2 py-1 text-slate-900 outline-none"
                              >
                                <option value={1}>Nearest 1</option>
                                <option value={5}>Nearest 5</option>
                                <option value={10}>Nearest 10</option>
                                <option value={50}>Nearest 50</option>
                              </select>
                            </td>
                            <td className="p-3">
                              <input
                                type="checkbox"
                                checked={curr.enabled}
                                onChange={(e) => {
                                  const copy = [...editCurrencies];
                                  copy[idx].enabled = e.target.checked;
                                  setEditCurrencies(copy);
                                }}
                                className="accent-sky-500 rounded cursor-pointer w-4 h-4"
                              />
                            </td>
                            <td className="p-3">
                              <input
                                type="radio"
                                name="defaultCurrency"
                                checked={curr.isDefault}
                                onChange={() => {
                                  const copy = editCurrencies.map((c, i) => ({
                                    ...c,
                                    isDefault: i === idx,
                                  }));
                                  setEditCurrencies(copy);
                                }}
                                className="accent-sky-500 cursor-pointer w-4 h-4"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "CMS" && (
              <div className="space-y-6">
                {/* CMS Sub-Navigation Tabs */}
                <div className="flex overflow-x-auto no-scrollbar gap-2 p-2 rounded-2xl bg-white border border-slate-200 shadow-sm">
                  {[
                    {
                      id: "TROPHIES",
                      labelAr: "🏆 كؤوس وبطولات الكابتن",
                      labelEn: "🏆 Trophies & Honors",
                      count: editSiteConfig.achievements?.length || 0,
                    },
                    {
                      id: "TRANSFORMATIONS",
                      labelAr: "⚡ تحولات الأبطال (Before & After)",
                      labelEn: "⚡ Athlete Transformations",
                      count: editTransformations.length,
                    },
                    {
                      id: "REVIEWS",
                      labelAr: "⭐ تقييمات وآراء المتدربين",
                      labelEn: "⭐ Reviews & Testimonials",
                      count: editSiteConfig.testimonials?.length || 0,
                    },
                    {
                      id: "GENERAL",
                      labelAr: "📝 النصوص العامة والصور",
                      labelEn: "📝 Hero & About Story",
                    },
                  ].map((sub) => {
                    const isAct = cmsSubTab === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setCmsSubTab(sub.id as typeof cmsSubTab)}
                        className={`shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center gap-2 transition-all ${
                          isAct
                            ? "bg-sky-500 text-white shadow-sm shadow-sky-500/20"
                            : "text-slate-600 hover:text-slate-900 hover:bg-sky-50/70"
                        }`}
                      >
                        <span>{lang === "ar" ? sub.labelAr : sub.labelEn}</span>
                        {sub.count !== undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              isAct ? "bg-white/90 text-sky-700" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {sub.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* =====================================================================
                    CMS SUB-TAB 1: TROPHIES & RECENT CHAMPIONSHIP HONORS
                   ===================================================================== */}
                {cmsSubTab === "TROPHIES" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Trophy Form */}
                    <form
                      onSubmit={handleSaveTrophy}
                      className="lg:col-span-5 p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                            {lang === "ar" ? "إدارة بطولات الكابتن" : "COACH CHAMPIONSHIPS"}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            {editingTrophyId
                              ? lang === "ar"
                                ? "تعديل بيانات الكأس / البطولة"
                                : "Edit Trophy / Award"
                              : lang === "ar"
                              ? "إضافة كأس أو بطولة فاز بها حديثاً"
                              : "Add New Championship Trophy"}
                          </h3>
                        </div>

                        {editingTrophyId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTrophyId(null);
                              setTrophyTitleAr("");
                              setTrophyTitleEn("");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                          >
                            {lang === "ar" ? "إلغاء" : "Cancel"}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "الميدالية أو الكأس" : "Medal / Trophy"}
                          </label>
                          <select
                            value={trophyMedal}
                            onChange={(e) => setTrophyMedal(e.target.value)}
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-sm font-bold text-slate-800 outline-none transition-all"
                          >
                            <option value="🥇">🥇 1st Place (ذهبية)</option>
                            <option value="🥈">🥈 2nd Place (فضية)</option>
                            <option value="🥉">🥉 3rd Place (برونزية)</option>
                            <option value="🏆">🏆 Trophy (كأس البطولة)</option>
                            <option value="🏅">🏅 Medal of Honor (وسام)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "سنة البطولة" : "Year"}
                          </label>
                          <input
                            type="text"
                            required
                            value={trophyYear}
                            onChange={(e) => setTrophyYear(e.target.value)}
                            placeholder="2025"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "اسم البطولة (عربي)" : "Championship Title (Arabic)"} *
                        </label>
                        <input
                          type="text"
                          required
                          value={trophyTitleAr}
                          onChange={(e) => setTrophyTitleAr(e.target.value)}
                          placeholder="مثال: بطولة مصر المفتوحة للستريت وورك أوت"
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "اسم البطولة (إنجليزي)" : "Championship Title (English)"} *
                        </label>
                        <input
                          type="text"
                          required
                          value={trophyTitleEn}
                          onChange={(e) => setTrophyTitleEn(e.target.value)}
                          placeholder="e.g., Egypt National Street Workout Championship"
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "الترتيب (عربي)" : "Rank Badge (Arabic)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={trophyRankAr}
                            onChange={(e) => setTrophyRankAr(e.target.value)}
                            placeholder="المركز الأول"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "الترتيب (إنجليزي)" : "Rank Badge (English)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={trophyRankEn}
                            onChange={(e) => setTrophyRankEn(e.target.value)}
                            placeholder="1st Place"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "الفئة (عربي)" : "Category (Arabic)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={trophyCategoryAr}
                            onChange={(e) => setTrophyCategoryAr(e.target.value)}
                            placeholder="فئة القوة والتحمل"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "الفئة (إنجليزي)" : "Category (English)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={trophyCategoryEn}
                            onChange={(e) => setTrophyCategoryEn(e.target.value)}
                            placeholder="Strength & Endurance"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs sm:text-sm shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all"
                      >
                        <Trophy className="w-4 h-4" />
                        <span>
                          {editingTrophyId
                            ? lang === "ar"
                              ? "حفظ تعديل الكأس والبطولة"
                              : "Save Trophy Changes"
                            : lang === "ar"
                            ? "إضافة الكأس والبطولة للموقع مباشرة"
                            : "Publish Trophy to Website"}
                        </span>
                      </button>
                    </form>

                    {/* Trophies Roster Grid */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <Trophy className="w-4 h-4 text-sky-500" />
                          <span>
                            {lang === "ar"
                              ? `الكؤوس والبطولات المعروضة بالموقع (${editSiteConfig.achievements?.length || 0})`
                              : `Published Championships & Trophies (${editSiteConfig.achievements?.length || 0})`}
                          </span>
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {(editSiteConfig.achievements || []).map((ach) => (
                          <div
                            key={ach.id}
                            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:shadow-xs flex flex-col justify-between gap-3 transition-all"
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-3xl">{ach.medal}</span>
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                                  {lang === "ar" ? ach.rankAr : ach.rankEn}
                                </span>
                              </div>

                              <div>
                                <h5 className="font-black text-sm text-slate-900 line-clamp-1">
                                  {lang === "ar" ? ach.titleAr : ach.titleEn}
                                </h5>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {lang === "ar" ? ach.categoryAr : ach.categoryEn}
                                </p>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                              <span className="font-bold text-sky-600">{ach.year}</span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSelectTrophyForEdit(ach)}
                                  className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-all"
                                  title="Edit Trophy"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTrophy(ach.id)}
                                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
                                  title="Delete Trophy"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* =====================================================================
                    CMS SUB-TAB 2: ATHLETE TRANSFORMATIONS (BEFORE & AFTER)
                   ===================================================================== */}
                {cmsSubTab === "TRANSFORMATIONS" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Transformation Form */}
                    <form
                      onSubmit={handleSaveTransformation}
                      className="lg:col-span-5 p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 shadow-sm self-start"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                            {lang === "ar" ? "تحولات ونتائج الأبطال" : "ATHLETE TRANSFORMATIONS"}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            {editingTransId
                              ? lang === "ar"
                                ? "تعديل تحول المتدرب"
                                : "Edit Transformation"
                              : lang === "ar"
                              ? "إضافة تحول ونتيجة جديدة للبطل"
                              : "Add New Athlete Transformation"}
                          </h3>
                        </div>

                        {editingTransId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTransId(null);
                              setTransClientNameAr("");
                              setTransClientNameEn("");
                              setTransQuoteAr("");
                              setTransQuoteEn("");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                          >
                            {lang === "ar" ? "إلغاء" : "Cancel"}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "اسم المتدرب (عربي)" : "Client Name (Arabic)"} *
                          </label>
                          <input
                            type="text"
                            required
                            value={transClientNameAr}
                            onChange={(e) => setTransClientNameAr(e.target.value)}
                            placeholder="أحمد سمير"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "اسم المتدرب (إنجليزي)" : "Client Name (English)"} *
                          </label>
                          <input
                            type="text"
                            required
                            value={transClientNameEn}
                            onChange={(e) => setTransClientNameEn(e.target.value)}
                            placeholder="Ahmed Samir"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "المدة (عربي)" : "Duration (Ar)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={transDurationAr}
                            onChange={(e) => setTransDurationAr(e.target.value)}
                            placeholder="١٢ أسبوع"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "المدة (إنجليزي)" : "Duration (En)"}
                          </label>
                          <input
                            type="text"
                            required
                            value={transDurationEn}
                            onChange={(e) => setTransDurationEn(e.target.value)}
                            placeholder="12 Weeks"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "المستوى المحقق" : "Level"}
                          </label>
                          <select
                            value={transLevel}
                            onChange={(e) => setTransLevel(e.target.value)}
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-800 outline-none transition-all"
                          >
                            <option value="BEGINNER">BEGINNER</option>
                            <option value="INTERMEDIATE">INTERMEDIATE</option>
                            <option value="ADVANCED">ADVANCED</option>
                          </select>
                        </div>
                      </div>

                      {/* Before & After Photo Uploaders */}
                      <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                        {/* Before Photo */}
                        <div className="space-y-2">
                          <span className="text-[10px] font-black uppercase text-slate-500 block">
                            {lang === "ar" ? "صورة البداية (Before)" : "BEFORE PHOTO"}
                          </span>
                          <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                            {transBeforePhoto && (
                              <img
                                src={transBeforePhoto}
                                alt="Before Preview"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <span className="absolute bottom-1.5 start-1.5 px-2 py-0.5 rounded bg-slate-900/80 text-[9px] font-black text-white">
                              START
                            </span>
                          </div>
                          <label className="cursor-pointer block text-center px-2 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[10px] font-black transition-all">
                            <span>{lang === "ar" ? "رفع صورة البداية" : "Upload Before"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleTransPhotoUpload("before", e)}
                            />
                          </label>
                          <input
                            type="text"
                            value={transBeforePhoto}
                            onChange={(e) => setTransBeforePhoto(e.target.value)}
                            placeholder="/images/coach/image1.jpeg"
                            className="w-full rounded-lg bg-white border border-slate-200 px-2 py-1 text-[10px] text-slate-800 outline-none"
                          />
                        </div>

                        {/* After Photo */}
                        <div className="space-y-2">
                          <span className="text-[10px] font-black uppercase text-sky-600 block">
                            {lang === "ar" ? "صورة النتيجة (After)" : "AFTER PHOTO"}
                          </span>
                          <div className="relative aspect-[4/5] rounded-xl overflow-hidden bg-slate-100 border border-sky-300">
                            {transAfterPhoto && (
                              <img
                                src={transAfterPhoto}
                                alt="After Preview"
                                className="w-full h-full object-cover"
                              />
                            )}
                            <span className="absolute bottom-1.5 start-1.5 px-2 py-0.5 rounded bg-sky-500 text-[9px] font-black text-white shadow-xs">
                              RESULT
                            </span>
                          </div>
                          <label className="cursor-pointer block text-center px-2 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-[10px] font-black shadow-xs transition-all">
                            <span>{lang === "ar" ? "رفع صورة النتيجة" : "Upload After"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleTransPhotoUpload("after", e)}
                            />
                          </label>
                          <input
                            type="text"
                            value={transAfterPhoto}
                            onChange={(e) => setTransAfterPhoto(e.target.value)}
                            placeholder="/images/coach/image2.jpeg"
                            className="w-full rounded-lg bg-white border border-slate-200 px-2 py-1 text-[10px] text-slate-800 outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "كلام المتدرب والنتيجة (عربي)" : "Quote / Testimonial (Arabic)"} *
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={transQuoteAr}
                          onChange={(e) => setTransQuoteAr(e.target.value)}
                          placeholder="خسرت ٩ كجم وبنيت أول ماصل أب متتالي بدون مساعدة..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "كلام المتدرب والنتيجة (إنجليزي)" : "Quote / Testimonial (English)"} *
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={transQuoteEn}
                          onChange={(e) => setTransQuoteEn(e.target.value)}
                          placeholder="Lost 9kg, mastered the strict muscle-up and built elite core compression..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="checkbox"
                          id="transFeaturedCheck"
                          checked={transFeatured}
                          onChange={(e) => setTransFeatured(e.target.checked)}
                          className="w-4 h-4 rounded text-sky-500 accent-sky-500 cursor-pointer"
                        />
                        <label htmlFor="transFeaturedCheck" className="text-xs text-slate-800 font-bold cursor-pointer">
                          {lang === "ar" ? "عرض في الصفحة الرئيسية (Featured)" : "Featured on Home Page"}
                        </label>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs sm:text-sm shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all"
                      >
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {editingTransId
                            ? lang === "ar"
                              ? "حفظ تعديلات التحول"
                              : "Save Transformation"
                            : lang === "ar"
                            ? "نشر التحول في الموقع مباشرة"
                            : "Publish Transformation Live"}
                        </span>
                      </button>
                    </form>

                    {/* Transformations Grid */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-sky-500" />
                          <span>
                            {lang === "ar"
                              ? `تحولات الأبطال المنشورة بالموقع (${editTransformations.length})`
                              : `Published Transformations (${editTransformations.length})`}
                          </span>
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {editTransformations.map((tr) => (
                          <div
                            key={tr.id}
                            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:shadow-xs flex flex-col justify-between gap-3 transition-all"
                          >
                            <div className="space-y-3">
                              {/* Split images preview */}
                              <div className="grid grid-cols-2 gap-1.5 bg-[#F8FAFC] p-1.5 rounded-xl overflow-hidden border border-slate-200">
                                <div className="relative aspect-[4/5] rounded-lg overflow-hidden">
                                  <img
                                    src={tr.beforePhoto}
                                    alt="Before"
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute bottom-1.5 start-1.5 px-2 py-0.5 rounded bg-slate-900/90 text-[8px] font-black text-white">
                                    START
                                  </span>
                                </div>
                                <div className="relative aspect-[4/5] rounded-lg overflow-hidden">
                                  <img
                                    src={tr.afterPhoto}
                                    alt="After"
                                    className="w-full h-full object-cover"
                                  />
                                  <span className="absolute bottom-1.5 start-1.5 px-2 py-0.5 rounded bg-sky-500 text-[8px] font-black text-white shadow-xs">
                                    RESULT
                                  </span>
                                </div>
                              </div>

                              <div>
                                <div className="flex items-center justify-between">
                                  <h5 className="font-black text-sm text-slate-900">
                                    {lang === "ar" ? tr.clientNameAr : tr.clientNameEn}
                                  </h5>
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-bold">
                                    {lang === "ar" ? tr.durationAr : tr.durationEn}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1 line-clamp-2 italic">
                                  “{lang === "ar" ? tr.quoteAr : tr.quoteEn}”
                                </p>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                              <span className="text-[11px] font-black text-sky-600">
                                {tr.levelAchieved}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSelectTransForEdit(tr)}
                                  className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-all"
                                  title="Edit Transformation"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTransformation(tr.id)}
                                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
                                  title="Delete Transformation"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* =====================================================================
                    CMS SUB-TAB 3: CLIENT REVIEWS & TESTIMONIALS
                   ===================================================================== */}
                {cmsSubTab === "REVIEWS" && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Review Form */}
                    <form
                      onSubmit={handleSaveReview}
                      className="lg:col-span-5 p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-4 shadow-sm self-start"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                            {lang === "ar" ? "آراء وتقييمات المتدربين" : "ATHLETE REVIEWS"}
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                            {editingReviewId
                              ? lang === "ar"
                                ? "تعديل التقييم"
                                : "Edit Testimonial"
                              : lang === "ar"
                              ? "إضافة تقييم ورأي متدرب جديد"
                              : "Add New Client Review"}
                          </h3>
                        </div>

                        {editingReviewId && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(null);
                              setReviewNameAr("");
                              setReviewNameEn("");
                              setReviewTextAr("");
                              setReviewTextEn("");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                          >
                            {lang === "ar" ? "إلغاء" : "Cancel"}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "اسم المتدرب (عربي)" : "Client Name (Arabic)"} *
                          </label>
                          <input
                            type="text"
                            required
                            value={reviewNameAr}
                            onChange={(e) => setReviewNameAr(e.target.value)}
                            placeholder="محمد طارق"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "اسم المتدرب (إنجليزي)" : "Client Name (English)"} *
                          </label>
                          <input
                            type="text"
                            required
                            value={reviewNameEn}
                            onChange={(e) => setReviewNameEn(e.target.value)}
                            placeholder="Mohamed Tarek"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "المستوى / الوصف" : "Level Title"}
                          </label>
                          <input
                            type="text"
                            required
                            value={reviewLevelAr}
                            onChange={(e) => {
                              setReviewLevelAr(e.target.value);
                              setReviewLevelEn(e.target.value);
                            }}
                            placeholder="متدرب مستوى متقدم"
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            {lang === "ar" ? "التقييم بالنجوم" : "Rating (Stars)"}
                          </label>
                          <select
                            value={reviewRating}
                            onChange={(e) => setReviewRating(Number(e.target.value))}
                            className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3 py-2 text-xs font-bold text-slate-800 outline-none transition-all"
                          >
                            <option value={5}>⭐⭐⭐⭐⭐ (5/5)</option>
                            <option value={4}>⭐⭐⭐⭐ (4/5)</option>
                            <option value={3}>⭐⭐⭐ (3/5)</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "نص التقييم والتجربة (عربي)" : "Review Text (Arabic)"} *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={reviewTextAr}
                          onChange={(e) => setReviewTextAr(e.target.value)}
                          placeholder="المتابعة الأسبوعية والتصحيح الدقيق للتكنيك غيّر مستواي تماماً..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] text-slate-600 font-bold">
                          {lang === "ar" ? "نص التقييم والتجربة (إنجليزي)" : "Review Text (English)"} *
                        </label>
                        <textarea
                          rows={3}
                          required
                          value={reviewTextEn}
                          onChange={(e) => setReviewTextEn(e.target.value)}
                          placeholder="The weekly form check and structured programming took my pulling strength to another level..."
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-3.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-black text-xs sm:text-sm shadow-md shadow-sky-500/25 flex items-center justify-center gap-2 transition-all"
                      >
                        <Star className="w-4 h-4 fill-current" />
                        <span>
                          {editingReviewId
                            ? lang === "ar"
                              ? "حفظ تعديل التقييم"
                              : "Save Review Changes"
                            : lang === "ar"
                            ? "إضافة التقييم للموقع مباشرة"
                            : "Publish Review to Website"}
                        </span>
                      </button>
                    </form>

                    {/* Reviews List */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                          <Star className="w-4 h-4 text-sky-500 fill-current" />
                          <span>
                            {lang === "ar"
                              ? `التقييمات المنشورة بالموقع (${editSiteConfig.testimonials?.length || 0})`
                              : `Published Reviews (${editSiteConfig.testimonials?.length || 0})`}
                          </span>
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(editSiteConfig.testimonials || []).map((rev) => (
                          <div
                            key={rev.id}
                            className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-sky-300 hover:shadow-xs flex flex-col justify-between gap-3 transition-all"
                          >
                            <div className="space-y-2.5">
                              <div className="flex items-center gap-1 text-amber-400">
                                {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                                ))}
                              </div>

                              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                                “{lang === "ar" ? rev.textAr : rev.textEn}”
                              </p>

                              <div>
                                <div className="font-black text-sm text-slate-900">
                                  {lang === "ar" ? rev.nameAr : rev.nameEn}
                                </div>
                                <div className="text-[11px] text-sky-600 font-bold">
                                  {lang === "ar" ? rev.levelAr : rev.levelEn}
                                </div>
                              </div>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleSelectReviewForEdit(rev)}
                                className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition-all"
                                title="Edit Review"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(rev.id)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-all"
                                title="Delete Review"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* =====================================================================
                    CMS SUB-TAB 4: GENERAL HERO, ABOUT STORY & CONTACT LINKS
                   ===================================================================== */}
                {cmsSubTab === "GENERAL" && (
                  <div className="p-6 rounded-3xl border border-sky-200/80 bg-white space-y-6 shadow-sm text-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-sky-600 block">
                          {lang === "ar" ? "محتوى النصوص العامة" : "GENERAL BILINGUAL CMS"}
                        </span>
                        <h3 className="text-lg font-black text-slate-900">
                          {lang === "ar"
                            ? "تعديل نصوص الصفحة الرئيسية والقصة ومعلومات التواصل"
                            : "Edit Home Hero, Story, and Coach Social Contact"}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          handleSaveSiteData(
                            {
                              siteConfig: editSiteConfig,
                              transformations: editTransformations,
                            },
                            lang === "ar"
                              ? "تم حفظ وتحديث محتوى الموقع مباشرة!"
                              : "Website content updated live!"
                          )
                        }
                        className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm shadow-sky-500/20 transition-all"
                      >
                        <Save className="w-4 h-4" />
                        <span>{lang === "ar" ? "حفظ التعديلات" : "Save General Content"}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-slate-600 font-bold mb-1">
                          Hero Title (Arabic)
                        </label>
                        <input
                          type="text"
                          value={editSiteConfig.hero.titleAr}
                          onChange={(e) =>
                            setEditSiteConfig({
                              ...editSiteConfig,
                              hero: { ...editSiteConfig.hero, titleAr: e.target.value },
                            })
                          }
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 font-bold mb-1">
                          Hero Title (English)
                        </label>
                        <input
                          type="text"
                          value={editSiteConfig.hero.titleEn}
                          onChange={(e) =>
                            setEditSiteConfig({
                              ...editSiteConfig,
                              hero: { ...editSiteConfig.hero, titleEn: e.target.value },
                            })
                          }
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 font-bold mb-1">
                          About Story (Arabic)
                        </label>
                        <textarea
                          rows={4}
                          value={editSiteConfig.about.storyAr}
                          onChange={(e) =>
                            setEditSiteConfig({
                              ...editSiteConfig,
                              about: { ...editSiteConfig.about, storyAr: e.target.value },
                            })
                          }
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-slate-600 font-bold mb-1">
                          About Story (English)
                        </label>
                        <textarea
                          rows={4}
                          value={editSiteConfig.about.storyEn}
                          onChange={(e) =>
                            setEditSiteConfig({
                              ...editSiteConfig,
                              about: { ...editSiteConfig.about, storyEn: e.target.value },
                            })
                          }
                          className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-sky-400 px-3.5 py-2 text-xs text-slate-900 outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Coach Contact Links */}
                    <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-3">
                      <div className="text-xs font-black uppercase text-sky-600">
                        {lang === "ar" ? "قنوات التواصل الرسمية للكابتن" : "Official Contact Channels"}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            WhatsApp Number
                          </label>
                          <input
                            type="text"
                            value={editSiteConfig.contact?.whatsappNumber || "+201099999999"}
                            onChange={(e) =>
                              setEditSiteConfig({
                                ...editSiteConfig,
                                contact: {
                                  ...editSiteConfig.contact,
                                  whatsappNumber: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-1.5 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            Instagram URL
                          </label>
                          <input
                            type="text"
                            value={editSiteConfig.contact?.instagramUrl || "https://instagram.com"}
                            onChange={(e) =>
                              setEditSiteConfig({
                                ...editSiteConfig,
                                contact: {
                                  ...editSiteConfig.contact,
                                  instagramUrl: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-1.5 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-600 font-bold mb-1">
                            TikTok URL
                          </label>
                          <input
                            type="text"
                            value={editSiteConfig.contact?.tiktokUrl || "https://tiktok.com"}
                            onChange={(e) =>
                              setEditSiteConfig({
                                ...editSiteConfig,
                                contact: {
                                  ...editSiteConfig.contact,
                                  tiktokUrl: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-1.5 text-xs text-slate-900 outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "QUIZ" && (
              <div className="p-6 rounded-3xl border border-sky-200/80 bg-white text-slate-800 space-y-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h3 className="text-lg font-black text-slate-900">
                    {lang === "ar"
                      ? "إدارة أسئلة اختبار تحديد المستوى ونظام النقاط"
                      : "Level Assessment Quiz Questions & Tier Thresholds"}
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveSiteData(
                        { quizConfig: editQuizConfig },
                        lang === "ar" ? "تم حفظ إعدادات الاختبار!" : "Quiz settings saved!"
                      )
                    }
                    className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white font-bold text-xs flex items-center gap-2 shadow-sm shadow-sky-500/20 transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>{lang === "ar" ? "حفظ تعديلات الاختبار" : "Save Quiz Config"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200">
                  <div>
                    <label className="block text-xs text-slate-600 font-bold mb-1">
                      Intermediate Score Threshold
                    </label>
                    <input
                      type="number"
                      value={editQuizConfig.intermediateThreshold}
                      onChange={(e) =>
                        setEditQuizConfig({
                          ...editQuizConfig,
                          intermediateThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-2 text-sm font-bold text-slate-900 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 font-bold mb-1">
                      Advanced Score Threshold
                    </label>
                    <input
                      type="number"
                      value={editQuizConfig.advancedThreshold}
                      onChange={(e) =>
                        setEditQuizConfig({
                          ...editQuizConfig,
                          advancedThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl bg-white border border-slate-200 focus:border-sky-400 px-3 py-2 text-sm font-bold text-slate-900 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {editQuizConfig.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={q.questionAr}
                          onChange={(e) => {
                            const copy = [...editQuizConfig.questions];
                            copy[qIdx].questionAr = e.target.value;
                            setEditQuizConfig({ ...editQuizConfig, questions: copy });
                          }}
                          className="rounded-lg bg-white border border-slate-200 focus:border-sky-400 px-3 py-1.5 text-xs font-bold text-slate-900 outline-none transition-all"
                        />
                        <input
                          type="text"
                          value={q.questionEn}
                          onChange={(e) => {
                            const copy = [...editQuizConfig.questions];
                            copy[qIdx].questionEn = e.target.value;
                            setEditQuizConfig({ ...editQuizConfig, questions: copy });
                          }}
                          className="rounded-lg bg-white border border-slate-200 focus:border-sky-400 px-3 py-1.5 text-xs font-bold text-slate-900 outline-none transition-all"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

