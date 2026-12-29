import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { QuizConfig, QuizQuestion } from "../../../../shared/types";
import { Button, NumberInput } from "../../components/ui/form";
import { num } from "../../lib/format";
import { Card, Fields, FormButtons, IconButton, newId, pair, useAdmin } from "./admin";

const OPTION = pair("label", "الإجابة", "Answer");

export function QuizTab() {
  const { tx, lang, site, saveSite } = useAdmin();
  const [quiz, setQuiz] = useState<QuizConfig>(site.quizConfig);
  const best = quiz.questions.reduce((sum, q) => sum + Math.max(0, ...q.options.map((o) => o.points)), 0);

  const setQuestion = (index: number, question: QuizQuestion) =>
    setQuiz({ ...quiz, questions: quiz.questions.map((q, i) => (i === index ? question : q)) });

  return (
    <form
      onSubmit={(e: React.FormEvent) => {
        e.preventDefault();
        void saveSite({ quizConfig: quiz }, tx("تم حفظ الاختبار.", "Quiz saved."));
      }}
      className="space-y-6"
    >
      <Card title={tx("حدود المستويات", "Level thresholds")}>
        <p className="text-sm">
          {tx(`أعلى مجموع ممكن حالياً: ${num(best, lang)} نقطة.`, `Highest possible score right now: ${best} points.`)}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NumberInput
            label={tx("يبدأ المستوى المتوسط من", "Intermediate starts at")}
            required
            min={1}
            value={quiz.intermediateThreshold}
            onChange={(v) => setQuiz({ ...quiz, intermediateThreshold: v! })}
          />
          <NumberInput
            label={tx("يبدأ المستوى المتقدم من", "Advanced starts at")}
            required
            min={quiz.intermediateThreshold + 1}
            max={best}
            value={quiz.advancedThreshold}
            onChange={(v) => setQuiz({ ...quiz, advancedThreshold: v! })}
          />
        </div>
      </Card>

      {quiz.questions.map((question, qi) => (
        <Card
          key={question.id}
          title={tx(`السؤال ${num(qi + 1, lang)}`, `Question ${qi + 1}`)}
          actions={
            quiz.questions.length > 1 && (
              <Button look="danger" onClick={() => setQuiz({ ...quiz, questions: quiz.questions.filter((q) => q !== question) })}>
                <Trash2 className="w-4 h-4" />
                {tx("حذف السؤال", "Delete question")}
              </Button>
            )
          }
        >
          <Fields fields={pair("question", "السؤال", "Question")} value={question} onChange={(q) => setQuestion(qi, q)} />
          <ul className="space-y-3">
            {question.options.map((option, oi) => (
              <li key={oi} className="rounded-xl bg-brand-grey p-3 grid grid-cols-1 sm:grid-cols-[1fr_7rem_auto] gap-3 items-end">
                <Fields
                  fields={OPTION}
                  value={option}
                  onChange={(o) => setQuestion(qi, { ...question, options: question.options.map((p, i) => (i === oi ? o : p)) })}
                />
                <NumberInput
                  label={tx("النقاط", "Points")}
                  required
                  min={0}
                  max={1000}
                  value={option.points}
                  onChange={(points) =>
                    setQuestion(qi, { ...question, options: question.options.map((p, i) => (i === oi ? { ...p, points: points! } : p)) })
                  }
                />
                <IconButton
                  danger
                  label={tx("حذف الإجابة", "Delete answer")}
                  disabled={question.options.length <= 2}
                  onClick={() => setQuestion(qi, { ...question, options: question.options.filter((_, i) => i !== oi) })}
                >
                  <Trash2 className="w-4 h-4" />
                </IconButton>
              </li>
            ))}
          </ul>
          <Button
            look="light"
            onClick={() => setQuestion(qi, { ...question, options: [...question.options, { labelAr: "", labelEn: "", points: 0 }] })}
          >
            <Plus className="w-4 h-4" />
            {tx("إضافة إجابة", "Add answer")}
          </Button>
        </Card>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          look="light"
          onClick={() =>
            setQuiz({
              ...quiz,
              questions: [
                ...quiz.questions,
                {
                  id: newId("q"),
                  questionAr: "",
                  questionEn: "",
                  options: [0, 1].map((points) => ({ labelAr: "", labelEn: "", points })),
                },
              ],
            })
          }
        >
          <Plus className="w-4 h-4" />
          {tx("إضافة سؤال", "Add question")}
        </Button>
        <FormButtons save={tx("حفظ الاختبار", "Save quiz")} />
      </div>
    </form>
  );
}
