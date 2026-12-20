import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Bookmark, BookmarkCheck, Briefcase, CheckCircle2,
  Clock, ExternalLink, Gift, ListChecks, MapPin, ShieldAlert,
  Sparkles, Wifi,
} from "lucide-react";
import { toast } from "sonner";

const API_BASE = import.meta.env.VITE_API_URL || "";
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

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
  if (!job.salary_disclosed || (!job.salary_min && !job.salary_max)) return "Salary not disclosed";
  const fmt = (n) => new Intl.NumberFormat("en", { style: "currency", currency: job.salary_currency || "USD", maximumFractionDigits: 0 }).format(n);
  if (job.salary_min && job.salary_max) return `${fmt(job.salary_min)} – ${fmt(job.salary_max)}`;
  if (job.salary_min) return `From ${fmt(job.salary_min)}`;
  return `Up to ${fmt(job.salary_max)}`;
}

function parseSkills(value) {
  if (Array.isArray(value)) return value.filter((skill) => typeof skill === "string" && skill.trim());
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((skill) => typeof skill === "string" && skill.trim()) : [];
  } catch (error) {
    console.error("Could not parse job skills.", error);
    return [];
  }
}

function BulletList({ text }) {
  if (!text) return null;
  const lines = text.split("\n").map((l) => l.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  if (lines.length <= 1) return <p className="text-[15px] leading-7 text-[#3A3F55]">{text}</p>;
  return (
    <ul className="space-y-2.5">
      {lines.map((l, i) => (
        <li key={i} className="flex items-start gap-2.5 text-[15px] leading-7 text-[#3A3F55]">
          <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#6845F5]" aria-hidden />
          <span>{l}</span>
        </li>
      ))}
    </ul>
  );
}

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");

    fetch(`${API_BASE}/api/jobs/${encodeURIComponent(id)}`)
      .then((r) => { if (!r.ok) throw new Error("Not found"); return r.json(); })
      .then((data) => {
        if (alive) {
          const j = data.job ?? data;
          setJob({ ...j, skills: parseSkills(j.skills) });
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) { setError("We couldn't load this job."); setLoading(false); }
      });

    try {
      const ids = JSON.parse(localStorage.getItem("savedJobs") || "[]");
      if (!Array.isArray(ids)) throw new Error("Saved jobs data must be a list.");
      setSaved(ids.some((savedId) => String(savedId) === String(id)));
    } catch (storageError) {
      console.error("Could not read saved jobs.", storageError);
      toast.error("Couldn't read saved jobs from this browser.");
    }

    return () => { alive = false; };
  }, [id]);

  const toggleSave = () => {
    if (!job) return;
    try {
      const ids = JSON.parse(localStorage.getItem("savedJobs") || "[]");
      if (!Array.isArray(ids)) throw new Error("Saved jobs data must be a list.");
      const exists = ids.some((savedId) => String(savedId) === String(job.id));
      const next = exists
        ? ids.filter((savedId) => String(savedId) !== String(job.id))
        : [...ids, job.id];
      localStorage.setItem("savedJobs", JSON.stringify(next));
      setSaved(!exists);
      window.dispatchEvent(new Event("jobsUpdated"));
      toast.success(exists ? "Removed from saved" : "Job saved");
    } catch { toast.error("Couldn't update saved jobs"); }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="animate-pulse space-y-6">
          <div className="h-6 w-28 rounded bg-gray-200" />
          <div className="h-36 rounded-2xl bg-gray-200" />
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="h-96 rounded-2xl bg-gray-100" />
            <div className="h-64 rounded-2xl bg-gray-100" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#10152E]">Job unavailable</h1>
        <p className="mt-2 text-sm text-gray-600">{error}</p>
        <Link to="/jobs" className={`mt-6 inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}>
          <ArrowLeft className="h-4 w-4" /> Back to jobs
        </Link>
      </main>
    );
  }

  const companyName = job.company_name || job.company || "Company";
  const isRemote = Boolean(job.remote) || /remote/i.test(job.location || "");
  const applyUrl = job.apply_url || job.external_url || job.url || "#";
  const expText = job.experience_min
    ? `${job.experience_min}${job.experience_max ? `–${job.experience_max}` : "+"} years`
    : job.experience_level || "Mid level";

  return (
    <main id="main" className="min-h-screen bg-[#F7F5FF]/60 pb-24 pt-8">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <button type="button" onClick={() => navigate(-1)} className={`mb-6 inline-flex items-center gap-2 text-sm font-semibold text-[#4B5068] hover:text-[#6845F5] ${FOCUS}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to search
        </button>

        {/* HEADER */}
        <section className="mb-6 rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-[0_10px_40px_-18px_rgba(104,69,245,0.18)] sm:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#10152E] to-[#2A3158] text-2xl font-extrabold text-white shadow-md">
                {companyName.charAt(0).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#10152E] sm:text-3xl">{job.title}</h1>
                <p className="mt-1 text-base font-semibold text-[#4B5068]">{companyName}</p>
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FC] px-3 py-1.5 text-[#4B5068] ring-1 ring-[#E8EAF3]">
                    <MapPin className="h-3.5 w-3.5 text-[#6845F5]" /> {job.location || "Global"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FC] px-3 py-1.5 text-[#4B5068] ring-1 ring-[#E8EAF3]">
                    <Briefcase className="h-3.5 w-3.5 text-[#6845F5]" /> {job.job_type || "Full-time"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8FC] px-3 py-1.5 text-[#4B5068] ring-1 ring-[#E8EAF3]">
                    <Clock className="h-3.5 w-3.5 text-[#6845F5]" /> Posted {timeAgo(job.posted_at)}
                  </span>
                  {isRemote && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-700 ring-1 ring-emerald-200">
                      <Wifi className="h-3.5 w-3.5" /> Remote
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button type="button" onClick={toggleSave} aria-label={saved ? "Remove from saved jobs" : "Save job"} aria-pressed={saved} className={`flex h-11 w-11 items-center justify-center rounded-xl border ${FOCUS} ${saved ? "border-[#6845F5] bg-[#F1EDFF] text-[#6845F5]" : "border-[#E8EAF3] bg-white text-[#4B5068] hover:bg-[#F1EDFF]"}`}>
                {saved ? <BookmarkCheck className="h-5 w-5" aria-hidden /> : <Bookmark className="h-5 w-5" aria-hidden />}
              </button>
              {applyUrl === "#" ? (
                <span className="rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-500" aria-disabled="true">Application link unavailable</span>
              ) : (
                <a href={applyUrl} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_25px_-8px_rgba(104,69,245,0.6)] hover:bg-[#5936E0] ${FOCUS}`}>
                  Apply now <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              )}
            </div>
          </div>
        </section>

        {/* MAIN GRID */}
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {/* Summary / About */}
            <section className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="mb-4 text-lg font-extrabold text-[#10152E]">About the role</h2>
              <p className="whitespace-pre-line text-[15px] leading-7 text-[#3A3F55]">
                {job.description || "No description provided."}
              </p>
            </section>

            {/* Responsibilities */}
            {job.responsibilities && (
              <section className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#10152E]">
                  <ListChecks className="h-5 w-5 text-[#6845F5]" /> Responsibilities
                </h2>
                <BulletList text={job.responsibilities} />
              </section>
            )}

            {/* Requirements */}
            {job.requirements && (
              <section className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#10152E]">
                  <CheckCircle2 className="h-5 w-5 text-[#6845F5]" /> Requirements
                </h2>
                <BulletList text={job.requirements} />
              </section>
            )}

            {/* Skills */}
            {job.skills?.length > 0 && (
              <section className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#10152E]">
                  <Sparkles className="h-5 w-5 text-[#6845F5]" /> Required Skills & Competencies
                </h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <span key={s} className="rounded-lg bg-[#F1EDFF] px-3 py-1.5 text-sm font-semibold text-[#4A2FC4]">
                      {s}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Benefits */}
            {job.benefits && (
              <section className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm sm:p-8">
                <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-[#10152E]">
                  <Gift className="h-5 w-5 text-[#6845F5]" /> Benefits & Perks
                </h2>
                <BulletList text={job.benefits} />
              </section>
            )}

            <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-900">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Protect yourself from scams</p>
                <p className="mt-0.5 text-amber-800/90">Never send money, pay a fee, or share bank details to get a job.</p>
              </div>
            </div>
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-3xl border border-[#E8EAF3] bg-white p-6 shadow-sm">
              <h2 className="mb-5 text-base font-extrabold text-[#10152E]">Job overview</h2>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#9AA0B6]">Salary</dt>
                  <dd className="mt-1 font-bold text-[#10152E]">{formatSalary(job)}</dd>
                </div>
                <div className="border-t border-[#EEF0F7] pt-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#9AA0B6]">Experience</dt>
                  <dd className="mt-1 font-semibold text-[#171A2E]">{expText}</dd>
                </div>
                <div className="border-t border-[#EEF0F7] pt-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#9AA0B6]">Employment type</dt>
                  <dd className="mt-1 font-semibold text-[#171A2E]">{job.job_type || "Full-time"}</dd>
                </div>
                <div className="border-t border-[#EEF0F7] pt-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-[#9AA0B6]">Location</dt>
                  <dd className="mt-1 font-semibold text-[#171A2E]">{job.location || "Global"}{isRemote && " · Remote"}</dd>
                </div>
              </dl>
              <div className="mt-6 rounded-2xl bg-gradient-to-br from-[#F1EDFF] to-[#F7F5FF] p-4 ring-1 ring-[#E6DFFF]">
                <p className="flex items-center gap-1.5 text-sm font-bold text-[#10152E]">
                  <Sparkles className="h-4 w-4 text-[#6845F5]" /> How well do you fit?
                </p>
                <p className="mt-1 text-xs text-[#4B5068]">Compare your resume against this role in seconds.</p>
                <Link to={`/match?job=${job.id}`} className={`mt-3 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#6845F5] shadow-sm ring-1 ring-[#E6DFFF] hover:bg-[#6845F5] hover:text-white ${FOCUS}`}>
                  Check my match
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}