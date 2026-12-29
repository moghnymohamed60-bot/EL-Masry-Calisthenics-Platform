import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Download, Eye, MessageCircle, Trash2 } from "lucide-react";
import type { AthleteLevel, Subscription } from "../../../../shared/types";
import { Button, Input, Select, TextArea } from "../../components/ui/form";
import { api } from "../../lib/api";
import { formatDate, label, LEVELS, num, PAYMENT_METHODS, STATUSES, whatsappLink } from "../../lib/format";
import { Card, useAdmin, useLevelOptions } from "./admin";

export function SubscriptionsTab() {
  const { tx, lang, subscriptions } = useAdmin();
  const levels = useLevelOptions();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");

  const query = search.trim().toLowerCase();
  const shown = subscriptions.filter(
    (s) =>
      (!status || s.status === status) &&
      (!level || s.assessedLevel === level) &&
      [s.clientName, s.clientPhone, s.clientEmail, s.goal ?? ""].some((v) => v.toLowerCase().includes(query))
  );

  return (
    <Card
      title={tx(`الاشتراكات (${num(shown.length, lang)})`, `Subscriptions (${shown.length})`)}
      actions={
        <a
          href="/api/admin/subscriptions/export"
          download
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-brand-grey-mid hover:bg-brand-grey text-sm font-black"
        >
          <Download className="w-4 h-4" />
          {tx("تصدير Excel (CSV)", "Export for Excel (CSV)")}
        </a>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input label={tx("بحث بالاسم أو الهاتف أو البريد", "Search name, phone or email")} type="search" value={search} onChange={setSearch} />
        <Select
          label={tx("الحالة", "Status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: tx("كل الحالات", "All statuses") },
            ...Object.keys(STATUSES).map((value) => ({ value, label: label(STATUSES, value, lang) })),
          ]}
        />
        <Select label={tx("المستوى", "Level")} value={level} onChange={setLevel} options={[{ value: "", label: tx("كل المستويات", "All levels") }, ...levels]} />
      </div>
      {shown.length === 0 && <p className="text-sm">{tx("لا توجد اشتراكات مطابقة.", "No matching subscriptions.")}</p>}
      <ul className="space-y-4">
        {shown.map((sub) => (
          <SubscriptionRow key={sub.id} sub={sub} />
        ))}
      </ul>
    </Card>
  );
}

function SubscriptionRow({ sub }: { sub: Subscription }) {
  const { tx, lang, run, busy, setSubscriptions, openPlanFor } = useAdmin();
  const levels = useLevelOptions();
  const [notes, setNotes] = useState(sub.notes ?? "");

  const update = (updates: object, message: string) =>
    run(async () => {
      const { subscription } = await api.admin.updateSubscription(sub.id, updates);
      setSubscriptions((all) => all.map((s) => (s.id === sub.id ? subscription : s)));
    }, message);

  const facts = [
    [tx("العمر", "Age"), sub.age],
    [tx("الطول (سم)", "Height (cm)"), sub.heightCm],
    [tx("الوزن (كجم)", "Weight (kg)"), sub.weightKg],
    [tx("نقاط الاختبار", "Quiz score"), sub.quizScore],
    [tx("الهدف", "Goal"), sub.goal],
    [tx("إصابات", "Injuries"), sub.injuries],
    [tx("تاريخ الدفع", "Paid on"), sub.paidAt && formatDate(sub.paidAt, lang)],
  ].filter(([, value]) => value !== undefined && value !== "");

  return (
    <li className="rounded-2xl border-2 border-brand-grey-mid p-4 space-y-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-black text-base break-words">{sub.clientName}</h3>
          <p className="text-xs text-brand-black/75 break-all" dir="auto">
            {sub.clientEmail}
          </p>
          <p className="text-xs text-brand-black/75">
            <bdi dir="ltr">{sub.clientPhone}</bdi>
          </p>
        </div>
        <div className="text-sm">
          <p className="font-black">
            {tx(sub.planLabelAr, sub.planLabelEn)}
            {sub.kind === "RENEWAL" && ` (${tx("تجديد", "renewal")})`}
          </p>
          <p>
            {num(sub.displayedAmount, lang)} {sub.currencyCode} · {label(PAYMENT_METHODS, sub.paymentMethod, lang)}
          </p>
          <p className="text-xs text-brand-black/75">
            {sub.startDate
              ? `${formatDate(sub.startDate, lang)} - ${formatDate(sub.endDate, lang)}`
              : `${tx("طُلب في", "Requested")} ${formatDate(sub.createdAt, lang)}`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-end">
        <Select
          label={tx("حالة الاشتراك", "Subscription status")}
          value={sub.status}
          disabled={busy}
          onChange={(status) => update({ status }, tx("تم تحديث الحالة.", "Status updated."))}
          options={Object.keys(STATUSES).map((value) => ({ value, label: label(STATUSES, value, lang) }))}
        />
        <Select
          label={tx("مستوى المتدرب", "Client level")}
          value={sub.assessedLevel}
          disabled={busy}
          onChange={(level) => update({ assessedLevel: level as AthleteLevel }, tx("تم تحديث المستوى.", "Level updated."))}
          options={levels}
        />
        {sub.endDate && (
          <Button look="light" disabled={busy} onClick={() => update({ extendDays: 30 }, tx("تمت إضافة ٣٠ يوماً.", "30 days added."))}>
            {tx("إضافة ٣٠ يوماً", "Add 30 days")}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href={whatsappLink(
            sub.clientPhone,
            tx(`مرحباً ${sub.clientName}، معك الكابتن المصري بخصوص اشتراكك التدريبي.`, `Hello ${sub.clientName}, this is Coach EL Masry about your training subscription.`)
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-brand-grey-mid hover:bg-brand-grey text-sm font-black"
        >
          <MessageCircle className="w-4 h-4" />
          {tx("واتساب", "WhatsApp")}
        </a>
        {sub.userId && (
          <>
            <Button look="light" onClick={() => openPlanFor(sub.id)}>
              <Calendar className="w-4 h-4" />
              {tx("الجدول الأسبوعي", "Weekly plan")}
            </Button>
            <Link
              to={`/client?client=${encodeURIComponent(sub.userId)}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-brand-grey-mid hover:bg-brand-grey text-sm font-black"
            >
              <Eye className="w-4 h-4" />
              {tx("عرض الحساب", "View account")}
            </Link>
          </>
        )}
        <Button
          look="danger"
          disabled={busy}
          onClick={() => {
            const question = tx(
              `حذف اشتراك ${sub.clientName} نهائياً؟ يبقى حساب المتدرب موجوداً.`,
              `Permanently delete this subscription of ${sub.clientName}? The client's account stays.`
            );
            if (window.confirm(question)) {
              void run(async () => {
                await api.admin.deleteSubscription(sub.id);
                setSubscriptions((all) => all.filter((s) => s.id !== sub.id));
              }, tx("تم حذف الاشتراك.", "Subscription deleted."));
            }
          }}
        >
          <Trash2 className="w-4 h-4" />
          {tx("حذف", "Delete")}
        </Button>
      </div>

      <details>
        <summary className="cursor-pointer text-sm font-black text-blue-700">{tx("التفاصيل والملاحظات", "Details and notes")}</summary>
        <div className="pt-4 space-y-4">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            {facts.map(([name, value]) => (
              <div key={name}>
                <dt className="text-xs text-brand-black/70">{name}</dt>
                <dd className="font-bold break-words">{typeof value === "number" ? num(value, lang) : value}</dd>
              </div>
            ))}
          </dl>
          <TextArea
            label={tx("ملاحظات خاصة (لا يراها المتدرب)", "Private notes (the client never sees these)")}
            maxLength={2000}
            value={notes}
            onChange={setNotes}
          />
          <Button look="dark" disabled={busy} onClick={() => update({ notes }, tx("تم حفظ الملاحظات.", "Notes saved."))}>
            {tx("حفظ الملاحظات", "Save notes")}
          </Button>
        </div>
      </details>
    </li>
  );
}
