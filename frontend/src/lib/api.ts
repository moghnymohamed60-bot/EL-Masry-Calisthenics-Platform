/** The only place that talks to the server. Every failure becomes an ApiError. */
import type {
  ClientAccess,
  ClientAccountBundle,
  CurrencyConfig,
  EmailLogEntry,
  Locale,
  SiteBundle,
  Subscription,
  User,
  WeeklyPlan,
} from "../../../shared/types";

export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 0
  ) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const isFile = body instanceof Blob;
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: body === undefined || isFile ? undefined : { "Content-Type": "application/json" },
      body: body === undefined || isFile ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("NETWORK", "Could not reach the server");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.code ?? "SERVER_ERROR", data?.error ?? "Something went wrong", res.status);
  }
  return data as T;
}

const MESSAGES: Record<string, Record<Locale, string>> = {
  NETWORK: {
    ar: "تعذر الاتصال بالخادم. تأكد من الإنترنت وحاول مرة أخرى.",
    en: "Could not reach the server. Check your connection and try again.",
  },
  SERVER_ERROR: { ar: "حدث خطأ غير متوقع. حاول مرة أخرى.", en: "Something went wrong. Please try again." },
  RATE_LIMITED: {
    ar: "محاولات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى.",
    en: "Too many attempts. Wait a few minutes and try again.",
  },
  NOT_SIGNED_IN: { ar: "انتهت الجلسة. سجل الدخول مرة أخرى.", en: "Your session has ended. Please sign in again." },
  BAD_CREDENTIALS: { ar: "البريد الإلكتروني أو كلمة المرور غير صحيحة.", en: "Incorrect email or password." },
  WRONG_PASSWORD: { ar: "كلمة المرور الحالية غير صحيحة.", en: "Your current password is incorrect." },
  SAME_PASSWORD: { ar: "اختر كلمة مرور مختلفة عن الحالية.", en: "Choose a password that differs from the current one." },
  PASSWORD_REQUIRED: {
    ar: "اكتب كلمة المرور الحالية لتغيير البريد الإلكتروني.",
    en: "Enter your current password to change your email address.",
  },
  EMAIL_TAKEN: { ar: "هذا البريد الإلكتروني مسجل بالفعل.", en: "This email address already has an account." },
  BAD_TOKEN: {
    ar: "انتهت صلاحية الرابط أو تم استخدامه من قبل. اطلب رابطاً جديداً.",
    en: "This link has expired or was already used. Request a new one.",
  },
  QUIZ_INCOMPLETE: { ar: "أجب على جميع أسئلة الاختبار أولاً.", en: "Please answer every quiz question first." },
  PLAN_UNAVAILABLE: { ar: "هذه الباقة لم تعد متاحة. اختر باقة أخرى.", en: "This plan is no longer available. Pick another one." },
  CURRENCY_UNAVAILABLE: { ar: "هذه العملة غير متاحة. اختر عملة أخرى.", en: "This currency is not available. Pick another one." },
  RATES_UNAVAILABLE: {
    ar: "لم تستجب خدمة أسعار الصرف. بقيت الأسعار السابقة كما هي.",
    en: "The exchange rate service did not answer. The previous rates stay in use.",
  },
  TOO_LARGE: { ar: "حجم الملف أكبر من المسموح.", en: "The file is too large." },
  BAD_TYPE: {
    ar: "نوع الملف غير مدعوم. الصور: JPG أو PNG أو WebP، والفيديو: MP4 أو WebM.",
    en: "Unsupported file type. Photos: JPG, PNG or WebP. Videos: MP4 or WebM.",
  },
};

export function errorMessage(error: unknown, lang: Locale): string {
  if (!(error instanceof ApiError)) {
    console.error(error);
    return MESSAGES.SERVER_ERROR[lang];
  }
  const known = MESSAGES[error.code]?.[lang];
  if (known) return known;
  return lang === "ar" ? `تعذر تنفيذ الطلب: ${error.message}` : error.message;
}

export type Session = Partial<ClientAccountBundle> & {
  user: User | null;
  access?: ClientAccess;
  /** Only for admins. */
  clientAccounts?: Pick<User, "id" | "name" | "level">[];
};

const id = encodeURIComponent;

export const api = {
  site: () => request<SiteBundle>("GET", "/api/site"),

  session: () => request<Session>("GET", "/api/auth"),
  login: (email: string, password: string) =>
    request<{ user: User }>("POST", "/api/auth/login", { email, password }),
  logout: () => request("POST", "/api/auth/logout"),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ user: User }>("POST", "/api/auth/password", { currentPassword, newPassword }),
  updateProfile: (profile: object) => request<{ user: User }>("POST", "/api/auth/profile", profile),
  forgotPassword: (email: string) => request("POST", "/api/auth/forgot", { email }),
  resetPassword: (token: string, password: string) =>
    request("POST", "/api/auth/reset", { token, password }),

  signUp: (payload: object) =>
    request<{ user: User; subscription: Subscription }>("POST", "/api/subscriptions", payload),
  renew: (payload: { planId: string; currencyCode: string; paymentMethod: string }) =>
    request<{ subscription: Subscription }>("POST", "/api/subscriptions/renew", payload),

  upload: async (file: Blob, kind: "image" | "video"): Promise<string> =>
    (await request<{ url: string }>("POST", `/api/media/upload?kind=${kind}`, file)).url,

  admin: {
    site: () => request<SiteBundle>("GET", "/api/admin/site"),
    saveSite: (updates: Partial<SiteBundle>) => request<SiteBundle>("PUT", "/api/admin/site", updates),
    syncRates: () =>
      request<{ updated: boolean; currencies: CurrencyConfig[]; lastRateSync?: string }>(
        "POST",
        "/api/admin/currencies/sync"
      ),
    subscriptions: () =>
      request<{ subscriptions: Subscription[]; weeklyPlans: WeeklyPlan[] }>("GET", "/api/admin/subscriptions"),
    updateSubscription: (subId: string, updates: object) =>
      request<{ subscription: Subscription }>("PATCH", "/api/admin/subscriptions", { id: subId, ...updates }),
    deleteSubscription: (subId: string) => request("DELETE", `/api/admin/subscriptions/${id(subId)}`),
    client: (clientId: string) => request<ClientAccountBundle>("GET", `/api/admin/clients/${id(clientId)}`),
    saveWeeklyPlan: (plan: object) =>
      request<{ weeklyPlan: WeeklyPlan }>("POST", "/api/admin/weekly-plans", plan),
    deleteWeeklyPlan: (planId: string) => request("DELETE", `/api/admin/weekly-plans/${id(planId)}`),
    emails: () =>
      request<{ configured: boolean; from?: string; emails: EmailLogEntry[] }>("GET", "/api/admin/emails"),
    testEmail: () => request<{ to: string }>("POST", "/api/admin/emails/test"),
    retryEmail: (emailId: string) => request("POST", `/api/admin/emails/${id(emailId)}/retry`),
  },
};
