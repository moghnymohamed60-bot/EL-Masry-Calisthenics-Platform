import { useState } from "react";
import { Link } from "react-router-dom";
import { getDownloadUrl } from "../../../../shared/media";
import type { Exercise, WeeklyPlan } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { formatDate, label, LEVELS, num } from "../../lib/format";
import { Modal } from "../ui/Modal";
import { VideoPlayer } from "../ui/VideoPlayer";
import {
  Play,
  Calendar,
  Clock,
  CheckCircle2,
  Dumbbell,
  Moon,
  BookOpen,
  Download,
  Sparkles,
  X,
} from "lucide-react";

export function WeeklyPlanViewer({
  weeklyPlans,
  exercises,
}: {
  weeklyPlans: WeeklyPlan[];
  exercises: Exercise[];
}) {
  const { lang } = useApp();
  const [video, setVideo] = useState<{ url: string; title: string } | null>(null);
  if (weeklyPlans.length === 0) {
    return (
      <p className="p-10 rounded-3xl border-2 border-dashed border-brand-grey-dark bg-white text-center font-bold">
        {lang === "ar"
          ? "يجهز الكابتن جدولك الآن. سيصلك بريد إلكتروني عند نشره."
          : "The coach is preparing your schedule. You will get an email when it is published."}
      </p>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl sm:text-4xl font-black text-brand-black">
          {lang === "ar"
            ? "جدولك التدريبي الأسبوعي المخصص"
            : "YOUR STRUCTURED WEEKLY TRAINING PLAN"}
        </h2>

        <Link
          to="/exercises"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-brand-navy text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-glow transition-all"
        >
          <BookOpen className="w-4 h-4" />
          <span>
            {lang === "ar"
              ? "افتح مكتبة التمارين لتعلم الأداء والتكنيك الصحيح"
              : "Open Training Library (Technique & Form Guide)"}
          </span>
        </Link>
      </div>

      {weeklyPlans.map((plan) => {
        const trainingDaysCount = plan.days.filter((d) => !d.isRestDay).length;
        const restDaysCount = plan.days.filter((d) => d.isRestDay).length;

        return (
          <div
            key={plan.id}
            className="rounded-3xl border-2 border-brand-black bg-white text-brand-black p-6 sm:p-8 space-y-6 shadow-card-light"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-grey pb-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3.5 py-1 rounded-full bg-blue-600 text-white text-xs font-black uppercase">
                    {lang === "ar" ? `الأسبوع ${num(plan.weekNumber, lang)}` : `Week ${plan.weekNumber}`}
                    {plan.targetLevel && ` • ${label(LEVELS, plan.targetLevel, lang)}`}
                  </span>
                  {plan.clientName && (
                    <span className="px-3 py-1 rounded-full bg-brand-black text-white text-xs font-black">
                      {lang === "ar" ? `المتدرب: ${plan.clientName}` : `Athlete: ${plan.clientName}`}
                    </span>
                  )}
                  {(plan.libraryAccessGranted ?? true) && (
                    <span className="px-3 py-1 rounded-full bg-brand-grey text-blue-700 border border-brand-blue/30 text-xs font-black flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {lang === "ar"
                          ? "مفعّل: الوصول الكامل لمكتبة التكنيك والأداء الصحيح"
                          : "Training Library & Form Cues Unlocked"}
                      </span>
                    </span>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl font-black text-brand-black">
                  {lang === "ar" ? plan.titleAr : plan.titleEn}
                </h3>

                <div className="flex flex-wrap items-center gap-3 text-xs font-extrabold text-brand-black/70">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-grey">
                    <Dumbbell className="w-3.5 h-3.5 text-brand-blue" />
                    {lang === "ar"
                      ? `${num(trainingDaysCount, lang)} أيام تمرين`
                      : `${trainingDaysCount} Training Days`}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-grey">
                    <Moon className="w-3.5 h-3.5 text-brand-navy" />
                    {lang === "ar"
                      ? `${num(restDaysCount, lang)} أيام راحة واستشفاء`
                      : `${restDaysCount} Rest & Recovery Days`}
                  </span>
                </div>
              </div>

              {(plan.subscriptionStartDate || plan.subscriptionEndDate) && (
                <div className="p-3.5 rounded-2xl bg-brand-grey border border-brand-grey-mid text-xs font-bold space-y-1">
                  {plan.subscriptionStartDate && (
                    <div className="flex items-center gap-2 text-brand-black">
                      <Calendar className="w-3.5 h-3.5 text-brand-blue" />
                      <span>
                        {lang === "ar" ? "بداية الاشتراك:" : "Start:"}{" "}
                        {formatDate(plan.subscriptionStartDate, lang)}
                      </span>
                    </div>
                  )}
                  {plan.subscriptionEndDate && (
                    <div className="flex items-center gap-2 text-brand-black">
                      <Clock className="w-3.5 h-3.5 text-brand-blue" />
                      <span>
                        {lang === "ar" ? "نهاية الاشتراك:" : "Ends:"}{" "}
                        {formatDate(plan.subscriptionEndDate, lang)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {(lang === "ar" ? plan.notesAr : plan.notesEn) && (
              <div className="p-4 rounded-2xl bg-brand-navy text-white border-s-4 border-brand-blue text-xs sm:text-sm font-medium">
                <strong className="text-brand-accent font-black">
                  {lang === "ar" ? "توجيهات الكابتن المصري:" : "Coach EL Masry's Notes:"}{" "}
                </strong>
                {lang === "ar" ? plan.notesAr : plan.notesEn}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {plan.days.map((day, dIdx) => {
                const isRest = Boolean(day.isRestDay);
                const isDarkDay = !isRest && dIdx % 2 === 1;

                if (isRest) {
                  return (
                    <div
                      key={dIdx}
                      className="rounded-2xl border-2 border-dashed border-brand-blue/50 bg-brand-grey/70 text-brand-black p-5 flex flex-col justify-between space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 border-b border-brand-grey-mid pb-2.5">
                          <span className="px-3 py-1 rounded-full bg-brand-navy text-white text-[11px] font-black flex items-center gap-1.5">
                            <Moon className="w-3.5 h-3.5 text-brand-accent" />
                            <span>
                              {lang === "ar"
                                ? `اليوم ${num(day.dayNumber, lang)} • يوم راحة واستشفاء`
                                : `Day ${day.dayNumber} • REST & RECOVERY DAY`}
                            </span>
                          </span>
                        </div>
                        <h4 className="font-black text-base text-brand-black pt-1">
                          {lang === "ar" ? day.titleAr : day.titleEn}
                        </h4>
                        <p className="text-xs sm:text-sm text-brand-black/80 font-medium leading-relaxed bg-white p-3.5 rounded-xl border border-brand-grey-mid">
                          {lang === "ar"
                            ? day.restNotesAr ||
                              "يوم راحة واستشفاء عضلي — ركز على النوم الجيد، شرب المياه، وتمارين الإطالة الخفيفة للمفاصل."
                            : day.restNotesEn ||
                              "Active recovery day — Focus on 8h quality sleep, hydration, and light joint mobility."}
                        </p>
                      </div>

                      <div className="text-[11px] font-black text-blue-700 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {lang === "ar"
                            ? "الاستشفاء السليم هو سر بناء القوة وحماية الأوتار"
                            : "Proper recovery is where muscle & tendon strength grow"}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={dIdx}
                    className={`rounded-2xl border-2 p-5 space-y-4 ${
                      isDarkDay
                        ? "bg-brand-black text-white border-brand-blue"
                        : "bg-brand-grey text-brand-black border-brand-grey-mid"
                    }`}
                  >
                    <div
                      className={`flex items-center justify-between gap-2 border-b pb-2.5 ${
                        isDarkDay ? "border-white/15" : "border-brand-grey-mid"
                      }`}
                    >
                      <h4
                        className={`font-black text-base ${
                          isDarkDay ? "text-white" : "text-brand-navy"
                        }`}
                      >
                        {lang === "ar" ? day.titleAr : day.titleEn}
                      </h4>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase shrink-0">
                        {lang === "ar"
                          ? `${num(day.exercises.length, lang)} تمارين`
                          : `${day.exercises.length} Exercises`}
                      </span>
                    </div>

                    <div className="space-y-3">
                      {day.exercises.map((ex, eIdx) => {
                        const matchedLibEx = exercises.find(
                          (lib) => (ex.exerciseId ? lib.id === ex.exerciseId : lib.titleEn === ex.titleEn)
                        );
                        const cues =
                          (lang === "ar"
                            ? ex.cuesAr?.length
                              ? ex.cuesAr
                              : matchedLibEx?.cuesAr
                            : ex.cuesEn?.length
                            ? ex.cuesEn
                            : matchedLibEx?.cuesEn) || [];
                        const videoToPlay = ex.videoUrl || matchedLibEx?.videoUrl;
                        const download = getDownloadUrl(ex) ?? (matchedLibEx ? getDownloadUrl(matchedLibEx) : null);

                        return (
                          <div
                            key={eIdx}
                            className={`p-4 rounded-xl border space-y-2.5 ${
                              isDarkDay
                                ? "bg-brand-navy/90 border-white/15 text-white"
                                : "bg-white border-brand-grey-mid text-brand-black"
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="font-black text-sm">
                                {lang === "ar" ? ex.titleAr : ex.titleEn}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {videoToPlay && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                          setVideo({
                                            url: videoToPlay,
                                            title: lang === "ar" ? ex.titleAr : ex.titleEn,
                                          })
                                        }
                                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-black flex items-center gap-1 shrink-0 transition-colors"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>
                                      {lang === "ar" ? "فيديو التكنيك" : "Form Video"}
                                    </span>
                                  </button>
                                )}
                                {download && (
                                    <a href={download} download aria-label={
                                    lang === "ar"
                                      ? "تحميل فيديو التمرين"
                                      : "Download Exercise Video"
                                  }
                                  className={`p-1.5 rounded-lg text-xs font-black transition-colors ${
                                    isDarkDay
                                      ? "bg-white/10 hover:bg-white text-white hover:text-brand-black"
                                      : "bg-brand-grey hover:bg-brand-black text-brand-black hover:text-white"
                                  }`}
                                >
                                  <Download className="w-3.5 h-3.5" />
                                    </a>)}
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2 text-xs font-bold">
                              <span
                                className={`px-2.5 py-1 rounded-lg ${
                                  isDarkDay
                                    ? "bg-black/60 text-brand-accent border border-brand-blue/30"
                                    : "bg-brand-blue/10 text-blue-700 border border-brand-blue/20"
                                }`}
                              >
                                {lang === "ar" ? `${num(ex.sets, lang)} مجموعات` : `${ex.sets} Sets`}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg ${
                                  isDarkDay
                                    ? "bg-black/60 text-brand-grey"
                                    : "bg-brand-grey text-brand-black"
                                }`}
                              >
                                {lang === "ar" ? `العدات: ${num(ex.reps, lang)}` : `Reps: ${ex.reps}`}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-lg ${
                                  isDarkDay
                                    ? "bg-black/60 text-brand-grey"
                                    : "bg-brand-grey text-brand-black"
                                }`}
                              >
                                {lang === "ar"
                                  ? `راحة: ${num(ex.restSeconds, lang)} ثانية`
                                  : `Rest: ${ex.restSeconds}s`}
                              </span>
                            </div>

                            {(lang === "ar" ? ex.notesAr : ex.notesEn) && (
                              <p
                                className={`text-[11px] font-bold ${
                                  isDarkDay ? "text-brand-accent" : "text-blue-700"
                                }`}
                              >
                                • {lang === "ar" ? ex.notesAr : ex.notesEn}
                              </p>
                            )}

                            {/* Linked Technique & Form Cues from the Training Library */}
                            {cues.length > 0 && (
                              <div
                                className={`p-2.5 rounded-xl border text-[11px] space-y-1 ${
                                  isDarkDay
                                    ? "bg-black/40 border-white/10 text-brand-grey"
                                    : "bg-brand-grey/60 border-brand-grey-mid text-brand-black/80"
                                }`}
                              >
                                <div className="font-black text-blue-700 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>
                                    {lang === "ar"
                                      ? "خطوات التكنيك والأداء الصحيح (من مكتبة التمارين):"
                                      : "Right Technique & Form Cues (Training Library):"}
                                  </span>
                                </div>
                                <ul className="space-y-0.5 ps-4 list-disc font-medium">
                                  {cues.slice(0, 3).map((cue, cIdx) => (
                                    <li key={cIdx}>{cue}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {video && (
        <Modal label={video.title} onClose={() => setVideo(null)} className="max-w-3xl">
          <div className="rounded-3xl border-2 border-brand-blue bg-brand-black text-white p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-black">{video.title}</h2>
              <button
                type="button"
                onClick={() => setVideo(null)}
                aria-label={lang === "ar" ? "إغلاق" : "Close"}
                className="p-2 rounded-xl bg-white text-brand-black"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <VideoPlayer url={video.url} title={video.title} />
          </div>
        </Modal>
      )}
    </div>
  );
}
