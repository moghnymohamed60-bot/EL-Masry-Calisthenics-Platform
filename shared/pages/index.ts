/** Titles and descriptions of every page, used by the server for the first load and by the site after it. */
import type { Locale } from "../types";

export interface PageMeta {
  title: Record<Locale, string>;
  /** Pages without a description are private and stay out of search results. */
  description?: string;
}

const BRAND = "EL Masry Calisthenics";
const title = (ar: string, en: string) => ({ ar: `${ar} | ${BRAND}`, en: `${en} | ${BRAND}` });

export const PAGES: Record<string, PageMeta> = {
  "/": {
    title: title("الكابتن المصري: تدريب كاليستنكس أونلاين", "Online calisthenics coaching"),
    description:
      "تدريب كاليستنكس أونلاين مع البطل الكابتن المصري: برنامج أسبوعي على مستواك، مكتبة فيديوهات، اختبار مستوى ومتابعة على واتساب.",
  },
  "/pricing": {
    title: title("الباقات والأسعار", "Plans and pricing"),
    description: "اختر باقة التدريب المناسبة لك مع الكابتن المصري واعرف السعر بعملة بلدك.",
  },
  "/exercises": {
    title: title("مكتبة التمارين", "Exercise library"),
    description:
      "فيديوهات شرح تمارين الكاليستنكس من العقلة والماصل أب إلى البلانش والفرونت ليفر، مع نصائح الأداء الصحيح.",
  },
  "/login": { title: title("تسجيل الدخول", "Sign in") },
  "/client": { title: title("حسابي", "My account") },
  "/admin": { title: title("لوحة التحكم", "Dashboard") },
  "/forgot-password": { title: title("نسيت كلمة المرور", "Forgot password") },
  "/reset-password": { title: title("كلمة مرور جديدة", "New password") },
};

export const NOT_FOUND_PAGE: PageMeta = { title: title("الصفحة غير موجودة", "Page not found") };
