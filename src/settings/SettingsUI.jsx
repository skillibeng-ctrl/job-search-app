import { forwardRef, useId } from "react";
import { AlertCircle } from "lucide-react";

export function SectionHeading({ title, description, id }) {
  return (
    <div className="mb-7" id={id}>
      <h3 className="text-lg font-bold text-gray-900">{title}</h3>
      <p className="mt-1 text-sm text-gray-500">{description}</p>
    </div>
  );
}

export function Field({ label, hint, children, id, hintId }) {
  return (
    <div className="min-w-0 space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-gray-700">
        {label}
      </label>
      {children}
      {hint && (
        <p id={hintId} className="text-xs leading-5 text-gray-500">
          {hint}
        </p>
      )}
    </div>
  );
}

export const TextInput = forwardRef(function TextInput(
  { className = "", id, hintId, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      id={id}
      aria-describedby={hintId}
      {...props}
      className={`w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
    />
  );
});

export const SelectInput = forwardRef(function SelectInput(
  { className = "", children, id, hintId, ...props },
  ref
) {
  return (
    <select
      ref={ref}
      id={id}
      aria-describedby={hintId}
      {...props}
      className={`w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 ${className}`}
    >
      {children}
    </select>
  );
});

export function Toggle({ label, description, checked, onChange, disabled = false, id }) {
  return (
    <div className="flex items-center justify-between gap-5 border-b border-gray-100 py-4 last:border-0">
      <div className="min-w-0">
        <p id={id} className="text-sm font-semibold text-gray-800">
          {label}
        </p>
        <p className="mt-1 text-xs text-gray-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-emerald-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export function Notice({ children, tone = "amber" }) {
  const styles =
    tone === "blue"
      ? "border-blue-100 bg-blue-50 text-blue-900"
      : "border-amber-100 bg-amber-50 text-amber-900";

  return (
    <div className={`flex gap-3 rounded-xl border p-4 text-sm ${styles}`} role="status">
      <AlertCircle className="mt-0.5 shrink-0" size={18} aria-hidden="true" />
      <div className="leading-6">{children}</div>
    </div>
  );
}