import React, { useState } from "react";
import type { SiteContent } from "../../../../shared/types";
import { Button } from "../../components/ui/form";
import { label, LEVELS } from "../../lib/format";
import { Card, CollectionEditor, type Field, Fields, FormButtons, newId, pair, useAdmin, useLevelOptions } from "./admin";

const SECTIONS = [
  { id: "texts", ar: "النصوص والتواصل", en: "Texts and contact" },
  { id: "transformations", ar: "نتائج المتدربين", en: "Transformations" },
  { id: "testimonials", ar: "آراء المتدربين", en: "Reviews" },
  { id: "achievements", ar: "البطولات", en: "Championships" },
  { id: "story", ar: "الأرقام والمسيرة", en: "Numbers and journey" },
  { id: "help", ar: "الخطوات والأسئلة", en: "Steps and FAQ" },
] as const;

const HERO: Field[] = [
  ...pair("badge", "السطر العلوي", "Line above the title", { optional: true }),
  ...pair("title", "العنوان الرئيسي", "Main title"),
  ...pair("subtitle", "النص تحت العنوان", "Text under the title", { type: "area" }),
  ...pair("ctaPrimary", "زر البدء", "Start button"),
  ...pair("ctaWhatsapp", "زر واتساب", "WhatsApp button"),
  { key: "heroImageUrl", ar: "صورة الواجهة", en: "Hero photo", type: "image" },
];
const ABOUT: Field[] = [
  ...pair("title", "العنوان", "Title"),
  ...pair("subtitle", "العنوان الفرعي", "Subtitle"),
  ...pair("story", "القصة", "Story", { type: "area" }),
  { key: "photoUrl", ar: "صورة القسم", en: "Section photo", type: "image" },
];
const CONTACT: Field[] = [
  { key: "whatsappNumber", ar: "رقم واتساب مع كود الدولة", en: "WhatsApp number with country code", type: "tel" },
  { key: "email", ar: "البريد الإلكتروني", en: "Email", type: "email", optional: true },
  { key: "instagramUrl", ar: "رابط إنستجرام", en: "Instagram link", type: "url", optional: true },
  { key: "tiktokUrl", ar: "رابط تيك توك", en: "TikTok link", type: "url", optional: true },
  { key: "youtubeUrl", ar: "رابط يوتيوب", en: "YouTube link", type: "url", optional: true },
];

export function ContentTab() {
  const { tx, lang, site, saveSite } = useAdmin();
  const [section, setSection] = useState<(typeof SECTIONS)[number]["id"]>("texts");
  const levels = useLevelOptions();
  const config = site.siteConfig;

  const save = (updates: Partial<SiteContent>) => saveSite({ siteConfig: { ...config, ...updates } });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <Button key={s.id} look={section === s.id ? "dark" : "light"} aria-pressed={section === s.id} onClick={() => setSection(s.id)}>
            {s[lang]}
          </Button>
        ))}
      </div>

      {section === "texts" && (
        <>
          <ObjectForm title={tx("واجهة الموقع", "Hero")} fields={HERO} value={config.hero} onSave={(hero) => save({ hero })} />
          <ObjectForm title={tx("عن الكابتن", "About the coach")} fields={ABOUT} value={config.about} onSave={(about) => save({ about })} />
          <ObjectForm title={tx("التواصل", "Contact")} fields={CONTACT} value={config.contact} onSave={(contact) => save({ contact })} />
        </>
      )}

      {section === "transformations" && (
        <CollectionEditor
          title={tx("نتائج المتدربين", "Transformations")}
          items={site.transformations}
          onSave={(transformations) => saveSite({ transformations })}
          image={(t) => t.afterPhoto}
          describe={(t) => ({
            title: `${tx(t.clientNameAr, t.clientNameEn)} (${label(LEVELS, t.levelAchieved, lang)})`,
            detail: tx(t.quoteAr, t.quoteEn),
          })}
          blank={() => ({
            id: newId("tr"),
            clientNameAr: "",
            clientNameEn: "",
            durationAr: "",
            durationEn: "",
            quoteAr: "",
            quoteEn: "",
            beforePhoto: "",
            afterPhoto: "",
            levelAchieved: "INTERMEDIATE",
            featured: true,
          })}
          fields={[
            ...pair("clientName", "اسم المتدرب", "Client name"),
            ...pair("duration", "المدة", "Time taken"),
            ...pair("quote", "كلام المتدرب", "In their words", { type: "area" }),
            { key: "beforePhoto", ar: "صورة البداية", en: "Before photo", type: "image" },
            { key: "afterPhoto", ar: "صورة النتيجة", en: "After photo", type: "image" },
            { key: "videoUrl", ar: "فيديو (اختياري)", en: "Video (optional)", type: "video", optional: true },
            { key: "levelAchieved", ar: "المستوى الذي وصل إليه", en: "Level reached", type: "select", options: levels },
            { key: "featured", ar: "عرض في الصفحة الرئيسية", en: "Show on the home page", type: "check" },
          ]}
        />
      )}

      {section === "testimonials" && (
        <CollectionEditor
          title={tx("آراء المتدربين", "Reviews")}
          items={config.testimonials}
          onSave={(testimonials) => save({ testimonials })}
          describe={(r) => ({ title: `${tx(r.nameAr, r.nameEn)} (${r.rating}/5)`, detail: tx(r.textAr, r.textEn) })}
          blank={() => ({ id: newId("test"), nameAr: "", nameEn: "", levelAr: "", levelEn: "", textAr: "", textEn: "", rating: 5 })}
          fields={[
            ...pair("name", "اسم المتدرب", "Client name"),
            ...pair("level", "وصف المستوى", "Level description"),
            ...pair("text", "نص الرأي", "Review", { type: "area" }),
            { key: "rating", ar: "التقييم من ٥", en: "Rating out of 5", type: "number", min: 1, max: 5 },
          ]}
        />
      )}

      {section === "achievements" && (
        <CollectionEditor
          title={tx("البطولات", "Championships")}
          items={config.achievements}
          onSave={(achievements) => save({ achievements })}
          describe={(a) => ({
            title: `${a.medal} ${tx(a.titleAr, a.titleEn)}`,
            detail: `${tx(a.rankAr, a.rankEn)} · ${tx(a.categoryAr, a.categoryEn)} · ${a.year}`,
          })}
          blank={() => ({
            id: newId("ach"),
            medal: "🥇",
            rankAr: "",
            rankEn: "",
            titleAr: "",
            titleEn: "",
            year: String(new Date().getFullYear()),
            categoryAr: "",
            categoryEn: "",
          })}
          fields={[
            {
              key: "medal",
              ar: "الميدالية",
              en: "Medal",
              type: "select",
              options: [
                { value: "🥇", label: tx("🥇 ذهبية", "🥇 Gold") },
                { value: "🥈", label: tx("🥈 فضية", "🥈 Silver") },
                { value: "🥉", label: tx("🥉 برونزية", "🥉 Bronze") },
                { value: "🏆", label: tx("🏆 كأس", "🏆 Trophy") },
                { value: "🏅", label: tx("🏅 وسام", "🏅 Medal") },
              ],
            },
            { key: "year", ar: "السنة", en: "Year", type: "ltr" },
            ...pair("title", "اسم البطولة", "Championship"),
            ...pair("rank", "الترتيب", "Rank"),
            ...pair("category", "الفئة", "Category"),
          ]}
        />
      )}

      {section === "story" && (
        <>
          <CollectionEditor
            title={tx("أرقام الكابتن", "Numbers")}
            items={config.about.stats}
            onSave={(stats) => save({ about: { ...config.about, stats } })}
            describe={(s) => ({ title: tx(s.valueAr, s.valueEn), detail: tx(s.labelAr, s.labelEn) })}
            blank={() => ({ valueAr: "", valueEn: "", labelAr: "", labelEn: "" })}
            fields={[...pair("value", "الرقم", "Number"), ...pair("label", "الوصف", "Label")]}
          />
          <CollectionEditor
            title={tx("مسيرة الكابتن", "Journey")}
            items={config.about.timeline}
            onSave={(timeline) => save({ about: { ...config.about, timeline } })}
            describe={(t) => ({ title: `${t.year} · ${tx(t.titleAr, t.titleEn)}`, detail: tx(t.descAr, t.descEn) })}
            blank={() => ({ year: String(new Date().getFullYear()), titleAr: "", titleEn: "", descAr: "", descEn: "" })}
            fields={[
              { key: "year", ar: "السنة", en: "Year", type: "ltr", wide: true },
              ...pair("title", "العنوان", "Title"),
              ...pair("desc", "الوصف", "Description", { type: "area" }),
            ]}
          />
        </>
      )}

      {section === "help" && (
        <>
          <CollectionEditor
            title={tx("كيف يعمل البرنامج", "How it works")}
            items={config.howItWorks}
            onSave={(howItWorks) => save({ howItWorks })}
            describe={(s) => ({ title: `${s.step} · ${tx(s.titleAr, s.titleEn)}`, detail: tx(s.descAr, s.descEn) })}
            blank={() => ({ step: String(config.howItWorks.length + 1).padStart(2, "0"), titleAr: "", titleEn: "", descAr: "", descEn: "" })}
            fields={[
              { key: "step", ar: "رقم الخطوة", en: "Step number", type: "ltr", wide: true },
              ...pair("title", "العنوان", "Title"),
              ...pair("desc", "الوصف", "Description", { type: "area" }),
            ]}
          />
          <CollectionEditor
            title={tx("الأسئلة الشائعة", "FAQ")}
            items={config.faqs}
            onSave={(faqs) => save({ faqs })}
            describe={(f) => ({ title: tx(f.qAr, f.qEn), detail: tx(f.aAr, f.aEn) })}
            blank={() => ({ qAr: "", qEn: "", aAr: "", aEn: "" })}
            fields={[...pair("q", "السؤال", "Question"), ...pair("a", "الإجابة", "Answer", { type: "area" })]}
          />
        </>
      )}
    </div>
  );
}

function ObjectForm<T extends object>({
  title,
  fields,
  value,
  onSave,
}: {
  title: string;
  fields: Field[];
  value: T;
  onSave: (value: T) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(value);
  return (
    <form
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        // Only this form's own fields, so that lists saved elsewhere are not undone.
        const own = Object.fromEntries(fields.map((f) => [f.key, (draft as Record<string, unknown>)[f.key]]));
        void onSave({ ...value, ...own });
      }}
    >
      <Card title={title}>
        <Fields fields={fields} value={draft} onChange={setDraft} />
        <FormButtons />
      </Card>
    </form>
  );
}
