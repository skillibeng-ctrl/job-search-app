import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom"; // not using React Router? swap <Link to> for <a href>
import { MOCK_JOBS as SITE_JOBS } from "../data/Jobs.js"; // mock mode only: lets ?job=ID show your real job titles. Remove when USE_MOCK is false.
import { toast } from "sonner";
import {
  AlertTriangle, ArrowRight, Check, FileText, Lightbulb, Loader2, Lock, Sparkles, Target, Trash2, Upload, X,
} from "lucide-react";
/* =====================================================================
   BACKEND CONTRACT (see backend/matchRoute.js for a working sketch)

   GET    /api/resume                -> { resume: { id, filename, uploadedAt } | null }
   POST   /api/resume                multipart "file" (pdf/docx/txt, max 5 MB) OR JSON { text }
                                     -> { resume }
   DELETE /api/resume                -> 204
   GET    /api/me/jobs               -> { jobs: [{ id, title, company, status: "applied"|"saved" }] }
   GET    /api/jobs/:id              -> { job: { id, title, company_name } }   (for /match?job=ID)
   POST   /api/match                 { resumeId, jobIds: string[] (max 10) }
                                     -> { results: [{ jobId, score, matched: [{skill, evidence}],
                                          missing: [{skill, importance: "required"|"preferred"}],
                                          experience: { required, found, ok }, suggestions: string[] }] }

   Errors: 413 too large, 415 wrong type, 422 couldn't read text, 429 limit reached.
   ===================================================================== */

const USE_MOCK = false;
const API_BASE = import.meta.env.VITE_API_URL || "";
const MAX_BYTES = 5 * 1024 * 1024;
const OK_EXT = [".pdf", ".docx", ".txt"];

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include", ...options });
  if (!res.ok) {
    let msg = "";
    try { msg = (await res.json()).message; } catch { /* no body */ }
    throw new ApiError(res.status, msg);
  }
  return res.status === 204 ? null : res.json();
}

/* ---------- mock mode: canned SAMPLE results so you can see the screen. Not real analysis. ---------- */
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const MOCK_JOBS = [
  { id: "j1", title: "Senior Frontend Engineer", company: "Vantage", status: "applied" },
  { id: "j2", title: "Product Designer", company: "Northwind", status: "applied" },
  { id: "j3", title: "Data Analyst", company: "Lumen", status: "saved" },
];
const MOCK_RESULTS = {
  j1: { score: 82, matched: [{ skill: "React", evidence: "Built dashboards in React and TypeScript" }, { skill: "TypeScript", evidence: "React and TypeScript" }, { skill: "Design systems", evidence: "Maintained a shared component library" }, { skill: "REST APIs", evidence: "Integrated REST APIs for billing" }], missing: [{ skill: "GraphQL", importance: "required" }, { skill: "Jest testing", importance: "preferred" }], experience: { required: 5, found: 4, ok: false }, suggestions: ["Add numbers to your two latest roles, such as users, speed gains or revenue.", "If you have used GraphQL even in a side project, add it with a one-line result."] },
  j2: { score: 61, matched: [{ skill: "Figma", evidence: "Designed flows in Figma" }, { skill: "User research", evidence: "Ran 12 user interviews" }], missing: [{ skill: "Prototyping", importance: "required" }, { skill: "Design systems", importance: "preferred" }], experience: { required: 3, found: 3, ok: true }, suggestions: ["Link a portfolio case study that shows your process from research to result."] },
  j3: { score: 38, matched: [{ skill: "Excel", evidence: "Built Excel reports for finance" }], missing: [{ skill: "SQL", importance: "required" }, { skill: "Power BI", importance: "required" }, { skill: "Statistics", importance: "preferred" }], experience: { required: 2, found: 1, ok: false }, suggestions: ["Add any SQL or dashboard work, including courses or personal projects, under a Projects heading."] },
};

const api = {
  async getResume() {
    if (USE_MOCK) { try { return JSON.parse(localStorage.getItem("jobflow:mock-resume")); } catch { return null; } }
    return (await request("/api/resume")).resume;
  },
  async saveResume({ file, text }) {
    if (USE_MOCK) {
      await delay(700);
      const r = { id: "mock", filename: file?.name ?? "Pasted resume", uploadedAt: new Date().toISOString() };
      try { localStorage.setItem("jobflow:mock-resume", JSON.stringify(r)); } catch { /* ignore */ }
      return r;
    }
    if (file) {
      const body = new FormData();
      body.append("file", file);
      return (await request("/api/resume", { method: "POST", body })).resume;
    }
    return (await request("/api/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) })).resume;
  },
  async deleteResume() {
    if (USE_MOCK) { localStorage.removeItem("jobflow:mock-resume"); return; }
    await request("/api/resume", { method: "DELETE" });
  },
  async listJobs() {
    if (USE_MOCK) { await delay(300); return MOCK_JOBS; }
    return (await request("/api/me/jobs")).jobs;
  },
  async getJob(id) {
    if (USE_MOCK) {
      const j = SITE_JOBS.find((x) => String(x.id) === String(id));
      if (!j) throw new ApiError(404, "Job not found");
      return { id: String(j.id), title: j.title, company: j.company_name, status: "viewing" };
    }
    const j = (await request(`/api/jobs/${encodeURIComponent(id)}`)).job;
    return { id: String(j.id), title: j.title, company: j.company_name ?? j.company, status: "viewing" };
  },
  async match(resumeId, jobIds) {
    if (USE_MOCK) {
      await delay(1500);
      const pool = Object.values(MOCK_RESULTS); // sample results; real jobs get a stable sample
      const pick = (id) => MOCK_RESULTS[id] ?? pool[[...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0) % pool.length];
      return jobIds.map((id) => ({ jobId: id, ...pick(id) }));
    }
    return (await request("/api/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ resumeId, jobIds }) })).results;
  },
};
/* ============================= helpers ============================= */

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

const CARD =
  "rounded-3xl border border-violet-100 bg-white shadow-[0_10px_40px_-18px_rgba(91,33,182,0.25)]";

const PRIMARY_BTN =
  "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 transition-all hover:-translate-y-0.5 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-500/50 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none";

// Labels, not a "perfect" claim: a percentage is an estimate.
function verdict(score) {
  if (score >= 80) return { label: "Strong match", ring: "#059669", text: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" };
  if (score >= 60) return { label: "Good match", ring: "#7c3aed", text: "text-violet-700", bg: "bg-violet-50", border: "border-violet-200" };
  if (score >= 40) return { label: "Partial match", ring: "#d97706", text: "text-amber-800", bg: "bg-amber-50", border: "border-amber-200" };
  return { label: "Low match", ring: "#e11d48", text: "text-rose-700", bg: "bg-rose-50", border: "border-rose-200" };
}

const STATUS_STYLE = {
  applied: "bg-violet-100 text-violet-700",
  saved: "bg-indigo-100 text-indigo-700",
  viewing: "bg-emerald-100 text-emerald-700",
};

function errorMessage(err, fallback) {
  if (err.status === 413) return "That file is too large. The limit is 5 MB.";
  if (err.status === 415) return "We can read PDF, DOCX and TXT files.";
  if (err.status === 422) return err.message || "We couldn't read any text in that file. If it's a scanned image, paste the text instead.";
  if (err.status === 429) return "You've reached the limit for now. Please try again later.";
  return fallback;
}

function Ring({ score, size = 72 }) {
  const v = verdict(score);
  const r = 28;
  const C = 2 * Math.PI * r;
  const [shown, setShown] = useState(0);

  // animate from 0 to the score after mount
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(score));
    return () => cancelAnimationFrame(id);
  }, [score]);

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${score} percent match`}>
      <svg viewBox="0 0 64 64" className="-rotate-90" width={size} height={size} aria-hidden>
        <circle cx="32" cy="32" r={r} fill="none" stroke="#EDE9FE" strokeWidth="6" />
        <circle
          cx="32" cy="32" r={r} fill="none" stroke={v.ring} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={`${(shown / 100) * C} ${C}`}
          style={{ transition: "stroke-dasharray 900ms cubic-bezier(.2,.8,.2,1)" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-extrabold text-[#0B0720]" aria-hidden>
        {score}%
      </span>
    </div>
  );
}

function StepHeading({ n, id, children }) {
  return (
    <h2 id={id} className="mb-4 flex items-center gap-3 text-xl font-extrabold tracking-tight text-[#0B0720]">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-md shadow-violet-500/40" aria-hidden>
        {n}
      </span>
      {children}
    </h2>
  );
}

/* ============================= page ============================= */

export default function ResumeMatch() {
  const [resume, setResume] = useState(undefined); // undefined = loading, null = none
  const [jobs, setJobs] = useState(null);
  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState("");
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const resultsRef = useRef(null);

  const [params] = useSearchParams();
  const focusJob = params.get("job"); // set by the "Check my match" button on a job card

  useEffect(() => {
    api.getResume().then(setResume).catch(() => setResume(null));
    (async () => {
      let list = [];
      try { list = (await api.listJobs()).map((j) => ({ ...j, id: String(j.id) })); } catch { /* none yet */ }
      let pick = list.filter((x) => x.status === "applied").map((x) => x.id);
      if (focusJob) {
        pick = [focusJob]; // coming from a job card: just that job
        if (!list.some((x) => x.id === focusJob)) {
          try { list = [await api.getJob(focusJob), ...list]; } catch { /* job not found */ }
        }
      }
      setJobs(list);
      setSelected(pick.filter((id) => list.some((x) => x.id === id)));
    })();
  }, [focusJob]);

  const jobById = useMemo(() => Object.fromEntries((jobs ?? []).map((j) => [j.id, j])), [jobs]);

  const saveResume = async (input) => {
    setError("");
    if (input.file) {
      const ext = input.file.name.slice(input.file.name.lastIndexOf(".")).toLowerCase();
      if (!OK_EXT.includes(ext)) { setError("We can read PDF, DOCX and TXT files."); return; }
      if (input.file.size > MAX_BYTES) { setError("That file is too large. The limit is 5 MB."); return; }
    }
    setUploading(true);
    try {
      setResume(await api.saveResume(input));
      setResults(null);
      setPasting(false);
      setPasted("");
    } catch (err) {
      setError(errorMessage(err, "We couldn't save your resume. Please try again."));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeResume = async () => {
    try { await api.deleteResume(); setResume(null); setResults(null); toast.success("Resume deleted"); }
    catch { toast.error("Couldn't delete your resume. Please try again."); }
  };

  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 10 ? s : [...s, id]));

  const allSelected = jobs && jobs.length > 0 && selected.length === Math.min(jobs.length, 10);
  const toggleAll = () => setSelected(allSelected ? [] : (jobs ?? []).slice(0, 10).map((j) => j.id));

  const compare = async () => {
    setBusy(true);
    setError("");
    try {
      const out = await api.match(resume.id, selected);
      setResults([...out].sort((a, b) => b.score - a.score));
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
    } catch (err) {
      setError(errorMessage(err, "We couldn't compare your resume right now. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files?.[0];
    if (file) saveResume({ file });
  };

  const ready = Boolean(resume) && selected.length > 0;
  const average = results?.length ? Math.round(results.reduce((s, r) => s + r.score, 0) / results.length) : 0;

  return (
    <main id="main" className="relative isolate min-h-screen overflow-hidden bg-[#F7F5FF] px-4 pb-24 pt-16 sm:px-6">
      {/* background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-gradient-to-br from-violet-600/30 via-indigo-500/15 to-transparent blur-3xl" />
        <div className="absolute -left-32 top-72 h-80 w-80 rounded-full bg-violet-200/50 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#7c3aed1f_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_60%)]" />
      </div>

      <div className="mx-auto max-w-3xl">
        {/* ============ header ============ */}
        <header className="mb-12 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-violet-800 shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Resume match
          </div>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] text-[#0B0720] sm:text-5xl">
            See how your resume{" "}
            <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
              fits your jobs
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Compare your resume with jobs you've applied to or saved. See what already fits, what's missing, and where to learn it.
          </p>

          <ul className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-slate-600">
            {[
              [Lock, "Used only for comparing"],
              [Trash2, "Delete anytime"],
              [Target, "Up to 10 jobs at once"],
            ].map(([Icon, label]) => (
              <li key={label} className="inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-white px-3 py-1.5 shadow-sm">
                <Icon className="h-3.5 w-3.5 text-violet-600" aria-hidden /> {label}
              </li>
            ))}
          </ul>

          {USE_MOCK && (
            <p role="note" className="mx-auto mt-5 max-w-xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Sample results. Nothing is analysed until your backend is connected.
            </p>
          )}
        </header>

        {error && (
          <p role="alert" className="mb-6 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span className="flex-1">{error}</span>
            <button type="button" onClick={() => setError("")} aria-label="Dismiss" className={`rounded text-rose-600 hover:text-rose-900 ${FOCUS}`}>
              <X className="h-4 w-4" />
            </button>
          </p>
        )}

        {/* ============ 1. resume ============ */}
        <section aria-labelledby="s1" className="mb-10">
          <StepHeading n={1} id="s1">Your resume</StepHeading>

          {resume === undefined ? (
            <div className={`${CARD} h-28 motion-safe:animate-pulse`} role="status" aria-label="Loading" />
          ) : resume ? (
            <div className={`${CARD} flex flex-wrap items-center gap-4 p-5`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30">
                <FileText className="h-6 w-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-[#0B0720]">{resume.filename}</p>
                <p className="flex items-center gap-1.5 text-sm text-slate-500">
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
                  Added {new Date(resume.uploadedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
              </div>
              <label className="cursor-pointer rounded-xl border border-violet-200 bg-white px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 focus-within:outline focus-within:outline-2 focus-within:outline-violet-600">
                Replace
                <input ref={fileRef} type="file" accept={OK_EXT.join(",")} className="sr-only" onChange={(e) => e.target.files[0] && saveResume({ file: e.target.files[0] })} />
              </label>
              <button type="button" onClick={removeResume} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 ${FOCUS}`}>
                <Trash2 className="h-4 w-4" aria-hidden />Delete
              </button>
            </div>
          ) : (
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={`rounded-3xl border-2 border-dashed p-8 text-center transition-all duration-200 sm:p-10 ${
                drag ? "scale-[1.01] border-violet-500 bg-violet-50 shadow-xl shadow-violet-500/20" : "border-violet-200 bg-white shadow-[0_10px_40px_-18px_rgba(91,33,182,0.25)]"
              }`}
            >
              {uploading ? (
                <p className="flex items-center justify-center gap-2 font-medium text-violet-700" role="status">
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden />Reading your resume…
                </p>
              ) : pasting ? (
                <div className="text-left">
                  <label htmlFor="paste" className="mb-2 block text-sm font-semibold text-[#0B0720]">Paste your resume text</label>
                  <textarea
                    id="paste"
                    value={pasted}
                    onChange={(e) => setPasted(e.target.value)}
                    rows={10}
                    className="w-full rounded-2xl border border-violet-100 bg-violet-50/30 p-4 text-sm text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-500/10"
                  />
                  <div className="mt-4 flex items-center gap-3">
                    <button type="button" disabled={pasted.trim().length < 200} onClick={() => saveResume({ text: pasted })} className={`rounded-xl px-6 py-2.5 text-sm font-semibold ${PRIMARY_BTN} ${FOCUS}`}>
                      Save resume
                    </button>
                    <button type="button" onClick={() => setPasting(false)} className={`rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-violet-50 ${FOCUS}`}>
                      Cancel
                    </button>
                  </div>
                  {pasted.trim().length > 0 && pasted.trim().length < 200 && (
                    <p className="mt-2 text-sm text-slate-500">Add a little more text so we have enough to compare.</p>
                  )}
                </div>
              ) : (
                <>
                  <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700">
                    <Upload className="h-7 w-7" aria-hidden />
                  </span>
                  <p className="mb-4 font-semibold text-[#0B0720]">{drag ? "Drop your resume here" : "Drag and drop your resume"}</p>
                  <label className={`inline-block cursor-pointer rounded-xl px-6 py-3 text-sm font-semibold ${PRIMARY_BTN} focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-violet-600`}>
                    Upload resume
                    <input ref={fileRef} type="file" accept={OK_EXT.join(",")} className="sr-only" onChange={(e) => e.target.files[0] && saveResume({ file: e.target.files[0] })} />
                  </label>
                  <p className="mt-4 text-sm text-slate-500">
                    PDF, DOCX or TXT, up to 5 MB. Or{" "}
                    <button type="button" onClick={() => setPasting(true)} className={`rounded font-semibold text-violet-700 underline underline-offset-4 ${FOCUS}`}>paste the text</button>.
                  </p>
                </>
              )}
            </div>
          )}
          <p className="mt-3 flex items-center gap-1.5 text-sm text-slate-500">
            <Lock className="h-3.5 w-3.5" aria-hidden /> We use your resume only to compare it with jobs, and you can delete it at any time.
          </p>
        </section>

        {/* ============ 2. jobs ============ */}
        <section aria-labelledby="s2" className="mb-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="s2" className="flex items-center gap-3 text-xl font-extrabold tracking-tight text-[#0B0720]">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 text-sm font-bold text-white shadow-md shadow-violet-500/40" aria-hidden>2</span>
              Choose jobs to compare
            </h2>
            {jobs && jobs.length > 1 && (
              <button type="button" onClick={toggleAll} className={`rounded text-sm font-semibold text-violet-700 hover:text-violet-900 ${FOCUS}`}>
                {allSelected ? "Clear all" : "Select all"}
              </button>
            )}
          </div>

          {jobs === null ? (
            <div className={`${CARD} h-28 motion-safe:animate-pulse`} role="status" aria-label="Loading jobs" />
          ) : jobs.length === 0 ? (
            <div className={`${CARD} p-8 text-center`}>
              <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600"><Target className="h-6 w-6" aria-hidden /></span>
              <p className="text-slate-700">You haven't applied to or saved any jobs yet.</p>
              <Link to="/jobs" className={`mt-4 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold ${PRIMARY_BTN} ${FOCUS}`}>
                Browse jobs <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          ) : (
            <fieldset>
              <legend className="sr-only">Jobs to compare (up to 10)</legend>
              <ul className="space-y-3">
                {jobs.map((j) => {
                  const on = selected.includes(j.id);
                  return (
                    <li key={j.id}>
                      <label
                        className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-white px-5 py-4 transition-all duration-200 focus-within:outline focus-within:outline-2 focus-within:outline-violet-600 ${
                          on ? "border-violet-400 shadow-lg shadow-violet-500/15 ring-1 ring-violet-300" : "border-violet-100 hover:-translate-y-0.5 hover:border-violet-300"
                        }`}
                      >
                        <input type="checkbox" checked={on} onChange={() => toggle(j.id)} className="h-5 w-5 rounded accent-violet-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-bold text-[#0B0720]">{j.title}</span>
                          <span className="block truncate text-sm text-slate-500">{j.company}</span>
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold capitalize ${STATUS_STYLE[j.status] ?? "bg-slate-100 text-slate-600"}`}>{j.status}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {selected.length >= 10 && <p className="mt-2 text-sm text-slate-500">You've reached the limit of 10 jobs.</p>}
            </fieldset>
          )}
        </section>

        <button
          type="button"
          onClick={compare}
          disabled={!ready || busy}
          aria-busy={busy}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold ${PRIMARY_BTN} ${FOCUS}`}
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Sparkles className="h-5 w-5" aria-hidden />}
          {busy ? "Comparing…" : `Compare with ${selected.length} ${selected.length === 1 ? "job" : "jobs"}`}
        </button>
        {!resume && resume !== undefined && <p className="mt-3 text-center text-sm text-slate-500">Add your resume first.</p>}

        {/* ============ results ============ */}
        {results && (
          <section ref={resultsRef} aria-labelledby="rs" className="mt-16 scroll-mt-24">
            <h2 id="rs" className="mb-2 text-3xl font-extrabold tracking-tight text-[#0B0720]">Your results</h2>
            <p className="mb-6 text-slate-600">Best first. Open a result to see what matches and what's missing.</p>

            <dl className="mb-8 grid grid-cols-3 gap-3">
              {[
                ["Best score", `${results[0].score}%`],
                ["Jobs compared", results.length],
                ["Average", `${average}%`],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-violet-100 bg-white px-4 py-4 text-center shadow-sm">
                  <dt className="text-xs font-medium text-slate-500">{label}</dt>
                  <dd className="mt-1 bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-2xl font-extrabold text-transparent">{value}</dd>
                </div>
              ))}
            </dl>

            <ul className="space-y-4">
              {results.map((r, i) => {
                const job = jobById[r.jobId];
                const v = verdict(r.score);
                return (
                  <li key={r.jobId}>
                    <details className={`group overflow-hidden ${CARD} transition-shadow open:shadow-[0_30px_70px_-25px_rgba(91,33,182,0.35)]`} open={i === 0}>
                      <summary className={`flex cursor-pointer list-none items-center gap-4 rounded-3xl p-5 [&::-webkit-details-marker]:hidden ${FOCUS}`}>
                        <Ring score={r.score} />
                        <div className="min-w-0 flex-1">
                          {i === 0 && (
                            <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                              <Sparkles className="h-3 w-3" aria-hidden /> {r.score >= 80 ? "Best match" : "Closest match"}
                            </span>
                          )}
                          <p className="truncate text-lg font-extrabold text-[#0B0720]">{job?.title ?? "Job"}</p>
                          <p className="truncate text-sm text-slate-500">{job?.company}</p>
                        </div>
                        <span className={`hidden rounded-full border px-3 py-1 text-sm font-bold sm:inline ${v.bg} ${v.text} ${v.border}`}>{v.label}</span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600 transition-all group-open:rotate-90 group-open:bg-violet-600 group-open:text-white">
                          <ArrowRight className="h-4 w-4" aria-hidden />
                        </span>
                      </summary>

                      <div className="space-y-6 border-t border-violet-50 bg-gradient-to-b from-violet-50/40 to-white p-5 sm:p-6">
                        <p className={`inline-block rounded-full border px-3 py-1 text-sm font-bold sm:hidden ${v.bg} ${v.text} ${v.border}`}>{v.label}</p>

                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4">
                            <h3 className="mb-3 flex items-center gap-2 font-bold text-[#0B0720]">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"><Check className="h-3.5 w-3.5" aria-hidden /></span>
                              What matches ({r.matched.length})
                            </h3>
                            {r.matched.length === 0 ? (
                              <p className="text-sm text-slate-500">No clear matches found.</p>
                            ) : (
                              <ul className="space-y-2.5">
                                {r.matched.map((m) => (
                                  <li key={m.skill} className="text-sm">
                                    <span className="font-semibold text-[#0B0720]">{m.skill}</span>
                                    {m.evidence && <span className="block text-slate-500">From your resume: “{m.evidence}”</span>}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>

                          <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4">
                            <h3 className="mb-3 flex items-center gap-2 font-bold text-[#0B0720]">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-700"><AlertTriangle className="h-3.5 w-3.5" aria-hidden /></span>
                              What's missing ({r.missing.length})
                            </h3>
                            {r.missing.length === 0 ? (
                              <p className="text-sm text-slate-500">Nothing important is missing.</p>
                            ) : (
                              <ul className="space-y-3">
                                {r.missing.map((m) => (
                                  <li key={m.skill} className="text-sm">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-semibold text-[#0B0720]">{m.skill}</span>
                                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${m.importance === "required" ? "bg-amber-200/70 text-amber-900" : "bg-slate-100 text-slate-600"}`}>
                                        {m.importance === "required" ? "Required" : "Nice to have"}
                                      </span>
                                    </div>
                                    <Link to={`/resources?q=${encodeURIComponent(m.skill)}`} className={`mt-0.5 inline-flex items-center gap-1 rounded font-semibold text-violet-700 hover:text-violet-900 ${FOCUS}`}>
                                      Find a guide <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {r.experience?.required > 0 && (
                          <p className="rounded-2xl border border-violet-100 bg-white px-4 py-3 text-sm text-slate-700">
                            <span className="font-bold text-[#0B0720]">Experience:</span> the job asks for about {r.experience.required} years; your resume shows about {r.experience.found}.{" "}
                            <span className={r.experience.ok ? "font-semibold text-emerald-700" : "font-semibold text-amber-700"}>
                              {r.experience.ok ? "That fits." : "That's a gap, so show your strongest results."}
                            </span>
                          </p>
                        )}

                        {r.suggestions?.length > 0 && (
                          <div className="rounded-2xl bg-gradient-to-br from-violet-600/5 to-indigo-600/10 p-4 ring-1 ring-violet-100">
                            <h3 className="mb-3 flex items-center gap-2 font-bold text-[#0B0720]">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 text-violet-700"><Lightbulb className="h-3.5 w-3.5" aria-hidden /></span>
                              Ways to strengthen your resume
                            </h3>
                            <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 marker:text-violet-500">
                              {r.suggestions.map((s) => <li key={s}>{s}</li>)}
                            </ul>
                          </div>
                        )}

                        <Link to={`/jobs/${r.jobId}`} className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold ${PRIMARY_BTN} ${FOCUS}`}>
                          View this job <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>

            <p className="mt-6 text-center text-sm text-slate-500">
              These are AI estimates based on the text of your resume and each job post. They can be wrong. Use them as a guide, not a verdict, and only add skills you really have.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}