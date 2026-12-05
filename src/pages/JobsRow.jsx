import { useState } from "react";
import { Heart, MapPin } from "lucide-react";

const TINTS = [
  "bg-emerald-100 text-emerald-800", "bg-amber-100 text-amber-800", "bg-sky-100 text-sky-800",
  "bg-rose-100 text-rose-800", "bg-violet-100 text-violet-800", "bg-teal-100 text-teal-800",
];
const tintFor = (name = "") => TINTS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];
const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

function Avatar({ name, logo }) {
  const [broken, setBroken] = useState(false);
  if (logo && !broken) {
    return <img src={logo} alt="" loading="lazy" onError={() => setBroken(true)} className="h-12 w-12 shrink-0 rounded-xl border border-gray-100 bg-white object-contain p-1.5" />;
  }
  return (
    <div aria-hidden className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${tintFor(name)}`}>
      {initials(name)}
    </div>
  );
}

// 🔥 UPDATED: Use "en-US" for better global formatting, or undefined for user default
function money(n, currency) {
  try {
    return new Intl.NumberFormat("en-US", { 
      style: "currency", 
      currency: currency || "USD", 
      notation: "compact", 
      maximumFractionDigits: 1 
    }).format(n);
  } catch {
    return Number(n).toLocaleString();
  }
}

function salaryText(job) {
  const cur = job.salary_currency || job.currency || "USD"; // Default to USD for global
  const { salary_min: lo, salary_max: hi } = job;
  if (lo && hi) return `${money(lo, cur)} – ${money(hi, cur)}`;
  if (hi) return `Up to ${money(hi, cur)}`;
  if (lo) return `From ${money(lo, cur)}`;
  return null;
}

function daysAgo(iso) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 8.64e7);
  return Number.isNaN(d) ? null : Math.max(0, d);
}
const ago = (d) => (d === 0 ? "Today" : d === 1 ? "Yesterday" : d < 30 ? `${d} days ago` : d < 60 ? "1 month ago" : `${Math.floor(d / 30)} months ago`);

export default function JobRow({ job, saved, onSave, hrefFor = (j) => `/jobs/${j.id}` }) {
  const salary = salaryText(job);
  const age = job.posted_at ? daysAgo(job.posted_at) : null;
  const isNew = age !== null && age <= 3;

  return (
    <article className="group relative flex gap-4 px-5 py-5 transition-colors hover:bg-emerald-50/50 focus-within:bg-emerald-50/50 sm:gap-5 sm:px-6">
      <span aria-hidden className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-emerald-500 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100" />
      <Avatar name={job.company_name} logo={job.company_logo} />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-gray-900 sm:text-lg">
              <a href={hrefFor(job)} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-emerald-600 group-hover:text-emerald-800">
                {job.title}
              </a>
            </h3>
            <p className="mt-0.5 truncate text-sm text-gray-600">
              <span className="font-medium text-gray-800">{job.company_name}</span>
              {job.location && (
                <span className="inline-flex items-center gap-1 before:mx-2 before:text-gray-300 before:content-['•']">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" aria-hidden />{job.location}
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onSave(job.id)}
            aria-pressed={!!saved}
            aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
            className="relative z-10 -mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600"
          >
            <Heart className={`h-5 w-5 transition ${saved ? "scale-110 fill-rose-500 text-rose-500" : ""}`} aria-hidden />
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {isNew && <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">New</span>}
            {job.remote && <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">Remote</span>}
            {job.experience_level && <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium capitalize text-gray-700">{job.experience_level}</span>}
          </div>
          <div className="ml-auto flex items-baseline gap-3 text-sm">
            {salary && <span className="font-bold text-gray-900">{salary}</span>}
            {age !== null && <span className="text-gray-500">{ago(age)}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}