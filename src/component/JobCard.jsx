import { Link } from "react-router-dom";
import {
  Bookmark, BookmarkCheck, Briefcase, Clock, MapPin, Wifi,
} from "lucide-react";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6845F5] focus-visible:ring-offset-2";

function timeAgo(dateStr) {
  if (!dateStr) return "Recently";
  const days = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}

function formatSalary(job) {
  if (!job.salary_disclosed || (!job.salary_min && !job.salary_max)) return null;
  const fmt = (n) =>
    new Intl.NumberFormat("en", {
      style: "currency",
      currency: job.salary_currency || "USD",
      maximumFractionDigits: 0,
      notation: n >= 1000000 ? "compact" : "standard",
    }).format(n);
  if (job.salary_min && job.salary_max) return `${fmt(job.salary_min)} – ${fmt(job.salary_max)}`;
  if (job.salary_min) return `From ${fmt(job.salary_min)}`;
  return `Up to ${fmt(job.salary_max)}`;
}

const AVATAR_PALETTES = [
  "bg-[#EEF2FF] text-[#4338CA]",
  "bg-[#FEF3C7] text-[#B45309]",
  "bg-[#DCFCE7] text-[#15803D]",
  "bg-[#FCE7F3] text-[#BE185D]",
  "bg-[#E0F2FE] text-[#0369A1]",
];

function avatarStyle(name = "") {
  const sum = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return AVATAR_PALETTES[sum % AVATAR_PALETTES.length];
}

export default function JobCard({ job, saved = false, onSave }) {
  const company = job.company_name || job.company || "Company";
  const isRemote = Boolean(job.remote) || /remote/i.test(job.location || "");
  const salary = formatSalary(job);
  const exp = job.experience_level || (job.experience_min ? `${job.experience_min}+ yrs` : null);

  return (
    <article className="group relative rounded-2xl border border-[#E8EAF3] bg-white p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#D3C9FF] hover:shadow-[0_16px_40px_-20px_rgba(104,69,245,0.35)] sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          {/* Company avatar */}
          <div
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold ${avatarStyle(company)}`}
            aria-hidden
          >
            {company.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <Link
              to={`/jobs/${job.id}`}
              className={`block rounded text-lg font-extrabold tracking-tight text-[#10152E] transition-colors hover:text-[#6845F5] sm:text-xl ${FOCUS}`}
            >
              {job.title}
            </Link>
            <p className="mt-0.5 text-sm font-semibold text-[#4B5068]">{company}</p>

            {/* Meta row */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#6B7188]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#9AA0B6]" aria-hidden />
                {job.location || "Global"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-[#9AA0B6]" aria-hidden />
                {job.job_type || "Full-time"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#9AA0B6]" aria-hidden />
                {timeAgo(job.posted_at)}
              </span>
            </div>

            {/* Badges row */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {isRemote && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  <Wifi className="h-3 w-3" aria-hidden />
                  Remote
                </span>
              )}
              {exp && (
                <span className="rounded-full bg-[#F1EDFF] px-2.5 py-1 text-xs font-bold text-[#4A2FC4]">
                  {exp}
                </span>
              )}
              {salary && (
                <span className="rounded-full border border-[#E8EAF3] bg-[#F7F8FC] px-2.5 py-1 text-xs font-bold text-[#171A2E]">
                  {salary}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
          <button
            type="button"
            onClick={() => onSave?.(job)}
            aria-label={saved ? "Remove from saved jobs" : "Save job"}
            aria-pressed={saved}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${FOCUS} ${
              saved
                ? "border-[#6845F5] bg-[#F1EDFF] text-[#6845F5]"
                : "border-[#E8EAF3] bg-white text-[#777D91] hover:border-[#D3C9FF] hover:bg-[#F1EDFF] hover:text-[#6845F5]"
            }`}
          >
            {saved ? (
              <BookmarkCheck className="h-5 w-5" aria-hidden />
            ) : (
              <Bookmark className="h-5 w-5" aria-hidden />
            )}
          </button>

          <Link
            to={`/jobs/${job.id}`}
            className={`inline-flex items-center justify-center rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,0.7)] transition hover:-translate-y-0.5 hover:bg-[#5936E0] ${FOCUS}`}
          >
            Apply now
          </Link>
        </div>
      </div>
    </article>
  );
}