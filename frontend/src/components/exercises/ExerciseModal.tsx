import { useState } from "react";
import { CheckCircle2, Download, X } from "lucide-react";
import { getDownloadUrl } from "../../../../shared/media";
import type { Exercise, ExerciseVideoItem } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { label, LEVELS, num, SKILLS } from "../../lib/format";
import { Modal } from "../ui/Modal";
import { VideoPlayer } from "../ui/VideoPlayer";

export function getSeries(ex: Exercise): ExerciseVideoItem[] {
  if (ex.videoSeries?.length) return ex.videoSeries;
  return [
    {
      id: `${ex.id}-main`,
      stepNumber: 1,
      titleAr: ex.titleAr,
      titleEn: ex.titleEn,
      level: ex.level,
      videoUrl: ex.videoUrl,
      downloadUrl: ex.downloadUrl,
    },
  ];
}

export function ExerciseModal({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [index, setIndex] = useState(0);
  const series = getSeries(exercise);
  const video = series[index];
  const download = getDownloadUrl(video);
  const cues = ar ? exercise.cuesAr : exercise.cuesEn;
  const title = ar ? exercise.titleAr : exercise.titleEn;
  const notes = ar ? video.notesAr : video.notesEn;

  return (
    <Modal label={title} onClose={onClose} className="max-w-5xl">
      <div className="rounded-3xl border-2 border-brand-blue bg-brand-black text-white">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/15 bg-brand-navy rounded-t-3xl">
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black">
              {label(SKILLS, exercise.skill, lang)}
            </span>
            <h2 className="font-black text-base sm:text-xl">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? "إغلاق" : "Close"}
            className="p-2 rounded-xl bg-white text-brand-black hover:bg-brand-grey shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className={`space-y-4 ${series.length > 1 ? "lg:col-span-8" : "lg:col-span-12"}`}>
            <VideoPlayer url={video.videoUrl} title={ar ? video.titleAr : video.titleEn} />

            <div className="p-4 rounded-2xl bg-brand-navy border border-brand-blue/40 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-black">
                  {series.length > 1 && (
                    <span className="px-2.5 py-0.5 rounded bg-blue-600">
                      {ar
                        ? `الجزء ${num(index + 1, lang)} من ${num(series.length, lang)}`
                        : `Part ${index + 1} of ${series.length}`}
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 rounded bg-white text-brand-black">
                    {label(LEVELS, video.level, lang)}
                  </span>
                  {video.duration && <span className="text-brand-grey">⏱ {video.duration}</span>}
                </div>
                <h3 className="font-black text-sm sm:text-base">{ar ? video.titleAr : video.titleEn}</h3>
                {notes && <p className="text-xs text-brand-grey">{notes}</p>}
              </div>
              {download && (
                <a
                  href={download}
                  download
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-brand-grey text-brand-black text-xs font-black flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4 text-brand-blue" />
                  <span>{ar ? "تحميل الفيديو" : "Download video"}</span>
                </a>
              )}
            </div>

            <p className="text-sm text-brand-grey font-medium leading-relaxed">
              {ar ? exercise.descriptionAr : exercise.descriptionEn}
            </p>

            {cues.length > 0 && (
              <div className="p-4 rounded-2xl bg-white text-brand-black border-2 border-brand-blue space-y-2">
                <h3 className="text-xs font-black text-blue-700">
                  {ar ? "أهم نقاط الأداء الصحيح:" : "Key coaching cues:"}
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm font-bold">
                  {cues.map((cue, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-brand-blue shrink-0 mt-0.5" />
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {series.length > 1 && (
            <div className="lg:col-span-4 bg-brand-grey text-brand-black rounded-2xl p-4 space-y-3 self-start">
              <h3 className="font-black text-sm">
                {ar
                  ? `أجزاء السلسلة بالترتيب (${num(series.length, lang)})`
                  : `The series, in order (${series.length} parts)`}
              </h3>
              <ol className="space-y-2">
                {series.map((item, i) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setIndex(i)}
                      aria-current={i === index}
                      className={`w-full text-start p-3 rounded-xl border-2 space-y-1.5 transition-all ${
                        i === index
                          ? "bg-brand-black text-white border-brand-blue"
                          : "bg-white border-brand-grey-mid hover:border-brand-blue"
                      }`}
                    >
                      <span className="block text-[10px] font-black text-blue-700">
                        {num(i + 1, lang)} • {label(LEVELS, item.level, lang)}
                      </span>
                      <span className="block font-black text-xs leading-snug">
                        {ar ? item.titleAr : item.titleEn}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
