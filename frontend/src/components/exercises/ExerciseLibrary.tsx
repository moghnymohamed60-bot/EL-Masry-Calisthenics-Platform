import { useMemo, useState } from "react";
import { ArrowUpRight, Download, Layers, Play, Search } from "lucide-react";
import { getDownloadUrl } from "../../../../shared/media";
import type { Exercise } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { label, LEVELS, MUSCLES, num, SKILLS } from "../../lib/format";
import { ExerciseModal } from "./ExerciseModal";

const LEVEL_BADGE: Record<string, string> = {
  BEGINNER: "bg-white text-brand-black border-brand-grey-mid",
  INTERMEDIATE: "bg-blue-600 text-white border-white/30",
  ADVANCED: "bg-brand-black text-brand-grey border-brand-blue",
};
const SELECT =
  "w-full rounded-xl bg-brand-black border-2 border-brand-navy focus:border-brand-blue px-3.5 py-2.5 text-xs sm:text-sm font-bold text-white outline-none";

/** Search, filters and cards. Used on the public pages and in the client's account. */
export function ExerciseLibrary() {
  const { lang, t, exercises } = useApp();
  const ar = lang === "ar";
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [muscle, setMuscle] = useState("");
  const [skill, setSkill] = useState("");
  const [open, setOpen] = useState<Exercise | null>(null);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter(
      (ex) =>
        (!level || ex.level === level) &&
        (!muscle || ex.muscleGroup === muscle) &&
        (!skill || ex.skill === skill) &&
        (!q ||
          [ex.titleAr, ex.titleEn, ex.descriptionAr, ex.descriptionEn, label(SKILLS, ex.skill, "ar"), label(SKILLS, ex.skill, "en")]
            .join(" ")
            .toLowerCase()
            .includes(q))
    );
  }, [exercises, search, level, muscle, skill]);

  const filters = [
    { value: level, set: setLevel, all: t.exercises.allLevels, labels: LEVELS, used: exercises.map((e) => e.level as string) },
    { value: muscle, set: setMuscle, all: t.exercises.allMuscles, labels: MUSCLES, used: exercises.map((e) => e.muscleGroup) },
    { value: skill, set: setSkill, all: t.exercises.allSkills, labels: SKILLS, used: exercises.map((e) => e.skill) },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10 p-4 rounded-2xl border-2 border-brand-grey-mid bg-brand-grey shadow-sm">
        <div className="relative">
          <Search className="w-4 h-4 text-brand-black/50 absolute start-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={t.exercises.searchPlaceholder}
            placeholder={t.exercises.searchPlaceholder}
            className="w-full rounded-xl bg-white border-2 border-brand-grey-mid focus:border-brand-blue ps-10 pe-3 py-2.5 text-xs sm:text-sm font-bold text-brand-black placeholder:text-brand-black/60 outline-none"
          />
        </div>
        {filters.map((f) => (
          <select key={f.all} value={f.value} onChange={(e) => f.set(e.target.value)} aria-label={f.all} className={SELECT}>
            <option value="">{f.all}</option>
            {[...new Set([...Object.keys(f.labels), ...f.used])]
              .filter((key) => f.used.includes(key))
              .map((key) => (
                <option key={key} value={key}>
                  {label(f.labels, key, lang)}
                </option>
              ))}
          </select>
        ))}
      </div>

      {shown.length === 0 && (
        <p role="status" className="p-10 rounded-2xl border-2 border-dashed border-brand-grey-mid text-center font-bold text-brand-black/70">
          {exercises.length === 0
            ? ar
              ? "سيتم نشر التمارين قريباً."
              : "Exercises will be published soon."
            : ar
              ? "لا توجد تمارين مطابقة. جرّب بحثاً أو فلتراً آخر."
              : "No exercises match. Try another search or filter."}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {shown.map((ex, idx) => {
          const dark = idx % 2 === 1;
          const parts = ex.videoSeries?.length || 1;
          const download = getDownloadUrl(ex.videoSeries?.[0] ?? ex);
          return (
            <article
              key={ex.id}
              className={`group relative rounded-3xl border-2 overflow-hidden transition-all flex flex-col justify-between hover:-translate-y-1.5 hover:border-brand-blue ${
                dark
                  ? "bg-brand-black text-white border-brand-navy shadow-card-dark"
                  : "bg-brand-grey text-brand-black border-brand-grey-mid shadow-card-light"
              }`}
            >
              <div>
                <div className="relative aspect-video bg-brand-black overflow-hidden">
                  <img
                    src={ex.thumbnailUrl}
                    alt=""
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-black/85 via-brand-black/20 to-transparent flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-glow border-2 border-white">
                      <Play className="w-5 h-5 fill-current ms-0.5" />
                    </div>
                  </div>
                  <span className={`absolute top-3 start-3 px-3 py-0.5 rounded-full text-[11px] font-black border ${LEVEL_BADGE[ex.level]}`}>
                    {label(LEVELS, ex.level, lang)}
                  </span>
                  {parts > 1 && (
                    <span className="absolute top-3 end-3 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-blue-600 text-white border border-white flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      <span>{ar ? `${num(parts, lang)} فيديوهات` : `${parts} videos`}</span>
                    </span>
                  )}
                </div>
                <div className="p-5 space-y-2">
                  <div className={`text-[11px] font-black ${dark ? "text-brand-accent" : "text-blue-700"}`}>
                    {label(SKILLS, ex.skill, lang)} • {label(MUSCLES, ex.muscleGroup, lang)}
                  </div>
                  <h3 className="font-black text-base">
                    {/* The button covers the whole card, so the card is one click target. */}
                    <button type="button" onClick={() => setOpen(ex)} className="text-start after:absolute after:inset-0">
                      {ar ? ex.titleAr : ex.titleEn}
                    </button>
                  </h3>
                  <p className={`text-xs line-clamp-2 leading-relaxed font-medium ${dark ? "text-brand-grey" : "text-brand-black/75"}`}>
                    {ar ? ex.descriptionAr : ex.descriptionEn}
                  </p>
                </div>
              </div>
              <div
                className={`px-4 py-3 border-t flex items-center justify-between gap-2 text-xs font-black ${
                  dark ? "border-white/10 bg-brand-navy/60" : "border-brand-grey-mid bg-white text-blue-700"
                }`}
              >
                <span className="flex items-center gap-1">
                  <span>{t.exercises.watchVideo}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                </span>
                {download && (
                  <a
                    href={download}
                    download
                    aria-label={ar ? `تحميل فيديو ${ex.titleAr}` : `Download ${ex.titleEn}`}
                    className={`relative z-10 p-2 rounded-xl ${
                      dark
                        ? "bg-white text-brand-black hover:bg-blue-600 hover:text-white"
                        : "bg-brand-black text-white hover:bg-blue-600"
                    }`}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {open && <ExerciseModal exercise={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
