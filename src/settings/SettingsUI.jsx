// Shared settings form controls. Save over your existing form-components file;
// every export name and prop is unchanged, with a few optional additions (marked NEW).
import { forwardRef } from "react";
import { AlertCircle, Check, CheckCircle2, Info, Loader2, XCircle } from "lucide-react";

const RING = "focus-visible:outline-none focus-visible:border-[#6845F5] focus-visible:ring-4 focus-visible:ring-[#6845F5]/15";
const CONTROL = `w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#171A2E] outline-none transition placeholder:text-[#9AA0B6] disabled:cursor-not-allowed disabled:bg-[#F7F8FC] disabled:text-[#9AA0B6] ${RING}`;

export function SectionHeading({ title, description, id }) {
  return (
    <div className="mb-7" id={id}>
      <h3 className="text-lg font-extrabold text-[#171A2E]">{title}</h3>
      {description && <p className="mt-1 text-sm leading-6 text-[#777D91]">{description}</p>}
    </div>
  );
}

export function Field({ label, hint, error, children, id, hintId }) {
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-sm font-bold text-[#171A2E]">{label}</label>
      {children}
      {hint && <p id={hintId} className="text-xs leading-5 text-[#777D91]">{hint}</p>}
      {/* NEW: pass `error` to show a message and pass `invalid` to the input */}
      {error && <p id={id ? `${id}-error` : undefined} role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-[#E5484D]"><XCircle size={14} aria-hidden="true" />{error}</p>}
    </div>
  );
}

const describedBy = (id, hintId, invalid) => [hintId, invalid && id ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;

export const TextInput = forwardRef(function TextInput({ className = "", id, hintId, invalid = false, ...props }, ref) {
  return (
    <input
      ref={ref}
      id={id}
      aria-describedby={describedBy(id, hintId, invalid)}
      aria-invalid={invalid || undefined}
      {...props}
      className={`${CONTROL} ${invalid ? "border-[#E5484D]" : "border-[#E8EAF3] hover:border-[#D3C9FF]"} ${className}`}
    />
  );
});

export const SelectInput = forwardRef(function SelectInput({ className = "", children, id, hintId, invalid = false, ...props }, ref) {
  return (
    <select
      ref={ref}
      id={id}
      aria-describedby={describedBy(id, hintId, invalid)}
      aria-invalid={invalid || undefined}
      {...props}
      className={`${CONTROL} ${invalid ? "border-[#E5484D]" : "border-[#E8EAF3] hover:border-[#D3C9FF]"} ${className}`}
    >
      {children}
    </select>
  );
});

export function Toggle({ label, description, checked, onChange, disabled = false, id }) {
  return (
    <div className="flex items-center justify-between gap-5 border-b border-[#EEF0F7] py-4 last:border-0">
      <div className="min-w-0">
        <p id={id} className="text-sm font-bold text-[#171A2E]">{label}</p>
        {description && <p id={id ? `${id}-desc` : undefined} className="mt-1 text-xs leading-5 text-[#777D91]">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        aria-describedby={id && description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#6845F5]/25 disabled:cursor-not-allowed disabled:opacity-50 ${checked ? "bg-[#6845F5]" : "bg-[#CBD0E1]"}`}
      >
        <span className={`absolute left-0 top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}

const TONES = {
  amber: { box: "border-[#FFE2A8] bg-[#FFF8E8] text-[#6B4100]", Icon: AlertCircle },
  blue: { box: "border-[#D9D0FF] bg-[#F1EDFF] text-[#3B2399]", Icon: Info },
  green: { box: "border-[#BDEBDA] bg-[#E3F7F0] text-[#0B6049]", Icon: CheckCircle2 }, // NEW
  red: { box: "border-[#F6C9CB] bg-[#FDECEC] text-[#8F1F24]", Icon: XCircle },        // NEW
};

export function Notice({ children, tone = "amber" }) {
  const { box, Icon } = TONES[tone] || TONES.amber;
  return (
    <div className={`flex gap-3 rounded-xl border p-4 text-sm ${box}`} role={tone === "red" ? "alert" : "status"}>
      <Icon className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
      <div className="leading-6">{children}</div>
    </div>
  );
}

// NEW: sticky save bar for tabs that save themselves. Use inside a <form onSubmit={...}>.
export function SaveBar({ isDirty, isSaving = false, onDiscard, disabled = false }) {
  const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
  return (
    <div className="sticky bottom-0 -mx-6 -mb-6 flex items-center justify-between gap-3 border-t border-[#EEF0F7] bg-white/90 px-6 py-4 backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8">
      <button type="button" onClick={onDiscard} disabled={!isDirty || isSaving} className={`rounded-lg px-2 py-1 text-sm font-semibold text-[#777D91] hover:text-[#E5484D] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}>Discard changes</button>
      <button type="submit" disabled={!isDirty || isSaving || disabled} className={`flex items-center gap-2 rounded-xl bg-[#6845F5] px-8 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${focus}`}>
        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
        {isSaving ? "Saving…" : isDirty ? "Save changes" : "All saved"}
      </button>
    </div>
  );
}