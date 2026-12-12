import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Briefcase, Clock, ExternalLink, ShieldAlert, Bookmark, Wifi, Loader2 } from "lucide-react";
import { toast } from "sonner";

const API_BASE = "http://localhost:4000";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
const SECTION_RE = /(?=Responsibilities|Requirements|Qualifications|Benefits|About you|What you'll do|Who you are)/gi;
const TITLE_RE = /^(Responsibilities|Requirements|Qualifications|Benefits|About you|What you'll do|Who you are)/i;

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3.6e6);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatSalary(job) {
  if (!job.salary_disclosed || job.salary_min == null) return "Salary not disclosed";
  const symbols = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", CAD: "CA$", AUD: "A$" };
  const symbol = symbols[job.salary_currency] || job.salary_currency;
  const fmt = (n) => {
    if (job.salary_currency === "NGN") return `${symbol}${(n / 1e6).toFixed(1)}M`;
    if (n >= 1000) return `${symbol}${(n / 1000).toFixed(0)}k`;
    return `${symbol}${n}`;
  };
  return `${fmt(job.salary_min)} – ${fmt(job.salary_max)}`;
}

function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem("savedJobs") || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(() => readSaved().includes(id) || readSaved().includes(Number(id)));
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
    fetch(`${API_BASE}/api/jobs/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Job not found");
        return res.json();
      })
      .then((data) => {
        setJob(data.job);
        setSaved(readSaved().includes(data.job.id));
        document.title = `${data.job.title} at ${data.job.company_name} | JobFlow`;
        setLoading(false);
      })
      .catch(() => { setError(true); setLoading(false); });
  }, [id]);

  const toggleSave = async () => {
    const on = !saved;
    const before = readSaved();
    const next = on ? [...before, job.id] : before.filter((x) => x !== job.id);
    const persist = (list, flag) => {
      setSaved(flag);
      try { localStorage.setItem("savedJobs", JSON.stringify(list)); } catch { }
      window.dispatchEvent(new Event("jobsUpdated"));
    };
    persist(next, on);
    try {
      const res = await fetch(`${API_BASE}/api/jobs/${job.id}/save`, { method: on ? "PUT" : "DELETE", credentials: "include" });
      if (!res.ok) throw new Error();
      if (on) toast.success("Job saved"); else toast("Job removed from saved");
    } catch {
      persist(before, !on);
      toast.error("Couldn't update saved jobs. Please try again.");
    }
  };

  const handleApply = async () => {
    if (job.is_demo) { toast("This is a demo listing, not a real vacancy."); return; }
    const storedUser = localStorage.getItem("jobflow_user");
    if (!storedUser) {
      toast.error("Please sign in to apply for this job.");
      navigate(`/signin?next=${encodeURIComponent(`/jobs/${id}`)}`);
      return;
    }
    setApplying(true);
    try {
      const res = await fetch(`${API_BASE}/api/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ jobId: job.id }),
      });
      if (!res.ok) throw new Error("Failed to apply");
      window.dispatchEvent(new Event("jobsUpdated"));
      toast.success("Application tracked! Opening the employer’s page…");
      if (job.apply_url) window.open(job.apply_url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error("Could not track your application. Please try again.");
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FC]" style={FONT} role="status">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-[#6845F5]" aria-hidden />
          <p className="font-medium text-[#777D91]">Loading job details…</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="min-h-screen bg-[#F7F8FC] px-4 pt-24 text-center" style={FONT}>
        <h1 className="text-2xl font-extrabold text-[#171A2E]">Job not found</h1>
        <p className="mt-2 text-[#777D91]">This job may have been filled or removed.</p>
        <button onClick={() => navigate("/jobs")} className={`mt-6 rounded-xl bg-[#6845F5] px-6 py-3 font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}>
          Browse all jobs
        </button>
      </div>
    );
  }

  const applyBtn = (extra = "") => (
    <button
      onClick={handleApply}
      disabled={applying}
      className={`flex items-center justify-center gap-2 rounded-xl bg-[#6845F5] px-8 py-3.5 font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] disabled:opacity-60 ${FOCUS} ${extra}`}
    >
      {applying ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      Apply now <ExternalLink className="h-4 w-4" aria-hidden />
    </button>
  );

  const overview = [
    ["Salary", formatSalary(job)],
    ["Employment type", (job.job_type || "Full-time").replace(/^./, (c) => c.toUpperCase())],
    ["Experience", job.experience_level ? `${job.experience_level.replace(/^./, (c) => c.toUpperCase())} level` : null],
    ["Location", job.location || (job.remote ? "Remote" : null)],
    ["Posted", job.posted_at ? timeAgo(job.posted_at) : null],
  ].filter(([, v]) => v);

  return (
    <div className="min-h-screen bg-[#F7F8FC] pb-28 text-[#171A2E] sm:pb-16" style={FONT}>
      <div className="bg-gradient-to-b from-[#E9E3FF] to-[#F7F8FC] pt-10">
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
          <button onClick={() => navigate(-1)} className={`mb-6 flex items-center gap-2 rounded text-sm font-semibold text-[#4B5068] transition hover:text-[#6845F5] ${FOCUS}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to search
          </button>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-5">
              <div aria-hidden className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-[#10152E] text-3xl font-extrabold text-white shadow-lg">
                {job.company_name?.slice(0, 1) || "?"}
              </div>
              <div>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#10152E] sm:text-4xl">{job.title}</h1>
                <p className="mt-1.5 text-lg font-medium text-[#4B5068]">{job.company_name}</p>
                <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#4B5068]">
                  <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-[#777D91]" aria-hidden />{job.location || "Remote"}</li>
                  <li className="flex items-center gap-1.5 capitalize"><Briefcase className="h-4 w-4 text-[#777D91]" aria-hidden />{job.job_type || "Full-time"}</li>
                  <li className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-[#777D91]" aria-hidden />Posted {timeAgo(job.posted_at)}</li>
                  {job.remote && <li className="inline-flex items-center gap-1 rounded-full bg-[#E3F7F0] px-2.5 py-0.5 text-xs font-bold text-[#0E7E5E]"><Wifi className="h-3 w-3" aria-hidden />Remote</li>}
                </ul>
              </div>
            </div>

            <div className="hidden items-center gap-3 sm:flex">
              <button
                onClick={toggleSave}
                aria-pressed={saved}
                aria-label={saved ? "Remove from saved jobs" : "Save job"}
                className={`flex h-[52px] w-[52px] items-center justify-center rounded-xl border bg-white transition hover:border-[#6845F5] ${FOCUS} ${saved ? "border-[#6845F5] text-[#6845F5]" : "border-[#E8EAF3] text-[#777D91]"}`}
              >
                <Bookmark className={`h-5 w-5 ${saved ? "fill-[#6845F5]" : ""}`} aria-hidden />
              </button>
              {applyBtn()}
            </div>
          </div>
        </div>
      </div>

      <main id="main" className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {job.is_demo && (
            <p className="rounded-2xl border border-[#FFE2A8] bg-[#FFF8E8] px-4 py-3 text-sm font-semibold text-[#6B4100]">Demo listing — this is sample data, not a real vacancy.</p>
          )}
          <section className="rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-[0_1px_2px_rgba(16,21,46,.04)] sm:p-8">
            <h2 className="mb-5 text-xl font-extrabold">About the role</h2>
            <div className="max-w-[68ch] leading-relaxed text-[#4B5068]">
              {(job.description || "No detailed description provided for this role.")
                .split(SECTION_RE)
                .map((section, index) => {
                  const m = section.match(TITLE_RE);
                  if (m) {
                    return (
                      <div key={index} className="mb-6">
                        <h3 className="mb-2 text-base font-bold capitalize text-[#171A2E]">{m[0]}</h3>
                        <p className="whitespace-pre-wrap">{section.replace(m[0], "").trim()}</p>
                      </div>
                    );
                  }
                  return <p key={index} className="mb-4 whitespace-pre-wrap">{section}</p>;
                })}
            </div>
          </section>

          <div className="flex items-start gap-3 rounded-2xl border border-[#FFE2A8] bg-[#FFF8E8] p-4">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#9A5B00]" aria-hidden />
            <div>
              <p className="text-sm font-bold text-[#6B4100]">Protect yourself from scams</p>
              <p className="mt-1 text-sm text-[#8A5A10]">Never send money, pay a fee, or share bank details to get a job.</p>
            </div>
          </div>
        </div>

        <aside aria-label="Job overview" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-[0_1px_2px_rgba(16,21,46,.04)]">
            <h2 className="text-base font-extrabold">Job overview</h2>
            <dl className="mt-4 space-y-4">
              {overview.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-[#777D91]">{k}</dt>
                  <dd className="mt-0.5 text-sm font-bold text-[#171A2E]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </main>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-3 border-t border-[#E8EAF3] bg-white p-4 shadow-[0_-8px_24px_-12px_rgba(16,21,46,.15)] sm:hidden">
        <button
          onClick={toggleSave}
          aria-pressed={saved}
          aria-label={saved ? "Remove from saved jobs" : "Save job"}
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${FOCUS} ${saved ? "border-[#6845F5] text-[#6845F5]" : "border-[#E8EAF3] text-[#777D91]"}`}
        >
          <Bookmark className={`h-5 w-5 ${saved ? "fill-[#6845F5]" : ""}`} aria-hidden />
        </button>
        {applyBtn("flex-1 !px-4 !py-3")}
      </div>
    </div>
  );
}