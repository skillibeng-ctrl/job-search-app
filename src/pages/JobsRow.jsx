import { useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, MapPin, Briefcase, Clock, Wifi } from "lucide-react";

const TINTS = [
  "bg-[#EFEAFF] text-[#4A2FC4]", "bg-[#E3F7F0] text-[#0E7E5E]", "bg-[#FFF1DC] text-[#9A5B00]",
  "bg-[#E6EEFF] text-[#2B4FC0]", "bg-[#FDE9F1] text-[#B02A62]", "bg-[#E8EAF3] text-[#10152E]",
];
const tintFor = (name = "") => TINTS[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % TINTS.length];
const initials = (name = "") => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

function Avatar({ name, logo }) {
  const [broken, setBroken] = useState(false);
  if (logo && !broken) {
    return <img src={logo} alt="" loading="lazy" onError={() => setBroken(true)} className="h-14 w-14 shrink-0 rounded-2xl border border-[#EEF0F7] bg-white object-contain p-2" />;
  }
  return (
    <div aria-hidden className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold ${tintFor(name)}`}>
      {initials(name)}
    </div>
  );
}

function money(n, currency) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", notation: "compact", maximumFractionDigits: 1 }).format(n);
  } catch {
    return Number(n).toLocaleString();
  }
}

function salaryText(job) {
  const cur = job.salary_currency || job.currency || "USD";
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
  const href = hrefFor(job);

  return (
    <article className="group relative rounded-2xl border border-[#E8EAF3] bg-white p-5 shadow-[0_1px_2px_rgba(16,21,46,.04)] transition duration-200 hover:-translate-y-0.5 hover:border-[#D3C9FF] hover:shadow-[0_12px_32px_-12px_rgba(104,69,245,.28)] focus-within:border-[#6845F5] sm:p-6">
      <div className="flex gap-4 sm:gap-5">
        <Avatar name={job.company_name} logo={job.company_logo} />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-bold leading-snug text-[#171A2E]">
                <Link to={href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none group-hover:text-[#6845F5]">
                  {job.title}
                </Link>
              </h3>
              <p className="mt-1 text-sm font-medium text-[#4B5068]">{job.company_name}</p>
            </div>

            <button
              type="button"
              onClick={() => onSave(job.id)}
              aria-pressed={!!saved}
              aria-label={saved ? `Remove ${job.title} from saved jobs` : `Save ${job.title}`}
              className={`relative z-10 -mr-1.5 -mt-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition hover:bg-[#F1EDFF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6845F5] ${saved ? "text-[#6845F5]" : "text-[#9AA0B6] hover:text-[#6845F5]"}`}
            >
              <Bookmark className={`h-5 w-5 transition ${saved ? "fill-[#6845F5]" : ""}`} aria-hidden />
            </button>
          </div>

          <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#777D91]">
            {job.location && (
              <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4" aria-hidden />{job.location}</li>
            )}
            {job.job_type && (
              <li className="flex items-center gap-1.5 capitalize"><Briefcase className="h-4 w-4" aria-hidden />{job.job_type}</li>
            )}
            {age !== null && (
              <li className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden />{ago(age)}</li>
            )}
          </ul>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {job.is_demo && <span className="rounded-full bg-[#FFF1DC] px-2.5 py-1 text-xs font-bold text-[#9A5B00]">Demo</span>}
              {isNew && <span className="rounded-full bg-[#FFF1DC] px-2.5 py-1 text-xs font-bold text-[#9A5B00]">New</span>}
              {job.remote && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F7F0] px-2.5 py-1 text-xs font-semibold text-[#0E7E5E]">
                  <Wifi className="h-3 w-3" aria-hidden />Remote
                </span>
              )}
              {job.experience_level && <span className="rounded-full bg-[#F1EDFF] px-2.5 py-1 text-xs font-semibold capitalize text-[#4A2FC4]">{job.experience_level}</span>}
              {salary && <span className="rounded-full bg-[#F7F8FC] px-2.5 py-1 text-xs font-bold text-[#171A2E] ring-1 ring-inset ring-[#E8EAF3]">{salary}</span>}
            </div>

            <Link
              to={href}
              className="relative z-10 rounded-xl bg-[#6845F5] px-5 py-2.5 text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgba(104,69,245,.6)] transition hover:bg-[#5936E0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]"
            >
              Apply now
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}