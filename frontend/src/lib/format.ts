import type { Locale } from "../../../shared/types";
import { toArabicNumerals } from "../../../shared/pricing";

export const num = (value: number | string, lang: Locale): string =>
  lang === "ar" ? toArabicNumerals(value) : String(value);

export const formatDate = (iso: string | undefined, lang: Locale): string =>
  iso
    ? new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(iso))
    : "—";

type Labels = Record<string, Record<Locale, string>>;

export const LEVELS: Labels = {
  BEGINNER: { ar: "مبتدئ", en: "Beginner" },
  INTERMEDIATE: { ar: "متوسط", en: "Intermediate" },
  ADVANCED: { ar: "متقدم", en: "Advanced" },
};
export const MUSCLES: Labels = {
  BACK: { ar: "الظهر والسحب", en: "Back & pulling" },
  SHOULDERS: { ar: "الأكتاف", en: "Shoulders" },
  CHEST: { ar: "الصدر والدفع", en: "Chest & triceps" },
  CORE: { ar: "البطن والجذع", en: "Core & compression" },
  LEGS: { ar: "الأرجل", en: "Legs" },
  FULL_BODY: { ar: "جسم كامل", en: "Full body" },
};
export const SKILLS: Labels = {
  PULL_UPS: { ar: "العقلة", en: "Pull-ups" },
  MUSCLE_UP: { ar: "الماصل أب", en: "Muscle-up" },
  PLANCHE: { ar: "البلانش", en: "Planche" },
  FRONT_LEVER: { ar: "الفرونت ليفر", en: "Front lever" },
  HANDSTAND: { ar: "الهاند ستاند", en: "Handstand" },
  DIPS_PUSHUPS: { ar: "المتوازي والضغط", en: "Dips & push-ups" },
  FUNDAMENTALS: { ar: "الأساسيات", en: "Fundamentals" },
};
export const STATUSES: Labels = {
  PENDING: { ar: "بانتظار الدفع", en: "Awaiting payment" },
  PAID: { ar: "مدفوع", en: "Paid" },
  ACTIVE: { ar: "مفعّل", en: "Active" },
  EXPIRED: { ar: "منتهي", en: "Expired" },
};
export const PAYMENT_METHODS: Labels = {
  WHATSAPP: { ar: "الاتفاق على واتساب", en: "Arrange on WhatsApp" },
  INSTAPAY: { ar: "إنستا باي", en: "InstaPay" },
  PAYMOB: { ar: "بطاقة (Paymob)", en: "Card (Paymob)" },
  FAWRY: { ar: "فوري", en: "Fawry" },
};

/** Falls back to the stored value, so an unknown key is still readable. */
export const label = (labels: Labels, key: string, lang: Locale): string =>
  labels[key]?.[lang] ?? key.replace(/_/g, " ");

export function whatsappLink(number: string, message?: string): string {
  const base = `https://wa.me/${number.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
