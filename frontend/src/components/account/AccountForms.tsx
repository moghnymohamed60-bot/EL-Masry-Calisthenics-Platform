import React, { useState } from "react";
import { Link } from "react-router-dom";
import type { User } from "../../../../shared/types";
import { useApp } from "../../context/AppContext";
import { api, errorMessage } from "../../lib/api";
import { uploadImage } from "../../lib/images";
import { Button, Input, Notice } from "../ui/form";

export function LoginForm({ onSuccess }: { onSuccess: () => Promise<void> }) {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.login(email, password);
      await onSuccess();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      <Input label={ar ? "البريد الإلكتروني" : "Email"} type="email" required dir="ltr" autoComplete="username" value={email} onChange={setEmail} />
      <Input label={ar ? "كلمة المرور" : "Password"} type="password" required dir="ltr" autoComplete="current-password" value={password} onChange={setPassword} />
      <Button type="submit" disabled={busy} className="w-full py-4">
        {busy ? (ar ? "جاري الدخول..." : "Signing in...") : ar ? "تسجيل الدخول" : "Sign in"}
      </Button>
      <Link to="/forgot-password" className="block text-center text-sm font-bold text-blue-700 underline">
        {ar ? "نسيت كلمة المرور؟" : "Forgot your password?"}
      </Link>
    </form>
  );
}

export function ChangePasswordForm({ onDone }: { onDone?: () => Promise<void> }) {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      await api.changePassword(current, next);
      setCurrent("");
      setNext("");
      setSaved(true);
      await onDone?.();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Notice kind="error">{error}</Notice>}
      {saved && <Notice kind="success">{ar ? "تم تغيير كلمة المرور." : "Your password is changed."}</Notice>}
      <Input label={ar ? "كلمة المرور الحالية" : "Current password"} type="password" required dir="ltr" autoComplete="current-password" value={current} onChange={setCurrent} />
      <Input
        label={ar ? "كلمة المرور الجديدة (٨ أحرف على الأقل)" : "New password (at least 8 characters)"}
        type="password"
        required
        minLength={8}
        dir="ltr"
        autoComplete="new-password"
        value={next}
        onChange={setNext}
      />
      <Button type="submit" look="dark" disabled={busy}>
        {ar ? "تغيير كلمة المرور" : "Change password"}
      </Button>
    </form>
  );
}

/** Shown instead of the account until a temporary password is replaced. */
export function ForcedPasswordChange({ onDone }: { onDone: () => Promise<void> }) {
  const { lang } = useApp();
  return (
    <div className="max-w-md mx-auto rounded-3xl border-4 border-brand-black bg-white p-6 sm:p-8 space-y-5">
      <h1 className="text-2xl font-black">{lang === "ar" ? "اختر كلمة مرور خاصة بك" : "Choose your own password"}</h1>
      <p className="text-sm">
        {lang === "ar"
          ? "كلمة المرور الحالية مؤقتة. غيّرها للمتابعة."
          : "Your current password is temporary. Change it to continue."}
      </p>
      <ChangePasswordForm onDone={onDone} />
    </div>
  );
}

const text = (value: string | number | undefined) => (value === undefined ? "" : String(value));

export function ProfileForm({ user, onSaved }: { user: User; onSaved: () => Promise<void> }) {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    phone: text(user.phone),
    age: text(user.age),
    heightCm: text(user.heightCm),
    weightKg: text(user.weightKg),
    goal: text(user.goal),
    injuries: text(user.injuries),
    photoUrl: text(user.photoUrl),
    currentPassword: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (value: string) => setForm((f) => ({ ...f, [key]: value })),
  });
  const emailChanged = form.email.trim().toLowerCase() !== user.email;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const { currentPassword, ...profile } = form;
      await api.updateProfile({ ...profile, locale: lang, ...(emailChanged && { currentPassword }) });
      setForm((f) => ({ ...f, currentPassword: "" }));
      setSaved(true);
      await onSaved();
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <PhotoField {...field("photoUrl")} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input label={ar ? "الاسم" : "Name"} required minLength={2} maxLength={100} autoComplete="name" {...field("name")} />
        <Input label={ar ? "البريد الإلكتروني" : "Email"} type="email" required dir="ltr" autoComplete="email" {...field("email")} />
        <Input label={ar ? "رقم الواتساب" : "WhatsApp number"} type="tel" required dir="ltr" autoComplete="tel" pattern="\+?[0-9\s\(\)\-]{8,25}" {...field("phone")} />
      </div>
      {emailChanged && (
        <Input
          label={ar ? "كلمة المرور الحالية (لتغيير البريد)" : "Current password (needed to change your email)"}
          type="password"
          required
          dir="ltr"
          autoComplete="current-password"
          {...field("currentPassword")}
        />
      )}
      {user.role === "CLIENT" && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <Input label={ar ? "العمر" : "Age"} type="number" min={12} max={99} {...field("age")} />
            <Input label={ar ? "الطول (سم)" : "Height (cm)"} type="number" min={100} max={230} step="any" {...field("heightCm")} />
            <Input label={ar ? "الوزن (كجم)" : "Weight (kg)"} type="number" min={30} max={250} step="any" {...field("weightKg")} />
          </div>
          <Input label={ar ? "هدفك التدريبي" : "Training goal"} maxLength={1000} {...field("goal")} />
          <Input label={ar ? "إصابات أو ملاحظات صحية" : "Injuries or health notes"} maxLength={2000} {...field("injuries")} />
        </>
      )}
      {error && <Notice kind="error">{error}</Notice>}
      {saved && <Notice kind="success">{ar ? "تم حفظ بياناتك." : "Your details are saved."}</Notice>}
      <Button type="submit" disabled={busy}>
        {busy ? (ar ? "جاري الحفظ..." : "Saving...") : ar ? "حفظ البيانات" : "Save my details"}
      </Button>
    </form>
  );
}

function PhotoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { lang } = useApp();
  const ar = lang === "ar";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      <p className="text-xs font-black">{ar ? "الصورة الشخصية" : "Profile photo"}</p>
      <div className="flex flex-wrap items-center gap-3">
        {value && <img src={value} alt="" className="w-20 h-20 rounded-2xl object-cover border-2 border-brand-blue" />}
        <input
          type="file"
          aria-label={ar ? "اختر صورة شخصية" : "Choose a profile photo"}
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          className="text-xs font-bold max-w-full"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true);
            setError("");
            try {
              onChange(await uploadImage(file));
            } catch (err) {
              setError(errorMessage(err, lang));
            } finally {
              setBusy(false);
            }
          }}
        />
        {value && (
          <Button look="light" onClick={() => onChange("")}>
            {ar ? "إزالة الصورة" : "Remove photo"}
          </Button>
        )}
      </div>
      {busy && <p role="status" className="text-xs">{ar ? "جاري الرفع..." : "Uploading..."}</p>}
      {error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}
