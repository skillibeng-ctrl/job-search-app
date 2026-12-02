import { useState } from "react";
import { X } from "lucide-react";

/** Type a value and press Enter or comma to turn it into a chip. Backspace removes the last chip. */
export default function TagInput({ id, values, onChange, suggestions = [], placeholder, max = 5, invalid, describedBy }) {
  const [text, setText] = useState("");
  const full = values.length >= max;

  const addMany = (list) => {
    const next = [...values];
    for (const raw of list) {
      const v = raw.trim().replace(/\s+/g, " ").slice(0, 40);
      if (!v || next.length >= max) continue;
      if (next.some((x) => x.toLowerCase() === v.toLowerCase())) continue;
      next.push(v);
    }
    if (next.length !== values.length) onChange(next);
  };
  const remove = (v) => onChange(values.filter((x) => x !== v));

  const handleChange = (e) => {
    const v = e.target.value;
    if (v.includes(",")) {
      const parts = v.split(",");
      addMany(parts.slice(0, -1));
      setText(parts[parts.length - 1]);
    } else setText(v);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addMany([text]);
      setText("");
    } else if (e.key === "Backspace" && !text && values.length) remove(values[values.length - 1]);
  };
  const handleBlur = () => {
    if (text.trim()) addMany([text]);
    setText("");
  };

  const q = text.trim().toLowerCase();
  const shown = full
    ? []
    : suggestions
        .filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()) && s.toLowerCase().includes(q))
        .slice(0, 6);

  return (
    <div>
      <div
        className={`flex flex-wrap items-center gap-2 rounded-xl border bg-white px-3 py-2.5 focus-within:ring-2 ${
          invalid ? "border-red-400 focus-within:ring-red-300" : "border-gray-300 focus-within:ring-emerald-500"
        }`}
      >
        {values.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-sm font-medium text-emerald-800">
            {v}
            <button type="button" onClick={() => remove(v)} aria-label={`Remove ${v}`} className="rounded p-0.5 hover:bg-emerald-100">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          disabled={full}
          placeholder={full ? `Limit of ${max} reached` : values.length ? "Add another…" : placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          maxLength={80}
          className="min-w-[8rem] flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-gray-400 disabled:cursor-not-allowed"
        />
      </div>
      {shown.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-gray-400">Try:</span>
          {shown.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addMany([s])}
              className="rounded-full border border-gray-200 px-2.5 py-1 text-xs text-gray-600 transition hover:border-emerald-500 hover:text-emerald-700"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}