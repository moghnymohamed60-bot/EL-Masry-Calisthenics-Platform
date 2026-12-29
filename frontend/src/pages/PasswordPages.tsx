import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { useApp } from "../context/AppContext";
import { api, errorMessage } from "../lib/api";

const INPUT =
  "w-full rounded-xl bg-black/50 border border-white/20 focus:border-brand-blue px-3.5 py-3 text-base text-white outline-none";
const BUTTON =
  "w-full py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-black";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-brand-black text-white">
      <Navbar />
      <main className="px-4 py-16">
        <div className="max-w-md mx-auto rounded-3xl border-2 border-brand-blue bg-brand-navy p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl font-black">{title}</h1>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

const ErrorBox = ({ children }: { children: React.ReactNode }) => (
  <p role="alert" className="p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-100 text-sm">
    {children}
  </p>
);

export function ForgotPasswordPage() {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      await api.forgotPassword(email);
      setState("sent");
    } catch (err) {
      setError(errorMessage(err, lang));
      setState("idle");
    }
  };

  return (
    <Card title={ar ? "نسيت كلمة المرور؟" : "Forgot your password?"}>
      {state === "sent" ? (
        <p role="status" className="leading-relaxed">
          {ar
            ? "إذا كان لهذا البريد حساب، ستصلك رسالة بها رابط لاختيار كلمة مرور جديدة. الرابط صالح لمدة ساعة. راجع مجلد الرسائل غير المرغوبة إن لم تجدها."
            : "If this address has an account, you will get an email with a link to choose a new password. The link works for one hour. Check your spam folder if you do not see it."}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-bold">
            <span>{ar ? "البريد الإلكتروني لحسابك" : "Your account email"}</span>
            <input
              type="email"
              required
              autoComplete="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={INPUT}
            />
          </label>
          {error && <ErrorBox>{error}</ErrorBox>}
          <button type="submit" disabled={state === "sending"} className={BUTTON}>
            {ar ? "إرسال الرابط" : "Send the link"}
          </button>
        </form>
      )}
      <Link to="/client" className="block text-center text-sm font-bold text-brand-accent hover:text-white">
        {ar ? "العودة لتسجيل الدخول" : "Back to sign in"}
      </Link>
    </Card>
  );
}

export function ResetPasswordPage() {
  const { lang } = useApp();
  const ar = lang === "ar";
  // The token is in the hash, which browsers never send to a server.
  const [token] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("token"));
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("saving");
    setError("");
    try {
      await api.resetPassword(token!, password);
      window.history.replaceState(null, "", window.location.pathname);
      setState("done");
    } catch (err) {
      setError(errorMessage(err, lang));
      setState("idle");
    }
  };

  return (
    <Card title={ar ? "اختر كلمة مرور جديدة" : "Choose a new password"}>
      {state === "done" ? (
        <>
          <p role="status">{ar ? "تم حفظ كلمة المرور الجديدة." : "Your new password is saved."}</p>
          <Link to="/client" className={`${BUTTON} block text-center`}>
            {ar ? "تسجيل الدخول" : "Sign in"}
          </Link>
        </>
      ) : !token ? (
        <ErrorBox>{ar ? "الرابط غير مكتمل." : "This link is incomplete."}</ErrorBox>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <label className="block space-y-1.5 text-sm font-bold">
            <span>{ar ? "كلمة المرور الجديدة (٨ أحرف على الأقل)" : "New password (at least 8 characters)"}</span>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={INPUT}
            />
          </label>
          {error && <ErrorBox>{error}</ErrorBox>}
          <button type="submit" disabled={state === "saving"} className={BUTTON}>
            {ar ? "حفظ كلمة المرور" : "Save password"}
          </button>
        </form>
      )}
      {state !== "done" && (
        <Link to="/forgot-password" className="block text-center text-sm font-bold text-brand-accent hover:text-white">
          {ar ? "طلب رابط جديد" : "Request a new link"}
        </Link>
      )}
    </Card>
  );
}
