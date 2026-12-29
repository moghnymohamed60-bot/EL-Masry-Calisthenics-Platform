import { useState } from "react";
import { MessageCircle, Send, Sparkles, Video } from "lucide-react";
import type { User } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { label, LEVELS, num, whatsappLink } from "../../lib/format";
import { Input, Select, TextArea } from "../ui/form";

export function CoachTab({ user }: { user: User }) {
  const { lang, siteConfig } = useApp();
  const ar = lang === "ar";
  const [weight, setWeight] = useState(user.weightKg ? String(user.weightKg) : "");
  const [days, setDays] = useState("4");
  const [video, setVideo] = useState("");
  const [notes, setNotes] = useState("");
  const link = (message: string) => whatsappLink(siteConfig.contact.whatsappNumber, message);

  const report = (
    ar
      ? [
          "مرحباً كابتن المصري 💪",
          `تقرير الأسبوع للمتدرب: ${user.name}`,
          `• المستوى: ${label(LEVELS, user.level, lang)}`,
          weight && `• الوزن: ${weight} كجم`,
          `• أيام التمرين المنجزة: ${days}`,
          video && `• فيديو الأداء: ${video}`,
          notes && `• ملاحظات: ${notes}`,
        ]
      : [
          "Hello Coach EL Masry 💪",
          `Weekly report for: ${user.name}`,
          `• Level: ${label(LEVELS, user.level, lang)}`,
          weight && `• Weight: ${weight} kg`,
          `• Training days completed: ${days}`,
          video && `• Form video: ${video}`,
          notes && `• Notes: ${notes}`,
        ]
  )
    .filter(Boolean)
    .join("\n");

  const shortcuts = [
    {
      icon: MessageCircle,
      title: ar ? "محادثة مباشرة مع الكابتن" : "Chat with the coach",
      message: ar ? `مرحباً كابتن المصري، أنا ${user.name}، لدي استفسار:` : `Hello Coach, this is ${user.name}. I have a question:`,
    },
    {
      icon: Video,
      title: ar ? "إرسال فيديو لتصحيح الأداء" : "Send a video for form correction",
      message: ar ? `مرحباً كابتن المصري، أنا ${user.name}، أرسل لك فيديو لمراجعة الأداء:` : `Hello Coach, this is ${user.name}. Here is a video for form review:`,
    },
    {
      icon: Sparkles,
      title: ar ? "طلب تعديل في الجدول" : "Ask for a change to my schedule",
      message: ar ? `مرحباً كابتن المصري، أنا ${user.name}، أرغب في تعديل جدولي:` : `Hello Coach, this is ${user.name}. I would like to change my schedule:`,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-7 rounded-3xl border-2 border-brand-black bg-white p-4 sm:p-8 space-y-5">
        <h2 className="text-xl sm:text-2xl font-black">{ar ? "تقرير الأسبوع" : "Weekly report"}</h2>
        <div className="grid grid-cols-2 gap-4">
          <Input label={ar ? "الوزن الحالي (كجم)" : "Current weight (kg)"} type="number" min={30} max={250} step="any" value={weight} onChange={setWeight} />
          <Select
            label={ar ? "أيام التمرين هذا الأسبوع" : "Training days this week"}
            value={days}
            onChange={setDays}
            options={["0", "1", "2", "3", "4", "5", "6", "7"].map((d) => ({ value: d, label: num(d, lang) }))}
          />
        </div>
        <Input label={ar ? "رابط فيديو الأداء (اختياري)" : "Form video link (optional)"} type="url" dir="ltr" value={video} onChange={setVideo} />
        <TextArea
          label={ar ? "ملاحظاتك أو أي ألم في المفاصل" : "Your notes, or any joint pain"}
          value={notes}
          onChange={setNotes}
        />
        <a
          href={link(report)}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-brand-navy text-white font-black text-sm flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" />
          <span>{ar ? "إرسال التقرير على واتساب" : "Send the report on WhatsApp"}</span>
        </a>
      </section>

      <section className="lg:col-span-5 rounded-3xl border-2 border-brand-blue bg-brand-black text-white p-4 sm:p-8 space-y-5">
        <div className="flex items-center gap-4">
          <img src="/images/coach/image7.jpeg" alt="" className="w-20 h-20 rounded-2xl object-cover object-top border-2 border-brand-blue" />
          <div>
            <h2 className="text-xl font-black">{ar ? "الكابتن المصري" : "Captain EL Masry"}</h2>
            <p className="text-xs text-brand-grey">{ar ? "متابعة شخصية وتصحيح للأداء" : "Personal follow-up and form correction"}</p>
          </div>
        </div>
        {shortcuts.map(({ icon: Icon, title, message }) => (
          <a
            key={title}
            href={link(message)}
            target="_blank"
            rel="noopener noreferrer"
            className="p-4 rounded-2xl bg-brand-navy hover:bg-blue-600 border border-white/15 text-sm font-black flex items-center gap-3"
          >
            <Icon className="w-5 h-5 shrink-0" />
            <span>{title}</span>
          </a>
        ))}
      </section>
    </div>
  );
}
