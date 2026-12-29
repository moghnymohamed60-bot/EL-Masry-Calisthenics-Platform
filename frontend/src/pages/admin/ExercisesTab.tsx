import React, { useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";
import type { Exercise, ExerciseVideoItem } from "../../../../shared/types";
import { Button } from "../../components/ui/form";
import { label, LEVELS, MUSCLES, num, SKILLS } from "../../lib/format";
import { Card, type Field, Fields, FormButtons, IconButton, newId, pair, useAdmin, useLevelOptions } from "./admin";

const COACH_PHOTOS = Array.from({ length: 12 }, (_, i) => `/images/coach/image${i + 1}.jpeg`);

const blankVideo = (step: number): ExerciseVideoItem => ({
  id: newId("step"),
  stepNumber: step,
  titleAr: "",
  titleEn: "",
  level: "BEGINNER",
  videoUrl: "",
});

const blankExercise = (): Exercise => ({
  id: newId("ex"),
  slug: "",
  titleAr: "",
  titleEn: "",
  descriptionAr: "",
  descriptionEn: "",
  level: "BEGINNER",
  muscleGroup: "BACK",
  skill: "PULL_UPS",
  videoUrl: "",
  thumbnailUrl: COACH_PHOTOS[0],
  photos: [],
  cuesAr: [],
  cuesEn: [],
  featured: false,
});

export function ExercisesTab() {
  const { tx, lang, site, saveSite, busy } = useAdmin();
  const [editing, setEditing] = useState<Exercise | null>(null);
  const exercises = site.exercises;

  if (editing) {
    return (
      <ExerciseForm
        key={editing.id}
        exercise={editing}
        onCancel={() => setEditing(null)}
        onSave={async (exercise) => {
          const exists = exercises.some((e) => e.id === exercise.id);
          const next = exists ? exercises.map((e) => (e.id === exercise.id ? exercise : e)) : [exercise, ...exercises];
          if (await saveSite({ exercises: next }, tx("تم حفظ التمرين.", "Exercise saved."))) setEditing(null);
        }}
      />
    );
  }

  return (
    <Card
      title={tx(`مكتبة التمارين (${num(exercises.length, lang)})`, `Exercise library (${exercises.length})`)}
      actions={
        <Button onClick={() => setEditing(blankExercise())}>
          <Plus className="w-4 h-4" />
          {tx("إضافة تمرين", "Add exercise")}
        </Button>
      }
    >
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exercises.map((ex) => {
          const title = tx(ex.titleAr, ex.titleEn);
          return (
            <li key={ex.id} className="flex items-center gap-3 rounded-2xl border-2 border-brand-grey-mid p-3">
              <img src={ex.thumbnailUrl} alt="" loading="lazy" className="w-16 h-16 rounded-xl object-cover shrink-0" />
              <div className="grow min-w-0">
                <p className="font-black text-sm break-words">{title}</p>
                <p className="text-xs text-brand-black/70">
                  {label(LEVELS, ex.level, lang)} ·{" "}
                  {tx(`عدد الفيديوهات: ${num(ex.videoSeries?.length || 1, lang)}`, `Videos: ${ex.videoSeries?.length || 1}`)}
                </p>
              </div>
              <IconButton label={`${tx("تعديل", "Edit")}: ${title}`} onClick={() => setEditing(ex)}>
                <Edit3 className="w-4 h-4" />
              </IconButton>
              <IconButton
                danger
                disabled={busy}
                label={`${tx("حذف", "Delete")}: ${title}`}
                onClick={() => {
                  if (window.confirm(tx(`حذف "${title}" من المكتبة؟`, `Delete "${title}" from the library?`))) {
                    void saveSite({ exercises: exercises.filter((e) => e.id !== ex.id) }, tx("تم حذف التمرين.", "Exercise deleted."));
                  }
                }}
              >
                <Trash2 className="w-4 h-4" />
              </IconButton>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ExerciseForm({
  exercise,
  onSave,
  onCancel,
}: {
  exercise: Exercise;
  onSave: (exercise: Exercise) => Promise<void>;
  onCancel: () => void;
}) {
  const { tx, lang } = useAdmin();
  const levels = useLevelOptions();
  const [draft, setDraft] = useState(exercise);
  const [videos, setVideos] = useState<ExerciseVideoItem[]>(
    exercise.videoSeries?.length
      ? exercise.videoSeries
      : [{ ...blankVideo(1), videoUrl: exercise.videoUrl, downloadUrl: exercise.downloadUrl }]
  );
  const isSeries = videos.length > 1;
  const options = (labels: typeof LEVELS) => Object.keys(labels).map((value) => ({ value, label: label(labels, value, lang) }));

  const fields: Field[] = [
    ...pair("title", "اسم التمرين", "Exercise name"),
    ...pair("description", "الشرح", "Description", { type: "area" }),
    { key: "level", ar: "المستوى", en: "Level", type: "select", options: levels },
    { key: "muscleGroup", ar: "العضلات", en: "Muscle group", type: "select", options: options(MUSCLES) },
    { key: "skill", ar: "المهارة", en: "Skill", type: "select", options: options(SKILLS) },
    { key: "featured", ar: "تمرين مميز (يظهر أولاً)", en: "Featured (shown first)", type: "check" },
    ...pair("cues", "خطوات الأداء الصحيح", "Form cues", { type: "lines" }),
    { key: "thumbnailUrl", ar: "صورة الغلاف", en: "Cover photo", type: "image" },
  ];
  const videoFields: Field[] = [
    { key: "videoUrl", ar: "الفيديو (رابط يوتيوب أو ملف MP4)", en: "Video (YouTube link or MP4 file)", type: "video" },
    ...(isSeries
      ? [
          ...pair("title", "عنوان الخطوة", "Step title"),
          { key: "level", ar: "المستوى", en: "Level", type: "select", options: levels } as Field,
          { key: "duration", ar: "المدة (مثال 00:45)", en: "Length (e.g. 00:45)", type: "ltr", optional: true } as Field,
          ...pair("notes", "ملاحظات", "Notes", { optional: true }),
        ]
      : []),
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // The address stays the same when an exercise is renamed.
    const slug =
      draft.slug ||
      draft.titleEn
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      draft.id;
    const photos = draft.photos.filter((p) => p !== exercise.thumbnailUrl && p !== draft.thumbnailUrl);
    void onSave({
      ...draft,
      slug,
      photos: [draft.thumbnailUrl, ...photos],
      videoUrl: videos[0].videoUrl,
      downloadUrl: videos[0].downloadUrl,
      videoSeries: isSeries ? videos.map((v, i) => ({ ...v, stepNumber: i + 1 })) : undefined,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title={exercise.slug ? tx("تعديل التمرين", "Edit exercise") : tx("تمرين جديد", "New exercise")}>
        <Fields fields={fields} value={draft} onChange={setDraft} />
        <div>
          <p className="text-xs font-black mb-2">{tx("أو اختر من صور الكابتن", "Or pick one of the coach's photos")}</p>
          <div className="flex flex-wrap gap-2">
            {COACH_PHOTOS.map((url, i) => (
              <button
                key={url}
                type="button"
                aria-label={tx(`صورة ${num(i + 1, lang)}`, `Photo ${i + 1}`)}
                aria-pressed={draft.thumbnailUrl === url}
                onClick={() => setDraft({ ...draft, thumbnailUrl: url })}
                className={`w-12 h-12 rounded-lg overflow-hidden border-4 ${draft.thumbnailUrl === url ? "border-brand-blue" : "border-transparent"}`}
              >
                <img src={url} alt="" loading="lazy" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title={tx(`الفيديوهات (${num(videos.length, lang)})`, `Videos (${videos.length})`)}>
        {videos.map((video, i) => (
          <fieldset key={video.id} className="rounded-2xl bg-brand-grey p-4 space-y-4">
            <legend className="sr-only">{tx(`فيديو ${num(i + 1, lang)}`, `Video ${i + 1}`)}</legend>
            <div className="flex items-center justify-between">
              <p className="font-black text-sm">{tx(`فيديو ${num(i + 1, lang)}`, `Video ${i + 1}`)}</p>
              {isSeries && (
                <IconButton
                  danger
                  label={tx(`حذف الفيديو ${num(i + 1, lang)}`, `Delete video ${i + 1}`)}
                  onClick={() => setVideos(videos.filter((v) => v !== video))}
                >
                  <Trash2 className="w-4 h-4" />
                </IconButton>
              )}
            </div>
            <Fields
              fields={videoFields}
              value={video}
              onChange={(next) =>
                setVideos(
                  videos.map((v) => {
                    if (v !== video) return v;
                    // A download file belongs to the video it came with.
                    return next.videoUrl === video.videoUrl ? next : { ...next, downloadUrl: undefined };
                  })
                )
              }
            />
          </fieldset>
        ))}
        <Button
          look="light"
          onClick={() => {
            const [first, ...rest] = videos;
            // The single video had no title of its own until now.
            const named = { ...first, titleAr: first.titleAr || draft.titleAr, titleEn: first.titleEn || draft.titleEn };
            setVideos([named, ...rest, blankVideo(videos.length + 1)]);
          }}
        >
          <Plus className="w-4 h-4" />
          {tx("إضافة فيديو للسلسلة", "Add a video to the series")}
        </Button>
      </Card>
      <FormButtons onCancel={onCancel} save={tx("حفظ التمرين", "Save exercise")} />
    </form>
  );
}
