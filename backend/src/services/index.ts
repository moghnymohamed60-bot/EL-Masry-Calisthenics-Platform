import bcrypt from "bcryptjs";
import { databaseRepository } from "../storage/databaseRepository";
import { signToken } from "../middleware";
import {
  Subscription,
  User,
  WeeklyPlan,
  Exercise,
  CurrencyConfig,
} from "../../../shared/types";
import {
  calculateQuizTotalScore,
  classifyAthleteLevel,
} from "../../../shared/quiz";

export const authService = {
  async login(email: string, password: string) {
    const db = databaseRepository.readState();
    const normalized = email.trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || !user.passwordHash || !bcrypt.compareSync(password, user.passwordHash)) {
      return null;
    }
    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      forcePasswordChange: user.forcePasswordChange,
    });
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        forcePasswordChange: user.forcePasswordChange,
        level: user.level,
        goal: user.goal,
        quizScore: user.quizScore,
        age: user.age,
        heightCm: user.heightCm,
        weightKg: user.weightKg,
        photoUrl: user.photoUrl,
      },
    };
  },

  async changePassword(userId: string, newPassword: string) {
    const db = databaseRepository.readState();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    user.passwordHash = bcrypt.hashSync(newPassword, 10);
    user.forcePasswordChange = false;
    databaseRepository.writeState(db);

    const token = await signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      forcePasswordChange: false,
    });
    return { token, user };
  },

  getProfileWithPlans(userId: string) {
    const db = databaseRepository.readState();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    const getBundleForUser = (u: User) => {
      const subs = db.subscriptions.filter(
        (s) => s.userId === u.id || s.clientEmail.toLowerCase() === u.email.toLowerCase()
      );
      const subIds = new Set(subs.map((s) => s.id));
      let plans = db.weeklyPlans.filter(
        (wp) =>
          wp.userId === u.id ||
          (wp.subscriptionId && subIds.has(wp.subscriptionId)) ||
          (!wp.userId && !wp.subscriptionId && wp.targetLevel === u.level)
      );
      if (plans.length === 0) {
        plans = db.weeklyPlans.filter((wp) => wp.targetLevel === u.level);
      }
      if (plans.length === 0 && db.weeklyPlans.length > 0) {
        plans = [db.weeklyPlans[0]];
      }
      return {
        user: {
          id: u.id,
          email: u.email,
          name: u.name,
          phone: u.phone,
          role: u.role,
          forcePasswordChange: u.forcePasswordChange,
          level: u.level,
          goal: u.goal,
          quizScore: u.quizScore,
          age: u.age,
          heightCm: u.heightCm,
          weightKg: u.weightKg,
          photoUrl: u.photoUrl,
        },
        subscriptions: subs,
        weeklyPlans: plans,
      };
    };

    const currentBundle = getBundleForUser(user);
    const clientUsers = db.users.filter((u) => u.role === "CLIENT");
    const clientAccounts = clientUsers.map((cu) => getBundleForUser(cu));

    return {
      ...currentBundle,
      clientAccounts,
    };
  },

  updateProfile(userId: string, updates: Partial<User>) {
    const db = databaseRepository.readState();
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    if (updates.name !== undefined && String(updates.name).trim()) {
      user.name = String(updates.name).trim();
    }
    if (updates.email !== undefined && String(updates.email).trim()) {
      user.email = String(updates.email).trim().toLowerCase();
    }
    if (updates.phone !== undefined) {
      user.phone = String(updates.phone).trim();
    }
    if (updates.age !== undefined) {
      user.age = Number(updates.age) || undefined;
    }
    if (updates.heightCm !== undefined) {
      user.heightCm = Number(updates.heightCm) || undefined;
    }
    if (updates.weightKg !== undefined) {
      user.weightKg = Number(updates.weightKg) || undefined;
    }
    if (updates.goal !== undefined) {
      user.goal = String(updates.goal).trim();
    }
    if (updates.injuries !== undefined) {
      user.injuries = String(updates.injuries).trim();
    }
    if (updates.photoUrl !== undefined) {
      user.photoUrl = String(updates.photoUrl).trim();
    }

    // Keep active subscriptions clientName/clientPhone/clientEmail/etc. in sync
    db.subscriptions.forEach((sub) => {
      if (sub.userId === user.id) {
        if (updates.name) sub.clientName = user.name;
        if (updates.phone) sub.clientPhone = user.phone || sub.clientPhone;
        if (updates.email) sub.clientEmail = user.email;
        if (updates.age !== undefined) sub.age = user.age;
        if (updates.heightCm !== undefined) sub.heightCm = user.heightCm;
        if (updates.weightKg !== undefined) sub.weightKg = user.weightKg;
        if (updates.goal) sub.goal = user.goal;
      }
    });

    databaseRepository.writeState(db);
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      forcePasswordChange: user.forcePasswordChange,
      level: user.level,
      goal: user.goal,
      injuries: user.injuries,
      quizScore: user.quizScore,
      age: user.age,
      heightCm: user.heightCm,
      weightKg: user.weightKg,
      photoUrl: user.photoUrl,
      createdAt: user.createdAt,
    };
  },
};

export const subscriptionService = {
  getAllSubscriptionsAndClients() {
    const db = databaseRepository.readState();
    return {
      subscriptions: db.subscriptions,
      users: db.users.map(({ passwordHash: _ph, ...rest }) => rest),
      weeklyPlans: db.weeklyPlans,
    };
  },

  createSubscription(payload: Record<string, unknown>) {
    const db = databaseRepository.readState();
    const plan =
      db.pricingPlans.find((p) => p.id === payload.planId || p.slug === payload.planId) ||
      db.pricingPlans[0];

    const now = new Date();
    const endDate = new Date(now.getTime() + plan.durationMonths * 30 * 24 * 60 * 60 * 1000);

    const quizAnswers = (payload.quizAnswers as Record<string, number>) || {};
    const computedScore =
      typeof payload.quizScore === "number"
        ? payload.quizScore
        : calculateQuizTotalScore(quizAnswers);
    const assessedLevel = classifyAthleteLevel(
      computedScore,
      db.quizConfig.intermediateThreshold,
      db.quizConfig.advancedThreshold
    );

    const clientEmail = String(
      payload.clientEmail || `${String(payload.clientPhone).replace(/\D/g, "")}@client.elmasry.com`
    ).toLowerCase();

    let user = db.users.find((u) => u.email.toLowerCase() === clientEmail);
    if (!user) {
      const newUser: User = {
        id: `client-${Date.now()}`,
        email: clientEmail,
        passwordHash: bcrypt.hashSync(String(payload.password || "Client@2026"), 10),
        name: String(payload.clientName),
        phone: String(payload.clientPhone),
        role: "CLIENT",
        forcePasswordChange: false,
        age: payload.age ? Number(payload.age) : undefined,
        heightCm: payload.heightCm ? Number(payload.heightCm) : undefined,
        weightKg: payload.weightKg ? Number(payload.weightKg) : undefined,
        goal: payload.goal ? String(payload.goal) : "",
        injuries: payload.injuries ? String(payload.injuries) : "",
        level: assessedLevel,
        quizScore: computedScore,
        quizAnswers,
        createdAt: now.toISOString(),
      };
      db.users.push(newUser);
      user = newUser;
    } else {
      user.level = assessedLevel;
      user.quizScore = computedScore;
    }

    const newSub: Subscription = {
      id: `sub-${Date.now()}`,
      userId: user.id,
      clientName: String(payload.clientName),
      clientPhone: String(payload.clientPhone),
      clientEmail,
      age: payload.age ? Number(payload.age) : undefined,
      heightCm: payload.heightCm ? Number(payload.heightCm) : undefined,
      weightKg: payload.weightKg ? Number(payload.weightKg) : undefined,
      goal: payload.goal ? String(payload.goal) : "",
      injuries: payload.injuries ? String(payload.injuries) : "",
      assessedLevel,
      quizScore: computedScore,
      quizAnswers,
      planId: plan.id,
      planLabelEn: plan.labelEn,
      planLabelAr: plan.labelAr,
      durationMonths: plan.durationMonths,
      basePriceEgp: plan.priceEgp,
      currencyCode: String(payload.currencyCode || "EGP"),
      exchangeRateUsed: Number(payload.exchangeRateUsed || 1),
      displayedAmount: Number(payload.displayedAmount || plan.priceEgp),
      paymentMethod: (payload.paymentMethod as Subscription["paymentMethod"]) || "WHATSAPP",
      status: "PENDING",
      startDate: now.toISOString(),
      endDate: endDate.toISOString(),
      notes: "Submitted via website Quiz & Checkout flow",
      createdAt: now.toISOString(),
    };

    db.subscriptions.unshift(newSub);
    databaseRepository.writeState(db);
    return { subscription: newSub, clientEmail: user.email };
  },

  updateSubscription(id: string, updates: Record<string, unknown>) {
    const db = databaseRepository.readState();
    const sub = db.subscriptions.find((s) => s.id === id);
    if (!sub) return null;

    if (updates.status) sub.status = updates.status as Subscription["status"];
    if (updates.notes !== undefined) sub.notes = String(updates.notes);
    if (updates.assessedLevel) {
      sub.assessedLevel = updates.assessedLevel as Subscription["assessedLevel"];
    }
    if (updates.extendDays && Number(updates.extendDays) > 0) {
      const currentEnd = new Date(sub.endDate);
      const extended = new Date(
        currentEnd.getTime() + Number(updates.extendDays) * 24 * 60 * 60 * 1000
      );
      sub.endDate = extended.toISOString();
    }

    databaseRepository.writeState(db);
    return sub;
  },

  deleteSubscription(id: string) {
    const db = databaseRepository.readState();
    db.subscriptions = db.subscriptions.filter((s) => s.id !== id);
    databaseRepository.writeState(db);
    return true;
  },

  renewClientSubscription(payload: {
    subscriptionId?: string;
    userId?: string;
    planId: string;
    currencyCode?: string;
    exchangeRateUsed?: number;
    displayedAmount?: number;
    paymentMethod?: Subscription["paymentMethod"];
  }) {
    const db = databaseRepository.readState();
    const plan =
      db.pricingPlans.find((p) => p.id === payload.planId || p.slug === payload.planId) ||
      db.pricingPlans[0];

    let sub = db.subscriptions.find(
      (s) =>
        (payload.subscriptionId && s.id === payload.subscriptionId) ||
        (payload.userId && s.userId === payload.userId)
    );

    const now = new Date();
    const addMs = plan.durationMonths * 30 * 24 * 60 * 60 * 1000;

    if (sub) {
      const currentEnd = new Date(sub.endDate);
      const baseDate = currentEnd.getTime() > now.getTime() ? currentEnd : now;
      const nextEnd = new Date(baseDate.getTime() + addMs);

      sub.planId = plan.id;
      sub.planLabelAr = plan.labelAr;
      sub.planLabelEn = plan.labelEn;
      sub.durationMonths = plan.durationMonths;
      sub.basePriceEgp = plan.priceEgp;
      if (payload.currencyCode) sub.currencyCode = payload.currencyCode;
      if (payload.exchangeRateUsed) sub.exchangeRateUsed = payload.exchangeRateUsed;
      if (payload.displayedAmount) sub.displayedAmount = payload.displayedAmount;
      if (payload.paymentMethod) sub.paymentMethod = payload.paymentMethod;
      sub.status = "ACTIVE";
      sub.endDate = nextEnd.toISOString();
      sub.notes = `Renewed (${plan.labelEn}) on ${now.toISOString().slice(0, 10)}`;

      // Also update linked weekly plans endDate
      db.weeklyPlans.forEach((wp) => {
        if (wp.subscriptionId === sub!.id || (sub!.userId && wp.userId === sub!.userId)) {
          wp.subscriptionEndDate = sub!.endDate;
        }
      });

      databaseRepository.writeState(db);
      return sub;
    }

    const user = db.users.find((u) => u.id === payload.userId) || db.users[1] || db.users[0];
    const newSub: Subscription = {
      id: `sub-${Date.now()}`,
      userId: user.id,
      clientName: user.name,
      clientPhone: user.phone || "+201000000000",
      clientEmail: user.email,
      age: user.age,
      heightCm: user.heightCm,
      weightKg: user.weightKg,
      goal: user.goal || "Master Calisthenics Skills",
      assessedLevel: user.level || "INTERMEDIATE",
      quizScore: user.quizScore || 50,
      quizAnswers: {},
      planId: plan.id,
      planLabelEn: plan.labelEn,
      planLabelAr: plan.labelAr,
      durationMonths: plan.durationMonths,
      basePriceEgp: plan.priceEgp,
      currencyCode: payload.currencyCode || "EGP",
      exchangeRateUsed: payload.exchangeRateUsed || 1,
      displayedAmount: payload.displayedAmount || plan.priceEgp,
      paymentMethod: payload.paymentMethod || "INSTAPAY",
      status: "ACTIVE",
      startDate: now.toISOString(),
      endDate: new Date(now.getTime() + addMs).toISOString(),
      notes: "Renewed from Client Portal",
      createdAt: now.toISOString(),
    };
    db.subscriptions.unshift(newSub);
    databaseRepository.writeState(db);
    return newSub;
  },

  exportSubscriptionsCsv(): string {
    const db = databaseRepository.readState();
    const headers = [
      "ID",
      "Client Name",
      "Phone",
      "Email",
      "Plan",
      "Level",
      "Quiz Score",
      "Goal",
      "Base Price EGP",
      "Currency",
      "Displayed Amount",
      "Status",
      "Start Date",
      "End Date",
    ];
    const rows = db.subscriptions.map((s) => [
      s.id,
      `"${s.clientName}"`,
      `"${s.clientPhone}"`,
      `"${s.clientEmail}"`,
      `"${s.planLabelEn}"`,
      s.assessedLevel,
      s.quizScore,
      `"${(s.goal || "").replace(/"/g, '""')}"`,
      s.basePriceEgp,
      s.currencyCode,
      s.displayedAmount,
      s.status,
      s.startDate.slice(0, 10),
      s.endDate.slice(0, 10),
    ]);
    return "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  },
};

export const weeklyPlanService = {
  getAllWeeklyPlans(): WeeklyPlan[] {
    return databaseRepository.readState().weeklyPlans;
  },

  saveWeeklyPlan(payload: Partial<WeeklyPlan>): WeeklyPlan {
    const db = databaseRepository.readState();
    if (payload.id) {
      const idx = db.weeklyPlans.findIndex((w) => w.id === payload.id);
      if (idx !== -1) {
        db.weeklyPlans[idx] = {
          ...db.weeklyPlans[idx],
          ...payload,
          updatedAt: new Date().toISOString(),
        };
        databaseRepository.writeState(db);
        return db.weeklyPlans[idx];
      }
    }

    const created: WeeklyPlan = {
      id: `wp-${Date.now()}`,
      titleAr: payload.titleAr || "جدول تدريبي أسبوعي جديد",
      titleEn: payload.titleEn || "New Weekly Training Plan",
      weekNumber: Number(payload.weekNumber || 1),
      targetLevel: payload.targetLevel || "BEGINNER",
      userId: payload.userId,
      subscriptionId: payload.subscriptionId,
      clientName: payload.clientName,
      subscriptionStartDate: payload.subscriptionStartDate,
      subscriptionEndDate: payload.subscriptionEndDate,
      libraryAccessGranted: payload.libraryAccessGranted ?? true,
      notesAr: payload.notesAr || "",
      notesEn: payload.notesEn || "",
      days: payload.days || [],
      active: true,
      updatedAt: new Date().toISOString(),
    };
    db.weeklyPlans.unshift(created);
    databaseRepository.writeState(db);
    return created;
  },

  deleteWeeklyPlan(id: string): boolean {
    const db = databaseRepository.readState();
    db.weeklyPlans = db.weeklyPlans.filter((w) => w.id !== id);
    databaseRepository.writeState(db);
    return true;
  },
};

export const currencyExchangeService = {
  async syncExchangeRates(): Promise<{
    source: "live_api" | "cached_fallback";
    currencies: CurrencyConfig[];
    lastRateSync: string;
  }> {
    const db = databaseRepository.readState();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch("https://open.er-api.com/v6/latest/EGP", {
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        if (data && data.rates) {
          db.currencies = db.currencies.map((curr) => {
            if (curr.code === "EGP") return curr;
            if (curr.isAutoRate && typeof data.rates[curr.code] === "number") {
              return {
                ...curr,
                rateFromEgp: Number(data.rates[curr.code].toFixed(6)),
              };
            }
            return curr;
          });
          db.lastRateSync = new Date().toISOString();
          databaseRepository.writeState(db);
          return {
            source: "live_api",
            currencies: db.currencies,
            lastRateSync: db.lastRateSync,
          };
        }
      }
    } catch {
      // Fallback to last cached rates as required
    }

    db.lastRateSync = new Date().toISOString();
    databaseRepository.writeState(db);
    return {
      source: "cached_fallback",
      currencies: db.currencies,
      lastRateSync: db.lastRateSync,
    };
  },
};

export const cmsContentService = {
  getPublicSiteBundle() {
    const db = databaseRepository.readState();
    return {
      siteConfig: db.siteConfig,
      pricingPlans: db.pricingPlans.sort((a, b) => a.sortOrder - b.sortOrder),
      currencies: db.currencies.sort((a, b) => a.sortOrder - b.sortOrder),
      exercises: db.exercises,
      quizConfig: db.quizConfig,
      transformations: db.transformations,
      lastRateSync: db.lastRateSync,
    };
  },

  updateSiteBundle(updates: Record<string, unknown>) {
    const db = databaseRepository.readState();
    if (updates.siteConfig) db.siteConfig = updates.siteConfig as typeof db.siteConfig;
    if (updates.pricingPlans) db.pricingPlans = updates.pricingPlans as typeof db.pricingPlans;
    if (updates.currencies) db.currencies = updates.currencies as typeof db.currencies;
    if (updates.exercises) db.exercises = updates.exercises as Exercise[];
    if (updates.quizConfig) db.quizConfig = updates.quizConfig as typeof db.quizConfig;
    if (updates.transformations) {
      db.transformations = updates.transformations as typeof db.transformations;
    }
    databaseRepository.writeState(db);
    return db;
  },

  getDashboardStats() {
    const db = databaseRepository.readState();
    const activeSubs = db.subscriptions.filter(
      (s) => s.status === "ACTIVE" || s.status === "PAID"
    );
    const totalRevenueEgp = activeSubs.reduce((sum, s) => sum + s.basePriceEgp, 0);
    return {
      totalClients: db.users.filter((u) => u.role === "CLIENT").length,
      totalSubscriptions: db.subscriptions.length,
      activeSubscriptions: activeSubs.length,
      totalRevenueEgp,
      levelBreakdown: {
        BEGINNER: db.subscriptions.filter((s) => s.assessedLevel === "BEGINNER").length,
        INTERMEDIATE: db.subscriptions.filter((s) => s.assessedLevel === "INTERMEDIATE").length,
        ADVANCED: db.subscriptions.filter((s) => s.assessedLevel === "ADVANCED").length,
      },
    };
  },
};

