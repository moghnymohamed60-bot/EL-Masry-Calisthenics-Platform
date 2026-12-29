import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Send } from "lucide-react";
import type { EmailLogEntry } from "../../../../shared/types";
import { Button, Notice } from "../../components/ui/form";
import { api } from "../../lib/api";
import { num } from "../../lib/format";
import { Card, useAdmin } from "./admin";

const TYPES: Record<string, { ar: string; en: string }> = {
  SIGNUP_RECEIVED: { ar: "ترحيب بمتدرب جديد", en: "Welcome to a new client" },
  RENEWAL_RECEIVED: { ar: "استلام طلب تجديد", en: "Renewal request received" },
  ADMIN_NEW_REQUEST: { ar: "إشعار لك بطلب جديد", en: "New request, sent to you" },
  PAYMENT_CONFIRMED: { ar: "تأكيد الدفع", en: "Payment confirmed" },
  SUBSCRIPTION_ACTIVATED: { ar: "تفعيل الاشتراك", en: "Subscription activated" },
  PLAN_PUBLISHED: { ar: "جدول جديد", en: "New weekly plan" },
  EXPIRY_REMINDER: { ar: "تذكير باقتراب نهاية الاشتراك", en: "Subscription ending soon" },
  SUBSCRIPTION_EXPIRED: { ar: "انتهاء الاشتراك", en: "Subscription ended" },
  PASSWORD_RESET: { ar: "رابط تعيين كلمة المرور", en: "Password reset link" },
  PASSWORD_CHANGED: { ar: "تم تغيير كلمة المرور", en: "Password changed" },
  EMAIL_CHANGED: { ar: "تم تغيير البريد الإلكتروني", en: "Email address changed" },
  TEST: { ar: "رسالة تجريبية", en: "Test email" },
};

const STATUS = {
  PENDING: { ar: "في الانتظار", en: "Waiting" },
  SENDING: { ar: "جاري الإرسال", en: "Sending" },
  SENT: { ar: "أُرسلت", en: "Sent" },
  FAILED: { ar: "فشلت", en: "Failed" },
};

export function EmailsTab() {
  const { tx, lang, run, busy } = useAdmin();
  const [data, setData] = useState<{ configured: boolean; from?: string; emails: EmailLogEntry[] } | null>(null);

  const load = useCallback(async () => setData(await api.admin.emails()), []);
  useEffect(() => {
    void run(load, "");
  }, []);

  const when = (iso: string) =>
    new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

  if (!data) return <p role="status">{tx("جاري التحميل...", "Loading...")}</p>;
  return (
    <Card
      title={tx("البريد الإلكتروني التلقائي", "Automatic email")}
      actions={
        <>
          <Button look="light" disabled={busy} onClick={() => run(load, tx("تم التحديث.", "Refreshed."))}>
            <RefreshCw className="w-4 h-4" />
            {tx("تحديث", "Refresh")}
          </Button>
          <Button
            disabled={busy || !data.configured}
            onClick={() => run(() => api.admin.testEmail(), tx("أُرسلت رسالة تجريبية إلى بريدك.", "A test email was sent to your address."))}
          >
            <Send className="w-4 h-4" />
            {tx("إرسال رسالة تجريبية", "Send a test email")}
          </Button>
        </>
      }
    >
      {data.configured ? (
        <Notice kind="success">
          {tx("خدمة البريد مضبوطة. المرسل: ", "Email is set up. Sender: ")}
          <bdi>{data.from}</bdi>
        </Notice>
      ) : (
        <Notice kind="info">
          {tx(
            "خدمة البريد غير مضبوطة بعد. تُحفظ الرسائل هنا وتُرسل بعد إضافة إعدادات SMTP على الخادم.",
            "Email is not set up yet. Messages are kept here and go out once the SMTP settings are added on the server."
          )}
        </Notice>
      )}
      {data.emails.length === 0 ? (
        <p className="text-sm">{tx("لا توجد رسائل بعد.", "No emails yet.")}</p>
      ) : (
        <ul className="divide-y-2 divide-brand-grey">
          {data.emails.map((email) => (
            <li key={email.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 basis-64 grow">
                <p className="font-black text-sm">{TYPES[email.type]?.[lang] ?? email.subject}</p>
                <p className="text-xs text-brand-black/75 break-all">
                  <bdi>{email.toEmail}</bdi> · {when(email.sentAt ?? email.createdAt)}
                </p>
                {email.lastError && (
                  <p dir="ltr" className="text-xs text-red-700 break-words">
                    {email.lastError}
                  </p>
                )}
              </div>
              <span className="text-xs font-black">
                {STATUS[email.status][lang]}
                {email.attempts > 1 && ` (${tx(`${num(email.attempts, lang)} محاولات`, `${email.attempts} attempts`)})`}
              </span>
              {email.status === "FAILED" && (
                <Button
                  look="light"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await api.admin.retryEmail(email.id);
                      await load();
                    }, tx("ستُرسل الرسالة مرة أخرى.", "The email will be sent again."))
                  }
                >
                  {tx("إعادة المحاولة", "Try again")}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
