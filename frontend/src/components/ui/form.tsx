/** Form controls for the light pages: the client's account and the dashboard. */
import React, { useId, useState } from "react";
import { Upload } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api, errorMessage } from "../../lib/api";
import { uploadImage } from "../../lib/images";

const CONTROL =
  "w-full rounded-xl bg-white border-2 border-brand-grey-mid focus:border-brand-blue px-3.5 py-2.5 text-base sm:text-sm font-bold text-brand-black placeholder:text-brand-grey-dark placeholder:font-medium outline-none disabled:opacity-60";

type Labelled<T> = Omit<T, "onChange" | "value"> & {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
};

function Wrap({ id, label, hint, required, children }: { id: string; label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs font-black text-brand-black mb-1.5">
        {label}
        {required && " *"}
      </label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-brand-black/70">{hint}</p>}
    </div>
  );
}

export function Input({ label, hint, onChange, className = "", ...props }: Labelled<React.InputHTMLAttributes<HTMLInputElement>>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} required={props.required}>
      <input id={id} {...props} onChange={(e) => onChange(e.target.value)} className={`${CONTROL} ${className}`} />
    </Wrap>
  );
}

export function TextArea({ label, hint, onChange, ...props }: Labelled<React.TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} required={props.required}>
      <textarea id={id} rows={3} {...props} onChange={(e) => onChange(e.target.value)} className={CONTROL} />
    </Wrap>
  );
}

export function Select({
  label,
  hint,
  onChange,
  options,
  ...props
}: Labelled<React.SelectHTMLAttributes<HTMLSelectElement>> & { options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <Wrap id={id} label={label} hint={hint} required={props.required}>
      <select id={id} {...props} onChange={(e) => onChange(e.target.value)} className={CONTROL}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

export function Checkbox({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-bold cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="w-5 h-5 accent-brand-blue shrink-0"
      />
      <span>{label}</span>
    </label>
  );
}

const BUTTONS = {
  primary: "bg-blue-600 hover:bg-brand-navy text-white",
  dark: "bg-brand-black hover:bg-blue-600 text-white",
  light: "bg-white hover:bg-brand-grey text-brand-black border-2 border-brand-grey-mid",
  danger: "bg-white hover:bg-red-600 hover:text-white text-red-700 border-2 border-red-300",
};

export function Button({
  look = "primary",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof BUTTONS }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all disabled:opacity-60 ${BUTTONS[look]} ${className}`}
    />
  );
}

export function Notice({ kind, children }: { kind: "error" | "success" | "info"; children: React.ReactNode }) {
  const look = {
    error: "bg-red-50 border-red-300 text-red-800",
    success: "bg-emerald-50 border-emerald-400 text-emerald-900",
    info: "bg-blue-50 border-blue-300 text-blue-900",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`p-3.5 rounded-xl border-2 text-sm font-bold ${look}`}>
      {children}
    </div>
  );
}

/** A photo or video address that can be typed, or filled by uploading a file. */
export function MediaInput({
  label,
  hint,
  value,
  onChange,
  kind = "image",
  required,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  kind?: "image" | "video";
  required?: boolean;
}) {
  const { lang } = useApp();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      onChange(kind === "image" ? await uploadImage(file) : await api.upload(file, "video"));
    } catch (err) {
      setError(errorMessage(err, lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Wrap id={id} label={label} hint={hint} required={required}>
      <div className="flex gap-2 items-center">
        {kind === "image" && value && (
          <img src={value} alt="" className="w-11 h-11 rounded-lg object-cover border-2 border-brand-grey-mid shrink-0" />
        )}
        <input
          id={id}
          dir="ltr"
          value={value}
          required={required}
          onChange={(e) => onChange(e.target.value)}
          placeholder={kind === "video" ? "https://youtu.be/..." : "https://..."}
          className={CONTROL}
        />
        <label className="relative shrink-0 inline-flex items-center gap-1.5 px-3.5 py-3 rounded-xl bg-brand-black hover:bg-blue-600 text-white text-xs font-black cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-brand-accent">
          <Upload className="w-4 h-4" />
          <span>{busy ? (lang === "ar" ? "جاري الرفع..." : "Uploading...") : lang === "ar" ? "رفع" : "Upload"}</span>
          <input
            type="file"
            aria-label={`${label}: ${lang === "ar" ? "رفع ملف" : "upload a file"}`}
            accept={kind === "video" ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
            disabled={busy}
            className="absolute inset-0 opacity-0 w-full cursor-pointer"
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-xs font-bold text-red-700">
          {error}
        </p>
      )}
    </Wrap>
  );
}

/** Keeps what is typed as text, so clearing the box does not turn into a zero. */
export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  label: string;
  hint?: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const shown = text === "" || Number(text) === value ? text : String(value ?? "");
  return (
    <Input
      type="number"
      dir="ltr"
      {...props}
      value={shown}
      onChange={(next) => {
        setText(next);
        // A required box left empty stops the form from being sent.
        if (next !== "") onChange(Number(next));
        else if (!props.required) onChange(undefined);
      }}
    />
  );
}
