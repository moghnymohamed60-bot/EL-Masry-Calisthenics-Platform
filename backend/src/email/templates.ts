/**
 * Every email the platform sends, in Arabic and English. Values are escaped
 * here, so callers pass plain text. Each message has an HTML and a text body.
 */
import type { Locale } from "../../../shared/types";

export type EmailType =
  | "SIGNUP_RECEIVED"
  | "RENEWAL_RECEIVED"
  | "ADMIN_NEW_REQUEST"
  | "PAYMENT_CONFIRMED"
  | "SUBSCRIPTION_ACTIVATED"
  | "PLAN_PUBLISHED"
  | "EXPIRY_REMINDER"
  | "SUBSCRIPTION_EXPIRED"
  | "PASSWORD_RESET"
  | "PASSWORD_CHANGED"
  | "EMAIL_CHANGED"
  | "TEST";

export interface EmailData {
  SIGNUP_RECEIVED: { name: string; plan: string; amount: string };
  RENEWAL_RECEIVED: { name: string; plan: string; amount: string };
  ADMIN_NEW_REQUEST: {
    renewal: boolean;
    name: string;
    phone: string;
    email: string;
    level: string;
    plan: string;
    amount: string;
    payment: string;
    goal: string;
    injuries: string;
  };
  PAYMENT_CONFIRMED: { name: string; plan: string; amount: string };
  SUBSCRIPTION_ACTIVATED: { name: string; plan: string; start: Date; end: Date };
  PLAN_PUBLISHED: { name: string; title: string; week: number };
  EXPIRY_REMINDER: { name: string; days: number; end: Date };
  SUBSCRIPTION_EXPIRED: { name: string; end: Date };
  PASSWORD_RESET: { name: string; url: string; minutes: number };
  PASSWORD_CHANGED: { name: string };
  EMAIL_CHANGED: { name: string; newEmail: string };
  TEST: Record<string, never>;
}

interface Copy {
  subject: string;
  heading: string;
  paragraphs: string[];
  rows?: [string, string][];
  button?: { label: string; url: string };
  footnote?: string;
}

interface Context {
  appUrl: string;
  whatsappUrl: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Line breaks in a subject could add headers, so they are flattened. */
const oneLine = (value: string) => value.replace(/\s+/g, " ").trim();

const formatDate = (date: Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "long",
    timeZone: "Africa/Cairo",
  }).format(date);

function arabicDays(days: number): string {
  if (days === 1) return "يوم واحد";
  if (days === 2) return "يومين";
  return days <= 10 ? `${days} أيام` : `${days} يوماً`;
}

type Builder<T extends EmailType> = (data: EmailData[T], ctx: Context) => Copy;

const templates: { [T in EmailType]: Record<Locale, Builder<T>> } = {
  SIGNUP_RECEIVED: {
    ar: (d, ctx) => ({
      subject: "استلمنا طلب اشتراكك في برنامج الكابتن المصري",
      heading: `أهلاً ${d.name}، حسابك جاهز`,
      paragraphs: [
        "استلمنا طلب اشتراكك. الخطوة التالية هي تأكيد الدفع مع الكابتن المصري على واتساب، وبعدها يتم تفعيل اشتراكك ويبدأ حساب المدة من يوم التفعيل.",
        "يمكنك الدخول إلى حسابك في أي وقت بالبريد الإلكتروني وكلمة المرور التي اخترتها.",
      ],
      rows: [["الباقة", d.plan], ["المبلغ", d.amount]],
      button: { label: "تأكيد الدفع على واتساب", url: ctx.whatsappUrl },
    }),
    en: (d, ctx) => ({
      subject: "We received your coaching request",
      heading: `Welcome ${d.name}, your account is ready`,
      paragraphs: [
        "We received your subscription request. The next step is to confirm payment with Coach EL Masry on WhatsApp. Your plan is activated after that, and its duration counts from the activation day.",
        "You can sign in any time with your email address and the password you chose.",
      ],
      rows: [["Plan", d.plan], ["Amount", d.amount]],
      button: { label: "Confirm payment on WhatsApp", url: ctx.whatsappUrl },
    }),
  },
  RENEWAL_RECEIVED: {
    ar: (d, ctx) => ({
      subject: "استلمنا طلب تجديد اشتراكك",
      heading: `شكراً لاستمرارك معنا يا ${d.name}`,
      paragraphs: [
        "استلمنا طلب التجديد. أكّد الدفع مع الكابتن المصري على واتساب ليتم تفعيله. إذا كان اشتراكك الحالي ما زال سارياً، تبدأ المدة الجديدة بعد انتهائه مباشرة.",
      ],
      rows: [["الباقة", d.plan], ["المبلغ", d.amount]],
      button: { label: "تأكيد الدفع على واتساب", url: ctx.whatsappUrl },
    }),
    en: (d, ctx) => ({
      subject: "We received your renewal request",
      heading: `Thanks for staying with us, ${d.name}`,
      paragraphs: [
        "We received your renewal request. Confirm payment with Coach EL Masry on WhatsApp to have it activated. If your current subscription is still running, the new period starts right after it ends.",
      ],
      rows: [["Plan", d.plan], ["Amount", d.amount]],
      button: { label: "Confirm payment on WhatsApp", url: ctx.whatsappUrl },
    }),
  },
  ADMIN_NEW_REQUEST: {
    ar: (d, ctx) => ({
      subject: `${d.renewal ? "طلب تجديد" : "طلب اشتراك جديد"}: ${d.name} (${d.plan})`,
      heading: d.renewal ? "طلب تجديد جديد" : "طلب اشتراك جديد",
      paragraphs: ["راجع الطلب وفعّله من لوحة التحكم بعد تأكيد الدفع."],
      rows: [
        ["الاسم", d.name],
        ["الهاتف", d.phone],
        ["البريد", d.email],
        ["المستوى", d.level],
        ["الباقة", d.plan],
        ["المبلغ", d.amount],
        ["وسيلة الدفع", d.payment],
        ["الهدف", d.goal || "—"],
        ["إصابات أو ملاحظات", d.injuries || "—"],
      ],
      button: { label: "فتح لوحة التحكم", url: `${ctx.appUrl}/admin` },
    }),
    en: (d, ctx) => ({
      subject: `${d.renewal ? "Renewal request" : "New subscription request"}: ${d.name} (${d.plan})`,
      heading: d.renewal ? "New renewal request" : "New subscription request",
      paragraphs: ["Review the request and activate it from the dashboard once payment is confirmed."],
      rows: [
        ["Name", d.name],
        ["Phone", d.phone],
        ["Email", d.email],
        ["Level", d.level],
        ["Plan", d.plan],
        ["Amount", d.amount],
        ["Payment method", d.payment],
        ["Goal", d.goal || "—"],
        ["Injuries or notes", d.injuries || "—"],
      ],
      button: { label: "Open the dashboard", url: `${ctx.appUrl}/admin` },
    }),
  },
  PAYMENT_CONFIRMED: {
    ar: (d, ctx) => ({
      subject: "تم تأكيد استلام دفعتك",
      heading: `تم استلام الدفع يا ${d.name}`,
      paragraphs: ["وصلت دفعتك بنجاح. سيقوم الكابتن المصري بتفعيل اشتراكك وسنرسل لك رسالة بمجرد التفعيل."],
      rows: [["الباقة", d.plan], ["المبلغ", d.amount]],
      button: { label: "فتح حسابي", url: `${ctx.appUrl}/client` },
    }),
    en: (d, ctx) => ({
      subject: "Your payment is confirmed",
      heading: `Payment received, ${d.name}`,
      paragraphs: ["Your payment arrived. Coach EL Masry will activate your subscription, and we will email you as soon as it is live."],
      rows: [["Plan", d.plan], ["Amount", d.amount]],
      button: { label: "Open my account", url: `${ctx.appUrl}/client` },
    }),
  },
  SUBSCRIPTION_ACTIVATED: {
    ar: (d, ctx) => ({
      subject: "اشتراكك مفعّل الآن",
      heading: `جاهز للتمرين يا ${d.name}؟`,
      paragraphs: ["تم تفعيل اشتراكك. ستجد جدولك الأسبوعي ومكتبة التمارين داخل حسابك."],
      rows: [
        ["الباقة", d.plan],
        ["البداية", formatDate(d.start, "ar")],
        ["النهاية", formatDate(d.end, "ar")],
      ],
      button: { label: "عرض جدولي", url: `${ctx.appUrl}/client` },
    }),
    en: (d, ctx) => ({
      subject: "Your subscription is active",
      heading: `Ready to train, ${d.name}?`,
      paragraphs: ["Your subscription is now active. Your weekly schedule and the exercise library are in your account."],
      rows: [
        ["Plan", d.plan],
        ["Starts", formatDate(d.start, "en")],
        ["Ends", formatDate(d.end, "en")],
      ],
      button: { label: "See my schedule", url: `${ctx.appUrl}/client` },
    }),
  },
  PLAN_PUBLISHED: {
    ar: (d, ctx) => ({
      subject: `جدولك التدريبي جاهز: الأسبوع ${d.week}`,
      heading: `جدولك محدّث يا ${d.name}`,
      paragraphs: ["نشر الكابتن المصري جدولك التدريبي في حسابك. ستجد فيه الأيام والمجموعات والعدات وفيديوهات الشرح."],
      rows: [["البرنامج", d.title], ["الأسبوع", String(d.week)]],
      button: { label: "عرض الجدول", url: `${ctx.appUrl}/client` },
    }),
    en: (d, ctx) => ({
      subject: `Your training plan is ready: week ${d.week}`,
      heading: `Your schedule is up to date, ${d.name}`,
      paragraphs: ["Coach EL Masry published your training plan. It has your days, sets, reps and form videos."],
      rows: [["Program", d.title], ["Week", String(d.week)]],
      button: { label: "See the plan", url: `${ctx.appUrl}/client` },
    }),
  },
  EXPIRY_REMINDER: {
    ar: (d, ctx) => ({
      subject: `اشتراكك ينتهي خلال ${arabicDays(d.days)}`,
      heading: `متبقي ${arabicDays(d.days)} على نهاية اشتراكك`,
      paragraphs: [
        `أهلاً ${d.name}، ينتهي اشتراكك يوم ${formatDate(d.end, "ar")}. جدد الآن حتى لا يتوقف جدولك، والمدة الجديدة تبدأ بعد انتهاء الحالية فلن تخسر أي يوم.`,
      ],
      button: { label: "تجديد الاشتراك", url: `${ctx.appUrl}/client?tab=subscription` },
    }),
    en: (d, ctx) => ({
      subject: `Your subscription ends in ${d.days} ${d.days === 1 ? "day" : "days"}`,
      heading: `${d.days} ${d.days === 1 ? "day" : "days"} left on your subscription`,
      paragraphs: [
        `Hi ${d.name}, your subscription ends on ${formatDate(d.end, "en")}. Renew now to keep your schedule going. The new period starts when the current one ends, so you do not lose any days.`,
      ],
      button: { label: "Renew my plan", url: `${ctx.appUrl}/client?tab=subscription` },
    }),
  },
  SUBSCRIPTION_EXPIRED: {
    ar: (d, ctx) => ({
      subject: "انتهى اشتراكك",
      heading: `انتهى اشتراكك يا ${d.name}`,
      paragraphs: [
        `انتهى اشتراكك يوم ${formatDate(d.end, "ar")}. حسابك وبياناتك محفوظة، ويمكنك التجديد في أي وقت لتكمل من حيث توقفت.`,
      ],
      button: { label: "تجديد الاشتراك", url: `${ctx.appUrl}/client?tab=subscription` },
    }),
    en: (d, ctx) => ({
      subject: "Your subscription has ended",
      heading: `Your subscription has ended, ${d.name}`,
      paragraphs: [
        `Your subscription ended on ${formatDate(d.end, "en")}. Your account and your data are kept, so you can renew any time and pick up where you left off.`,
      ],
      button: { label: "Renew my plan", url: `${ctx.appUrl}/client?tab=subscription` },
    }),
  },
  PASSWORD_RESET: {
    ar: (d) => ({
      subject: "إعادة تعيين كلمة المرور",
      heading: `أهلاً ${d.name}`,
      paragraphs: ["وصلنا طلب لإعادة تعيين كلمة مرور حسابك. اضغط على الزر لاختيار كلمة مرور جديدة."],
      button: { label: "اختيار كلمة مرور جديدة", url: d.url },
      footnote: `الرابط صالح لمدة ${d.minutes} دقيقة ولمرة واحدة فقط. إذا لم تطلب ذلك، تجاهل هذه الرسالة ولن يتغير شيء.`,
    }),
    en: (d) => ({
      subject: "Reset your password",
      heading: `Hi ${d.name}`,
      paragraphs: ["We received a request to reset your account password. Use the button to choose a new one."],
      button: { label: "Choose a new password", url: d.url },
      footnote: `The link works once and expires in ${d.minutes} minutes. If you did not ask for this, ignore this email and nothing will change.`,
    }),
  },
  PASSWORD_CHANGED: {
    ar: (d, ctx) => ({
      subject: "تم تغيير كلمة المرور",
      heading: `أهلاً ${d.name}`,
      paragraphs: ["تم تغيير كلمة مرور حسابك وتسجيل الخروج من كل الأجهزة الأخرى. إذا لم تكن أنت، أعد تعيين كلمة المرور فوراً."],
      button: { label: "إعادة تعيين كلمة المرور", url: `${ctx.appUrl}/forgot-password` },
    }),
    en: (d, ctx) => ({
      subject: "Your password was changed",
      heading: `Hi ${d.name}`,
      paragraphs: ["Your account password was changed and all other devices were signed out. If this was not you, reset your password right away."],
      button: { label: "Reset my password", url: `${ctx.appUrl}/forgot-password` },
    }),
  },
  EMAIL_CHANGED: {
    ar: (d, ctx) => ({
      subject: "تم تغيير البريد الإلكتروني لحسابك",
      heading: `أهلاً ${d.name}`,
      paragraphs: [
        `أصبح البريد الإلكتروني لحسابك ${d.newEmail}، ولن تصل رسائل الحساب إلى هذا العنوان بعد الآن. إذا لم تكن أنت، تواصل مع الكابتن فوراً.`,
      ],
      button: { label: "التواصل على واتساب", url: ctx.whatsappUrl },
    }),
    en: (d, ctx) => ({
      subject: "Your account email was changed",
      heading: `Hi ${d.name}`,
      paragraphs: [
        `Your account now uses ${d.newEmail}, and account emails will no longer come to this address. If this was not you, contact the coach right away.`,
      ],
      button: { label: "Contact us on WhatsApp", url: ctx.whatsappUrl },
    }),
  },
  TEST: {
    ar: (_d, ctx) => ({
      subject: "رسالة تجريبية من منصة المصري",
      heading: "البريد الإلكتروني يعمل",
      paragraphs: ["وصول هذه الرسالة يعني أن إعدادات الإرسال صحيحة."],
      button: { label: "فتح لوحة التحكم", url: `${ctx.appUrl}/admin` },
    }),
    en: (_d, ctx) => ({
      subject: "Test email from EL Masry Calisthenics",
      heading: "Email delivery works",
      paragraphs: ["Receiving this message means your sending settings are correct."],
      button: { label: "Open the dashboard", url: `${ctx.appUrl}/admin` },
    }),
  },
};

export function renderEmail<T extends EmailType>(
  type: T,
  locale: Locale,
  data: EmailData[T],
  ctx: Context
): RenderedEmail {
  const copy = (templates[type][locale] as Builder<T>)(data, ctx);
  const rtl = locale === "ar";
  const side = rtl ? "right" : "left";
  const font = "font-family:Tahoma,Arial,Helvetica,sans-serif";
  const brand = rtl ? "المصري كاليستنكس" : "EL MASRY CALISTHENICS";
  const reason = rtl
    ? "وصلتك هذه الرسالة لأن لديك حساباً على موقع المصري كاليستنكس."
    : "You received this email because you have an account with EL Masry Calisthenics.";

  const paragraph = (value: string, style = "font-size:16px;line-height:1.7;color:#1f2937") =>
    `<p style="margin:0 0 16px;${style};${font};text-align:${side}">${escapeHtml(value)}</p>`;
  const rows = (copy.rows ?? [])
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:14px;${font};text-align:${side};vertical-align:top">${escapeHtml(label)}</td>` +
        `<td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#0a0a0a;font-size:14px;font-weight:bold;${font};text-align:${side};word-break:break-word"><bdi>${escapeHtml(value)}</bdi></td></tr>`
    )
    .join("");
  const button = copy.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="background:#1E6BFF;border-radius:10px">` +
      `<a href="${escapeHtml(copy.button.url)}" style="display:inline-block;padding:14px 26px;color:#ffffff;text-decoration:none;font-size:16px;font-weight:bold;${font}">${escapeHtml(copy.button.label)}</a></td></tr></table>`
    : "";

  const html =
    `<!DOCTYPE html><html lang="${locale}" dir="${rtl ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(oneLine(copy.subject))}</title></head>` +
    `<body style="margin:0;padding:0;background:#f3f4f6"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${rtl ? "rtl" : "ltr"}"><tr><td align="center" style="padding:24px 12px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">` +
    `<tr><td style="background:#0a0a0a;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold;${font};text-align:${side}">${brand}</td></tr>` +
    `<tr><td style="padding:28px"><h1 style="margin:0 0 16px;font-size:22px;line-height:1.4;color:#0a0a0a;${font};text-align:${side}">${escapeHtml(copy.heading)}</h1>` +
    copy.paragraphs.map((p) => paragraph(p)).join("") +
    (rows ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-top:1px solid #e5e7eb">${rows}</table>` : "") +
    button +
    (copy.footnote ? paragraph(copy.footnote, "font-size:13px;line-height:1.6;color:#6b7280") : "") +
    `</td></tr><tr><td style="padding:18px 28px;background:#f9fafb">${paragraph(reason, "font-size:12px;line-height:1.6;color:#6b7280").replace("0 0 16px", "0")}</td></tr>` +
    `</table></td></tr></table></body></html>`;

  const text = [
    copy.heading,
    ...copy.paragraphs,
    copy.rows?.map(([label, value]) => `${label}: ${value}`).join("\n"),
    copy.button && `${copy.button.label}:\n${copy.button.url}`,
    copy.footnote,
    `--\n${brand}\n${reason}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: oneLine(copy.subject).slice(0, 250), html, text };
}
