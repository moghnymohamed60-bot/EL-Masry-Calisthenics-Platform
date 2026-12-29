/** What every dashboard tab shares: the data, saving with feedback, and form pieces. */
import React, { createContext, useContext, useState } from "react";
import { ChevronDown, ChevronUp, Edit3, Plus, Save, Trash2 } from "lucide-react";
import type { SiteBundle, Subscription, User, WeeklyPlan } from "../../../../shared/types";
import { Button, Checkbox, Input, MediaInput, NumberInput, Select, TextArea } from "../../components/ui/form";
import { label, LEVELS } from "../../lib/format";

export interface AdminState {
  user: User;
  site: SiteBundle;
  subscriptions: Subscription[];
  weeklyPlans: WeeklyPlan[];
  setSubscriptions: React.Dispatch<React.SetStateAction<Subscription[]>>;
  setWeeklyPlans: React.Dispatch<React.SetStateAction<WeeklyPlan[]>>;
  setSite: (site: SiteBundle) => void;
  lang: "ar" | "en";
  /** Picks the text for the current language. */
  tx: (ar: string, en: string) => string;
  /** Runs an action, then shows the message or the error. Returns whether it worked. */
  run: (action: () => Promise<unknown>, message: string) => Promise<boolean>;
  saveSite: (updates: Partial<SiteBundle>, message?: string) => Promise<boolean>;
  busy: boolean;
  openPlanFor: (subscriptionId: string) => void;
}

const AdminContext = createContext<AdminState | null>(null);
export const AdminProvider = AdminContext.Provider;

export function useAdmin(): AdminState {
  const state = useContext(AdminContext);
  if (!state) throw new Error("useAdmin needs AdminProvider");
  return state;
}

export function useLevelOptions() {
  const { lang } = useAdmin();
  return Object.keys(LEVELS).map((value) => ({ value, label: label(LEVELS, value, lang) }));
}

export function Card({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white border-2 border-brand-grey-mid p-4 sm:p-6 space-y-5 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-black">{title}</h2>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function IconButton({ label: name, danger, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={name}
      title={name}
      {...props}
      className={`p-2.5 rounded-xl border-2 disabled:opacity-40 ${
        danger ? "border-red-300 text-red-700 hover:bg-red-50" : "border-brand-grey-mid hover:bg-brand-grey"
      }`}
    />
  );
}

export interface Field {
  key: string;
  ar: string;
  en: string;
  type?: "text" | "area" | "lines" | "number" | "image" | "video" | "check" | "select" | "ltr" | "email" | "tel" | "url";
  options?: { value: string; label: string }[];
  optional?: boolean;
  min?: number;
  max?: number;
  wide?: boolean;
}

/** A field and its translation, side by side. */
export const pair = (key: string, ar: string, en: string, extra: Partial<Field> = {}): Field[] => [
  { key: `${key}Ar`, ar: `${ar} (عربي)`, en: `${en} (Arabic)`, ...extra },
  { key: `${key}En`, ar: `${ar} (إنجليزي)`, en: `${en} (English)`, ...extra },
];

export function Fields<T extends object>({ fields, value, onChange }: { fields: Field[]; value: T; onChange: (value: T) => void }) {
  const { tx } = useAdmin();
  const record = value as Record<string, unknown>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {fields.map((f) => {
        const set = (next: unknown) => onChange({ ...value, [f.key]: next });
        const name = tx(f.ar, f.en);
        const text = String(record[f.key] ?? "");
        const dir = f.key.endsWith("Ar") ? "rtl" : f.key.endsWith("En") ? "ltr" : undefined;
        const required = !f.optional;
        let control: React.ReactNode;
        switch (f.type) {
          case "check":
            control = <Checkbox label={name} checked={Boolean(record[f.key])} onChange={set} />;
            break;
          case "number":
            control = (
              <NumberInput label={name} required={required} min={f.min} max={f.max} value={record[f.key] as number | undefined} onChange={set} />
            );
            break;
          case "image":
          case "video":
            control = <MediaInput label={name} kind={f.type} required={required} value={text} onChange={set} />;
            break;
          case "select":
            control = <Select label={name} value={text} onChange={set} options={f.options ?? []} />;
            break;
          case "area":
            control = <TextArea label={name} dir={dir} required={required} value={text} onChange={set} />;
            break;
          case "lines":
            control = <LinesInput label={name} dir={dir} value={(record[f.key] as string[]) ?? []} onChange={set} />;
            break;
          case undefined:
          case "text":
            control = <Input label={name} dir={dir} required={required} value={text} onChange={set} />;
            break;
          default:
            control = (
              <Input
                label={name}
                type={f.type === "ltr" ? "text" : f.type}
                dir="ltr"
                required={required}
                value={text}
                onChange={set}
              />
            );
        }
        return (
          <div key={f.key} className={f.wide || f.type === "image" || f.type === "video" ? "sm:col-span-2" : f.type === "check" ? "self-end pb-2" : ""}>
            {control}
          </div>
        );
      })}
    </div>
  );
}

/** One entry per line. */
export function LinesInput({ label: name, dir, value, onChange }: { label: string; dir?: string; value: string[]; onChange: (value: string[]) => void }) {
  const { tx } = useAdmin();
  const [text, setText] = useState(value.join("\n"));
  return (
    <TextArea
      label={name}
      dir={dir}
      hint={tx("كل سطر نقطة مستقلة", "One point per line")}
      value={text}
      onChange={(next) => {
        setText(next);
        onChange(next.split("\n").map((line) => line.trim()).filter(Boolean));
      }}
    />
  );
}

/** Add, edit, reorder and delete the entries of one list. Every change is saved at once. */
export function CollectionEditor<T extends object>({
  title,
  items,
  fields,
  blank,
  describe,
  image,
  onSave,
}: {
  title: string;
  items: T[];
  fields: Field[];
  blank: () => T;
  describe: (item: T) => { title: string; detail?: string };
  image?: (item: T) => string;
  onSave: (items: T[]) => Promise<boolean>;
}) {
  const { tx, busy } = useAdmin();
  const [editing, setEditing] = useState<{ index: number; draft: T } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const next = [...items];
    next[editing.index] = editing.draft;
    if (await onSave(next)) setEditing(null);
  };
  const move = (index: number, by: number) => {
    const next = [...items];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    void onSave(next);
  };

  return (
    <Card
      title={`${title} (${items.length})`}
      actions={
        !editing && (
          <Button onClick={() => setEditing({ index: items.length, draft: blank() })}>
            <Plus className="w-4 h-4" />
            {tx("إضافة", "Add")}
          </Button>
        )
      }
    >
      {editing ? (
        <form key={editing.index} onSubmit={submit} className="space-y-5">
          <Fields fields={fields} value={editing.draft} onChange={(draft) => setEditing({ ...editing, draft })} />
          <FormButtons onCancel={() => setEditing(null)} />
        </form>
      ) : items.length === 0 ? (
        <p className="text-sm">{tx("لا يوجد شيء بعد. لن يظهر هذا القسم في الموقع.", "Nothing here yet. This section stays hidden on the site.")}</p>
      ) : (
        <ul className="divide-y-2 divide-brand-grey">
          {items.map((item, index) => {
            const { title: name, detail } = describe(item);
            return (
              <li key={index} className="py-3 flex flex-wrap items-center gap-3">
                {image && <img src={image(item)} alt="" className="w-14 h-14 rounded-xl object-cover" loading="lazy" />}
                <div className="grow basis-48 min-w-0">
                  <p className="font-black break-words">{name}</p>
                  {detail && <p className="text-xs text-brand-black/70 line-clamp-2">{detail}</p>}
                </div>
                <div className="flex gap-1.5">
                  <IconButton label={`${tx("تقديم", "Move up")}: ${name}`} disabled={busy || index === 0} onClick={() => move(index, -1)}>
                    <ChevronUp className="w-4 h-4" />
                  </IconButton>
                  <IconButton label={`${tx("تأخير", "Move down")}: ${name}`} disabled={busy || index === items.length - 1} onClick={() => move(index, 1)}>
                    <ChevronDown className="w-4 h-4" />
                  </IconButton>
                  <IconButton label={`${tx("تعديل", "Edit")}: ${name}`} onClick={() => setEditing({ index, draft: item })}>
                    <Edit3 className="w-4 h-4" />
                  </IconButton>
                  <IconButton
                    danger
                    label={`${tx("حذف", "Delete")}: ${name}`}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(tx(`حذف "${name}"؟`, `Delete "${name}"?`))) void onSave(items.filter((_, i) => i !== index));
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

export function FormButtons({ onCancel, save }: { onCancel?: () => void; save?: string }) {
  const { tx, busy } = useAdmin();
  return (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" disabled={busy}>
        <Save className="w-4 h-4" />
        {busy ? tx("جاري الحفظ...", "Saving...") : (save ?? tx("حفظ", "Save"))}
      </Button>
      {onCancel && (
        <Button look="light" onClick={onCancel}>
          {tx("إلغاء", "Cancel")}
        </Button>
      )}
    </div>
  );
}

let counter = 0;
/** An id for a new entry. */
export const newId = (prefix: string) => `${prefix}-${Date.now()}-${counter++}`;
