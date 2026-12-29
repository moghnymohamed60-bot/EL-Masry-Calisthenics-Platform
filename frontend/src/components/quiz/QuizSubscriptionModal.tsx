import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, MessageCircle, ShieldCheck, Trophy, UserCheck, X } from "lucide-react";
import { calculatePlanPrice, formatCurrencyPrice } from "../../../../shared/pricing";
import { classifyAthleteLevel, scoreQuizAnswers } from "../../../../shared/quiz";
import type { AthleteLevel, Subscription } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { api, ApiError, errorMessage } from "../../lib/api";
import { label, LEVELS, num, PAYMENT_METHODS, whatsappLink } from "../../lib/format";
import { Modal } from "../ui/Modal";

const LEVEL_TEXT: Record<AthleteLevel, { ar: string; en: string; color: string }> = {
  BEGINNER: {
    ar: "تركيزنا في المرحلة الأولى سيكون على التأسيس السليم، بناء القوة الأساسية في العقلة والمتوازي والضغط، وتقوية المفاصل والأوتار للوصول لأول مهاراتك بأمان.",
    en: "Your program will focus on joint strength, strict pulling and pushing, core compression, and unlocking your first clean skills.",
    color: "from-brand-navy to-brand-black border-2 border-brand-grey",
  },
  INTERMEDIATE: {
    ar: "لديك أساس بدني قوي! جدولك سيركز على القوة الانفجارية لإتقان الماصل أب، الهاند ستاند الحر، والبدء في تدرجات الفرونت ليفر والبلانش.",
    en: "You have a solid foundation! Your weekly plan targets explosive muscle-ups, freestanding handstand balance, and tuck progressions.",
    color: "from-blue-700 to-brand-royal border-2 border-white",
  },
  ADVANCED: {
    ar: "مستوى احترافي! خطتك مصممة بأسلوب أبطال البطولات لإتقان الثبات الكامل (Straddle/Full Planche & Front Lever) وزيادة قوة التحمل العالي.",
    en: "Elite level! Your plan focuses on straddle and full planche, full front lever holds, and dynamic combinations.",
    color: "from-brand-black via-brand-navy to-brand-blue border-2 border-brand-blue",
  },
};

const EMPTY_FORM = {
  clientName: "",
  clientPhone: "",
  clientEmail: "",
  password: "",
  age: "",
  heightCm: "",
  weightKg: "",
  goal: "",
  injuries: "",
};

function Field({
  title,
  ...props
}: { title: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs text-white/80 mb-1">
        {title}
        {props.required && " *"}
      </label>
      <input
        id={id}
        {...props}
        className="w-full rounded-xl bg-black/50 border border-white/20 focus:border-brand-blue px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/45 outline-none"
      />
    </div>
  );
}

export function QuizSubscriptionModal() {
  const { isQuizModalOpen, pricingPlans } = useApp();
  return isQuizModalOpen && pricingPlans.length > 0 ? <QuizDialog /> : null;
}

function QuizDialog() {
  const { lang, currency, pricingPlans, quizConfig, siteConfig, selectedPlanForQuiz, setSelectedPlanForQuiz, setIsQuizModalOpen } =
    useApp();
  const ar = lang === "ar";
  const questions = quizConfig.questions;
  const plan =
    pricingPlans.find((p) => p.id === selectedPlanForQuiz?.id) ??
    pricingPlans.find((p) => p.isBestValue) ??
    pricingPlans[0];

  const [step, setStep] = useState<"FORM" | "QUIZ" | "RESULT">("FORM");
  const [questionIndex, setQuestionIndex] = useState(0);
  /** Question id to the index of the chosen option. */
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [form, setForm] = useState(EMPTY_FORM);
  const [paymentMethod, setPaymentMethod] = useState<"WHATSAPP" | "INSTAPAY">("WHATSAPP");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ code: string; text: string } | null>(null);
  const [done, setDone] = useState<Subscription | null>(null);

  // Each step starts at its top, with the heading announced to screen readers.
  const heading = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);
  useEffect(() => {
    if (firstStep.current) firstStep.current = false;
    else heading.current?.focus();
  }, [step, questionIndex, done]);

  const close = () => setIsQuizModalOpen(false);
  const set = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const price = formatCurrencyPrice(calculatePlanPrice(plan.priceEgp, currency, plan.overrides), currency, lang);
  const score = scoreQuizAnswers(questions, answers) ?? 0;
  const level = classifyAthleteLevel(score, quizConfig.intermediateThreshold, quizConfig.advancedThreshold);
  const question = questions[questionIndex];

  const choose = (optionIndex: number) => {
    setAnswers((a) => ({ ...a, [question.id]: optionIndex }));
    if (questionIndex + 1 < questions.length) setQuestionIndex(questionIndex + 1);
    else setStep("RESULT");
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const { subscription } = await api.signUp({
        ...form,
        quizAnswers: answers,
        planId: plan.id,
        currencyCode: currency.code,
        paymentMethod,
        locale: lang,
      });
      setDone(subscription);
    } catch (err) {
      setError({ code: err instanceof ApiError ? err.code : "", text: errorMessage(err, lang) });
    } finally {
      setSubmitting(false);
    }
  };

  const message = ar
    ? `مرحباً كابتن المصري 💪\nأرغب في تأكيد اشتراكي في التدريب الأونلاين:\n• الاسم: ${form.clientName}\n• الباقة: ${plan.labelAr}\n• المستوى: ${LEVELS[level].ar} (${score} نقطة)\n• المبلغ: ${price}\n• طريقة الدفع: ${PAYMENT_METHODS[paymentMethod].ar}`
    : `Hello Coach EL Masry 💪\nI want to confirm my online coaching subscription:\n• Name: ${form.clientName}\n• Plan: ${plan.labelEn}\n• Level: ${LEVELS[level].en} (${score} points)\n• Price: ${price}\n• Payment: ${PAYMENT_METHODS[paymentMethod].en}`;

  const title =
    step === "FORM"
      ? ar
        ? "الخطوة ١: بياناتك والباقة"
        : "Step 1: Your details and plan"
      : step === "QUIZ"
        ? ar
          ? "الخطوة ٢: اختبار المستوى"
          : "Step 2: Level quiz"
        : ar
          ? "الخطوة ٣: النتيجة وتأكيد الاشتراك"
          : "Step 3: Your result and confirmation";

  return (
    <Modal label={ar ? "اختبار المستوى والاشتراك" : "Level quiz and subscription"} onClose={close} keepOnBackdropClick>
      <div className="rounded-3xl border-2 border-brand-blue bg-brand-black text-white">
        <div className="sticky top-0 z-10 rounded-t-3xl flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-white/15 bg-gradient-to-r from-brand-navy via-brand-royal to-brand-black">
          <div>
            <h2 ref={heading} tabIndex={-1} className="font-black text-base sm:text-lg outline-none">
              {title}
            </h2>
            <p className="text-xs text-brand-grey font-semibold mt-2.5">
              {ar ? plan.labelAr : plan.labelEn}{" "}
              <span className="text-white bg-brand-royal border border-brand-blue px-2 py-0.5 rounded font-black">{price}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={ar ? "إغلاق" : "Close"}
            className="p-2 rounded-xl bg-white text-brand-black hover:bg-brand-grey"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-8">
          {step === "FORM" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setQuestionIndex(0);
                setStep("QUIZ");
              }}
              className="space-y-4"
            >
              <fieldset>
                <legend className="text-xs font-semibold text-white/80 mb-2">
                  {ar ? "اختر مدة الاشتراك:" : "Choose the plan length:"}
                </legend>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {pricingPlans.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={p.id === plan.id}
                      onClick={() => setSelectedPlanForQuiz(p)}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        p.id === plan.id
                          ? "border-brand-blue bg-brand-blue/25 shadow-glow"
                          : "border-white/15 bg-white/5 text-white/80 hover:border-white/40"
                      }`}
                    >
                      <span className="block text-xs font-bold">{ar ? p.labelAr : p.labelEn}</span>
                      <span className="block text-[11px] text-brand-accent font-semibold mt-0.5">
                        {formatCurrencyPrice(calculatePlanPrice(p.priceEgp, currency, p.overrides), currency, lang)}
                      </span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  title={ar ? "الاسم بالكامل" : "Full name"}
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  value={form.clientName}
                  onChange={set("clientName")}
                />
                <Field
                  title={ar ? "رقم الواتساب مع كود الدولة" : "WhatsApp number with country code"}
                  type="tel"
                  required
                  dir="ltr"
                  autoComplete="tel"
                  pattern="\+?[0-9\s\(\)\-]{8,25}"
                  placeholder="+20 10..."
                  value={form.clientPhone}
                  onChange={set("clientPhone")}
                />
                <Field
                  title={ar ? "البريد الإلكتروني" : "Email"}
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="email"
                  value={form.clientEmail}
                  onChange={set("clientEmail")}
                />
                <Field
                  title={ar ? "كلمة مرور لحسابك (٨ أحرف على الأقل)" : "Account password (at least 8 characters)"}
                  type="password"
                  required
                  minLength={8}
                  dir="ltr"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={set("password")}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field title={ar ? "العمر" : "Age"} type="number" min={12} max={99} value={form.age} onChange={set("age")} />
                <Field title={ar ? "الطول (سم)" : "Height (cm)"} type="number" min={100} max={230} step="any" value={form.heightCm} onChange={set("heightCm")} />
                <Field title={ar ? "الوزن (كجم)" : "Weight (kg)"} type="number" min={30} max={250} step="any" value={form.weightKg} onChange={set("weightKg")} />
              </div>
              <Field
                title={ar ? "هدفك الأساسي من التدريب" : "Main training goal"}
                maxLength={1000}
                placeholder={ar ? "مثال: إتقان الماصل أب والهاند ستاند" : "e.g. muscle-up and handstand"}
                value={form.goal}
                onChange={set("goal")}
              />
              <Field
                title={ar ? "هل لديك إصابات أو ملاحظات صحية؟" : "Any injuries or health notes?"}
                maxLength={2000}
                value={form.injuries}
                onChange={set("injuries")}
              />

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-700 to-blue-600 hover:brightness-110 font-bold text-sm sm:text-base shadow-glow flex items-center justify-center gap-2"
              >
                <span>
                  {ar
                    ? `ابدأ اختبار المستوى (${num(questions.length, lang)} أسئلة)`
                    : `Start the level quiz (${questions.length} questions)`}
                </span>
                {ar ? <ArrowLeft className="w-5 h-5" /> : <ArrowRight className="w-5 h-5" />}
              </button>
              <p className="text-center text-xs text-white/75">
                {ar ? "لديك حساب بالفعل؟ " : "Already have an account? "}
                <Link to="/client" onClick={close} className="font-bold text-brand-accent underline">
                  {ar ? "سجل الدخول" : "Sign in"}
                </Link>
              </p>
            </form>
          )}

          {step === "QUIZ" && question && (
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs text-white/75 mb-2">
                  <span>
                    {ar
                      ? `السؤال ${num(questionIndex + 1, lang)} من ${num(questions.length, lang)}`
                      : `Question ${questionIndex + 1} of ${questions.length}`}
                  </span>
                </div>
                <progress
                  value={questionIndex + 1}
                  max={questions.length}
                  aria-label={ar ? "التقدم في الاختبار" : "Quiz progress"}
                  className="quiz-progress"
                />
              </div>
              <h3 className="text-lg sm:text-xl font-bold leading-snug">
                {ar ? question.questionAr : question.questionEn}
              </h3>
              <div className="space-y-2.5">
                {question.options.map((option, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={answers[question.id] === i}
                    onClick={() => choose(i)}
                    className={`w-full text-start p-4 rounded-2xl border text-sm sm:text-base font-medium transition-all ${
                      answers[question.id] === i
                        ? "border-brand-blue bg-brand-blue/25 shadow-glow"
                        : "border-white/15 bg-white/5 hover:bg-white/10 hover:border-brand-blue/50"
                    }`}
                  >
                    {ar ? option.labelAr : option.labelEn}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => (questionIndex > 0 ? setQuestionIndex(questionIndex - 1) : setStep("FORM"))}
                className="px-4 py-2.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-sm"
              >
                {ar ? "السابق" : "Back"}
              </button>
            </div>
          )}

          {step === "RESULT" && (
            <div className="space-y-6">
              <div className={`p-6 rounded-2xl bg-gradient-to-br ${LEVEL_TEXT[level].color}`}>
                <div className="flex items-center gap-3 mb-2">
                  <Trophy className="w-8 h-8 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white/85">{ar ? "مستواك" : "Your level"}</p>
                    <h3 className="text-2xl font-black">
                      {label(LEVELS, level, lang)} ({num(score, lang)} {ar ? "نقطة" : "points"})
                    </h3>
                  </div>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">{LEVEL_TEXT[level][lang]}</p>
              </div>

              {done ? (
                <div role="status" className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/15 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <h3 className="font-bold text-base">
                    {ar ? "تم تسجيل طلبك وإنشاء حسابك" : "Your request is saved and your account is ready"}
                  </h3>
                  <p className="text-sm text-white/90">
                    {ar
                      ? "الخطوة الأخيرة: أرسل طلبك للكابتن على واتساب لتأكيد الدفع. يبدأ اشتراكك بعد أن يؤكد الكابتن الدفع."
                      : "Last step: send your request to the coach on WhatsApp to arrange payment. Your subscription starts once the coach confirms it."}
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={whatsappLink(siteConfig.contact.whatsappNumber, message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 font-bold text-sm flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{ar ? "أرسل على واتساب" : "Send on WhatsApp"}</span>
                    </a>
                    <Link
                      to="/client"
                      className="px-5 py-3 rounded-xl bg-white hover:bg-brand-grey text-brand-black font-bold text-sm flex items-center gap-2"
                    >
                      <UserCheck className="w-4 h-4 text-brand-blue" />
                      <span>{ar ? "افتح حسابي" : "Open my account"}</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <dl className="p-4 rounded-2xl border border-white/15 bg-white/5 space-y-2 text-xs sm:text-sm">
                    {[
                      [ar ? "المتدرب" : "Athlete", form.clientName],
                      [ar ? "الباقة" : "Plan", ar ? plan.labelAr : plan.labelEn],
                      [ar ? "المبلغ" : "Price", price],
                    ].map(([key, value]) => (
                      <div key={key} className="flex justify-between gap-4">
                        <dt className="text-white/75">{key}</dt>
                        <dd className="font-bold text-end">{value}</dd>
                      </div>
                    ))}
                  </dl>
                  <fieldset>
                    <legend className="text-xs font-semibold text-white/80 mb-2">
                      {ar ? "كيف تفضل الدفع؟" : "How would you like to pay?"}
                    </legend>
                    <div className="grid grid-cols-2 gap-2">
                      {(["WHATSAPP", "INSTAPAY"] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          aria-pressed={paymentMethod === method}
                          onClick={() => setPaymentMethod(method)}
                          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                            paymentMethod === method
                              ? "border-brand-blue bg-brand-blue/25"
                              : "border-white/15 bg-white/5 text-white/80 hover:text-white"
                          }`}
                        >
                          <CreditCard className="w-3.5 h-3.5 text-brand-accent shrink-0" />
                          <span>{label(PAYMENT_METHODS, method, lang)}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                  {error && (
                    <div role="alert" className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-100 text-sm font-medium space-y-2">
                      <p>{error.text}</p>
                      {error.code === "EMAIL_TAKEN" && (
                        <Link to="/client?tab=subscription" onClick={close} className="inline-block font-black underline">
                          {ar ? "سجل الدخول وجدد من حسابك" : "Sign in and renew from your account"}
                        </Link>
                      )}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={submit}
                    className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 font-black text-sm sm:text-base shadow-glow flex items-center justify-center gap-2.5"
                  >
                    <ShieldCheck className="w-5 h-5" />
                    <span>
                      {submitting
                        ? ar
                          ? "جاري الحفظ..."
                          : "Saving..."
                        : ar
                          ? "تأكيد الاشتراك وإنشاء الحساب"
                          : "Confirm and create my account"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("FORM")}
                    className="w-full py-2.5 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-sm"
                  >
                    {ar ? "تعديل البيانات" : "Edit my details"}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
