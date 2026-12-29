import { Video } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { ExerciseLibrary } from "./ExerciseLibrary";

export function ExerciseLibrarySection() {
  const { t } = useApp();
  return (
    <section id="exercises" className="py-20 bg-white text-brand-black border-b-4 border-brand-blue">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 space-y-2">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-navy text-white text-xs font-black uppercase tracking-wider">
            <Video className="w-3.5 h-3.5 text-brand-accent" />
            <span>{t.exercises.badge}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-black">{t.exercises.title}</h2>
        </div>
        <ExerciseLibrary />
      </div>
    </section>
  );
}
