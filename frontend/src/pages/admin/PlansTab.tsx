import React, { useState } from "react";
import { Copy, Dumbbell, Edit3, Layers, Moon, Plus, Trash2 } from "lucide-react";
import type { Exercise, WeeklyPlan, WeeklyPlanDay, WeeklyPlanExerciseItem } from "../../../../shared/types";
import { Button, Checkbox, Select } from "../../components/ui/form";
import { api } from "../../lib/api";
import { formatDate, label, LEVELS, num } from "../../lib/format";
import { Card, type Field, Fields, FormButtons, IconButton, pair, useAdmin, useLevelOptions } from "./admin";

const MAX_DAYS = 14;

type Draft = Omit<WeeklyPlan, "id" | "updatedAt" | "userId" | "clientName" | "subscriptionStartDate" | "subscriptionEndDate"> & {
  id?: string;
};

const EXERCISE_FIELDS: Field[] = [
  ...pair("title", "اسم التمرين", "Exercise"),
  ...pair("notes", "ملاحظات الأداء", "Technique notes", { optional: true }),
];
const EFFORT_FIELDS: Field[] = [
  { key: "sets", ar: "المجموعات", en: "Sets", type: "number", min: 1, max: 100 },
  { key: "reps", ar: "العدات أو مدة الثبات", en: "Reps or hold time" },
  { key: "restSeconds", ar: "الراحة بالثواني", en: "Rest in seconds", type: "number", min: 0, max: 3600 },
];

const fromLibrary = (ex: Exercise, sets = 4, reps = "8-10", restSeconds = 90): WeeklyPlanExerciseItem => ({
  exerciseId: ex.id,
  titleAr: ex.titleAr,
  titleEn: ex.titleEn,
  sets,
  reps,
  restSeconds,
  videoUrl: ex.videoUrl,
  downloadUrl: ex.downloadUrl,
  cuesAr: ex.cuesAr,
  cuesEn: ex.cuesEn,
});

const trainingDay = (): WeeklyPlanDay => ({ dayNumber: 0, titleAr: "تمرين قوة ومهارات", titleEn: "Strength and skill session", isRestDay: false, exercises: [] });
const restDay = (): WeeklyPlanDay => ({
  dayNumber: 0,
  titleAr: "راحة واستشفاء",
  titleEn: "Rest and recovery",
  isRestDay: true,
  restNotesAr: "إطالات خفيفة للكتف والمعصم ١٥ دقيقة، وشرب ماء كافٍ، ونوم ٨ ساعات.",
  restNotesEn: "15 minutes of light shoulder and wrist mobility, plenty of water and 8 hours of sleep.",
  exercises: [],
});

/** Three training days and two rest days, built from whatever the library still holds. */
function fiveDaySplit(library: Exercise[]): WeeklyPlanDay[] {
  const pick = (slug: string, sets: number, reps: string, rest: number) => {
    const ex = library.find((e) => e.slug === slug);
    return ex ? [fromLibrary(ex, sets, reps, rest)] : [];
  };
  return [
    {
      ...trainingDay(),
      titleAr: "قوة السحب والماصل أب",
      titleEn: "Pulling strength and muscle-up",
      exercises: [...pick("bar-muscle-up", 5, "3-5", 120), ...pick("strict-pull-ups", 4, "8-12", 90)],
    },
    restDay(),
    {
      ...trainingDay(),
      titleAr: "الهاند ستاند وقوة الدفع",
      titleEn: "Handstand and pushing strength",
      exercises: [...pick("freestanding-handstand", 5, "30s", 90), ...pick("parallel-bar-dips", 4, "10-12", 90)],
    },
    restDay(),
    {
      ...trainingDay(),
      titleAr: "مهارات الثبات والبطن",
      titleEn: "Static holds and core",
      exercises: [...pick("full-front-lever", 5, "10-15s", 120), ...pick("l-sit-hold", 4, "20s", 60)],
    },
  ];
}

export function PlansTab({ subscriptionId, onSubscription }: { subscriptionId: string; onSubscription: (id: string) => void }) {
  const { tx, lang, subscriptions, weeklyPlans, setWeeklyPlans, run, busy } = useAdmin();
  const [draft, setDraft] = useState<Draft | null>(null);

  // One entry per client: the newest record that has an account.
  const clients = subscriptions.filter((s, i) => s.userId && subscriptions.findIndex((o) => o.userId === s.userId) === i);
  const client = subscriptions.find((s) => s.id === subscriptionId && s.userId);
  const plans = weeklyPlans.filter((p) => (client ? p.userId === client.userId : !p.userId));

  const start = () =>
    setDraft({
      titleAr: client ? `برنامج ${client.clientName}` : "برنامج أسبوعي",
      titleEn: client ? `${client.clientName}'s program` : "Weekly program",
      weekNumber: Math.max(0, ...plans.map((p) => p.weekNumber)) + 1,
      targetLevel: client?.assessedLevel ?? "BEGINNER",
      subscriptionId: client?.id,
      libraryAccessGranted: true,
      days: [trainingDay()],
      active: true,
    });

  const save = (plan: Draft) =>
    run(
      async () => {
        const days = plan.days.map((day, i) => ({ ...day, dayNumber: i + 1, exercises: day.isRestDay ? [] : day.exercises }));
        // A plan follows the client's newest subscription.
        const { weeklyPlan } = await api.admin.saveWeeklyPlan({ ...plan, days, subscriptionId: client?.id });
        setWeeklyPlans((all) => [weeklyPlan, ...all.filter((p) => p.id !== weeklyPlan.id)]);
        setDraft(null);
      },
      client ? tx("تم حفظ الجدول ونشره في حساب المتدرب.", "Plan saved and published to the client's account.") : tx("تم حفظ الجدول العام.", "General plan saved.")
    );

  return (
    <div className="space-y-6">
      <Card title={tx("لمن هذا الجدول؟", "Who is the plan for?")}>
        <Select
          label={tx("المتدرب", "Client")}
          value={client?.id ?? ""}
          disabled={draft !== null}
          onChange={onSubscription}
          options={[
            { value: "", label: tx("جداول عامة لكل مستوى", "General plans for each level") },
            // The dashboard may arrive with an older subscription of the same client.
            ...clients
              .map((s) => (client && s.userId === client.userId ? client : s))
              .map((s) => ({
                value: s.id,
                label: `${s.clientName} (${label(LEVELS, s.assessedLevel, lang)}) ${s.endDate ? formatDate(s.endDate, lang) : tx("غير مفعّل", "not active")}`,
              })),
          ]}
        />
        {client ? (
          <p className="text-sm">
            {client.goal && `${tx("الهدف: ", "Goal: ")}${client.goal}. `}
            {client.injuries && `${tx("إصابات: ", "Injuries: ")}${client.injuries}.`}
          </p>
        ) : (
          <p className="text-sm">
            {tx(
              "يظهر الجدول العام لكل متدرب في نفس المستوى حتى تنشر له جدولاً خاصاً.",
              "A general plan is shown to every active client of that level until you publish a personal one."
            )}
          </p>
        )}
      </Card>

      {draft ? (
        <PlanForm key={draft.id ?? "new"} initial={draft} personal={Boolean(client)} onSave={save} onCancel={() => setDraft(null)} />
      ) : (
        <Card
          title={tx(`الجداول (${num(plans.length, lang)})`, `Plans (${plans.length})`)}
          actions={
            <Button onClick={start}>
              <Plus className="w-4 h-4" />
              {tx("جدول جديد", "New plan")}
            </Button>
          }
        >
          {plans.length === 0 && <p className="text-sm">{tx("لا توجد جداول بعد.", "No plans yet.")}</p>}
          <ul className="space-y-3">
            {plans.map((plan) => {
              const title = tx(plan.titleAr, plan.titleEn);
              const rest = plan.days.filter((d) => d.isRestDay).length;
              return (
                <li key={plan.id} className="rounded-2xl border-2 border-brand-grey-mid p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 grow basis-56">
                    <p className="font-black break-words">{title}</p>
                    <p className="text-xs text-brand-black/75">
                      {tx(`الأسبوع ${num(plan.weekNumber, lang)}`, `Week ${plan.weekNumber}`)}
                      {plan.targetLevel && ` · ${label(LEVELS, plan.targetLevel, lang)}`} ·{" "}
                      {tx(
                        `أيام التمرين: ${num(plan.days.length - rest, lang)}، أيام الراحة: ${num(rest, lang)}`,
                        `Training days: ${plan.days.length - rest}, rest days: ${rest}`
                      )}
                      {!plan.active && ` · ${tx("مخفي", "hidden")}`}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <IconButton label={`${tx("تعديل", "Edit")}: ${title}`} onClick={() => setDraft(plan)}>
                      <Edit3 className="w-4 h-4" />
                    </IconButton>
                    <IconButton
                      label={`${tx("نسخ للأسبوع التالي", "Copy to the next week")}: ${title}`}
                      onClick={() => setDraft({ ...plan, id: undefined, weekNumber: Math.max(...plans.map((p) => p.weekNumber)) + 1 })}
                    >
                      <Copy className="w-4 h-4" />
                    </IconButton>
                    <IconButton
                      danger
                      disabled={busy}
                      label={`${tx("حذف", "Delete")}: ${title}`}
                      onClick={() => {
                        if (window.confirm(tx(`حذف "${title}"؟`, `Delete "${title}"?`))) {
                          void run(async () => {
                            await api.admin.deleteWeeklyPlan(plan.id);
                            setWeeklyPlans((all) => all.filter((p) => p.id !== plan.id));
                          }, tx("تم حذف الجدول.", "Plan deleted."));
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </IconButton>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

function PlanForm({
  initial,
  personal,
  onSave,
  onCancel,
}: {
  initial: Draft;
  personal: boolean;
  onSave: (plan: Draft) => Promise<boolean>;
  onCancel: () => void;
}) {
  const { tx, lang, site } = useAdmin();
  const levels = useLevelOptions();
  const [plan, setPlan] = useState(initial);
  const [problem, setProblem] = useState("");
  const days = plan.days;
  const setDay = (index: number, updates: Partial<WeeklyPlanDay>) =>
    setPlan({ ...plan, days: days.map((d, i) => (i === index ? { ...d, ...updates } : d)) });
  const add = (day: WeeklyPlanDay) => setPlan({ ...plan, days: [...days, day] });

  return (
    <form
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        const empty = days.findIndex((d) => !d.isRestDay && d.exercises.length === 0);
        if (empty >= 0) {
          setProblem(tx(`أضف تمريناً واحداً على الأقل لليوم ${num(empty + 1, lang)}.`, `Add at least one exercise to day ${empty + 1}.`));
          return;
        }
        setProblem("");
        void onSave(plan);
      }}
      className="space-y-6"
    >
      <Card
        title={initial.id ? tx("تعديل الجدول", "Edit plan") : tx("جدول جديد", "New plan")}
        actions={
          <Button
            look="light"
            onClick={() => {
              const hasWork = days.some((d) => d.exercises.length > 0);
              if (!hasWork || window.confirm(tx("سيحل النموذج محل الأيام الحالية. متابعة؟", "The template replaces the current days. Continue?"))) {
                setPlan({ ...plan, days: fiveDaySplit(site.exercises) });
              }
            }}
          >
            <Layers className="w-4 h-4" />
            {tx("نموذج ٥ أيام", "5-day template")}
          </Button>
        }
      >
        <Fields
          value={plan}
          onChange={setPlan}
          fields={[
            ...pair("title", "عنوان الجدول", "Plan title"),
            { key: "weekNumber", ar: "رقم الأسبوع", en: "Week number", type: "number", min: 1, max: 520 },
            { key: "targetLevel", ar: "المستوى", en: "Level", type: "select", options: levels },
            ...pair("notes", "توجيهات الكابتن", "Coach's notes", { type: "area", optional: true }),
          ]}
        />
        <Checkbox
          label={tx("فتح مكتبة التمارين داخل حساب المتدرب", "Open the exercise library inside the client's account")}
          checked={plan.libraryAccessGranted !== false}
          onChange={(libraryAccessGranted) => setPlan({ ...plan, libraryAccessGranted })}
        />
        <Checkbox
          label={personal ? tx("ظاهر للمتدرب", "Visible to the client") : tx("ظاهر لمتدربي هذا المستوى", "Visible to clients of this level")}
          checked={plan.active}
          onChange={(active) => setPlan({ ...plan, active })}
        />
      </Card>

      {days.map((day, di) => (
        <Card
          key={di}
          title={tx(`اليوم ${num(di + 1, lang)}`, `Day ${di + 1}`)}
          actions={
            <>
              <Button look="light" onClick={() => setDay(di, { isRestDay: !day.isRestDay })}>
                {day.isRestDay ? <Dumbbell className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                {day.isRestDay ? tx("تحويل ليوم تمرين", "Make it a training day") : tx("تحويل ليوم راحة", "Make it a rest day")}
              </Button>
              {days.length > 1 && (
                <IconButton
                  danger
                  label={tx(`حذف اليوم ${num(di + 1, lang)}`, `Delete day ${di + 1}`)}
                  onClick={() => setPlan({ ...plan, days: days.filter((_, i) => i !== di) })}
                >
                  <Trash2 className="w-4 h-4" />
                </IconButton>
              )}
            </>
          }
        >
          <Fields fields={pair("title", "عنوان اليوم", "Day title")} value={day} onChange={(next) => setDay(di, next)} />
          {day.isRestDay ? (
            <Fields fields={pair("restNotes", "تعليمات الراحة", "Rest instructions", { type: "area", optional: true })} value={day} onChange={(next) => setDay(di, next)} />
          ) : (
            <>
              {day.exercises.map((ex, ei) => {
                const setExercise = (next: WeeklyPlanExerciseItem) =>
                  setDay(di, { exercises: day.exercises.map((o, i) => (i === ei ? next : o)) });
                return (
                  <fieldset key={ei} className="rounded-2xl bg-brand-grey p-4 space-y-4">
                    <legend className="sr-only">{tx(`التمرين ${num(ei + 1, lang)}`, `Exercise ${ei + 1}`)}</legend>
                    <div className="flex items-center justify-between">
                      <p className="font-black text-sm">{tx(`التمرين ${num(ei + 1, lang)}`, `Exercise ${ei + 1}`)}</p>
                      <IconButton
                        danger
                        label={tx(`حذف التمرين ${num(ei + 1, lang)}`, `Delete exercise ${ei + 1}`)}
                        onClick={() => setDay(di, { exercises: day.exercises.filter((_, i) => i !== ei) })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </IconButton>
                    </div>
                    <Fields fields={EXERCISE_FIELDS} value={ex} onChange={setExercise} />
                    <Fields fields={EFFORT_FIELDS} value={ex} onChange={setExercise} />
                  </fieldset>
                );
              })}
              <Select
                label={tx("إضافة تمرين من المكتبة (مع الفيديو وخطوات الأداء)", "Add an exercise from the library (with its video and cues)")}
                value=""
                onChange={(exerciseId) => {
                  const ex = site.exercises.find((e) => e.id === exerciseId);
                  if (ex) setDay(di, { exercises: [...day.exercises, fromLibrary(ex)] });
                }}
                options={[
                  { value: "", label: tx("اختر تمريناً", "Choose an exercise") },
                  ...site.exercises.map((e) => ({ value: e.id, label: `${tx(e.titleAr, e.titleEn)} (${label(LEVELS, e.level, lang)})` })),
                ]}
              />
            </>
          )}
        </Card>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button look="light" disabled={days.length >= MAX_DAYS} onClick={() => add(trainingDay())}>
          <Dumbbell className="w-4 h-4" />
          {tx("يوم تمرين", "Add training day")}
        </Button>
        <Button look="light" disabled={days.length >= MAX_DAYS} onClick={() => add(restDay())}>
          <Moon className="w-4 h-4" />
          {tx("يوم راحة", "Add rest day")}
        </Button>
      </div>
      {problem && (
        <p role="alert" className="text-sm font-bold text-red-700">
          {problem}
        </p>
      )}
      <FormButtons onCancel={onCancel} save={personal ? tx("حفظ ونشر الجدول", "Save and publish") : tx("حفظ الجدول", "Save plan")} />
    </form>
  );
}
