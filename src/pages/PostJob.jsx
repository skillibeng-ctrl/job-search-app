import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  Building2, MapPin, ArrowLeft, Briefcase, ExternalLink, Loader2, CheckCircle2, Clock,
  Wifi, Building, Shuffle, Lock, RotateCcw, Eye,
} from "lucide-react";

// `??` keeps an intentionally empty VITE_API_URL (Vite proxy) and falls back to the dev server otherwise
const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:4000";
const DRAFT_KEY = "jobflow_job_draft";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

const CURRENCIES = ["USD", "EUR", "GBP", "NGN", "KES", "ZAR", "INR", "CAD", "AUD"];
const ARRANGEMENTS = [
  { id: "on-site", label: "On-site", icon: Building },
  { id: "hybrid", label: "Hybrid", icon: Shuffle },
  { id: "remote", label: "Remote", icon: Wifi },
];

const EMPTY = {
  title: "", company_name: "", arrangement: "on-site", location: "",
  job_type: "Full-time", experience_level: "Mid",
  salary_currency: "USD", salary_min: "", salary_max: "",
  about: "", responsibilities: "", requirements: "", benefits: "",
  apply_url: "",
};

const safeParse = (key) => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };

const INPUT = "w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-[#10152E] outline-none transition placeholder:text-[#9AA0B6] focus:border-[#6845F5] focus:ring-4 focus:ring-[#6845F5]/15";
const border = (bad) => (bad ? "border-[#E5484D]" : "border-[#E8EAF3] hover:border-[#D3C9FF]");

/* ---------- helpers ---------- */

function normalizeUrl(v) {
  const t = v.trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}

function validUrl(v) {
  try { return new URL(v).hostname.includes("."); } catch { return false; }
}

function compactMoney(n, currency) {
  try { return new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(n); }
  catch { return Number(n).toLocaleString(); }
}

// JobDetail splits the description on these headings, so we compose it the same way
function buildDescription(f) {
  const parts = [f.about.trim()];
  if (f.responsibilities.trim()) parts.push(`Responsibilities\n${f.responsibilities.trim()}`);
  if (f.requirements.trim()) parts.push(`Requirements\n${f.requirements.trim()}`);
  if (f.benefits.trim()) parts.push(`Benefits\n${f.benefits.trim()}`);
  return parts.join("\n\n");
}

function validate(f) {
  const e = {};
  if (!f.title.trim()) e.title = "Enter a job title.";
  if (!f.company_name.trim()) e.company_name = "Enter your company name.";
  if (f.arrangement !== "remote" && !f.location.trim()) e.location = "Add the office location, or choose Remote.";
  const lo = f.salary_min, hi = f.salary_max;
  if ((lo && !hi) || (!lo && hi)) e[lo ? "salary_max" : "salary_min"] = "Enter both a minimum and a maximum, or leave both empty.";
  else if (lo && hi && Number(hi) < Number(lo)) e.salary_max = "Maximum must be higher than the minimum.";
  if (f.about.trim().length < 40) e.about = "Write at least 40 characters so candidates understand the role.";
  if (!f.apply_url.trim()) e.apply_url = "Add the link where candidates should apply.";
  else if (!validUrl(normalizeUrl(f.apply_url))) e.apply_url = "Enter a valid link, like yourcompany.com/careers/apply.";
  return e;
}

/* ---------- small components ---------- */

function Field({ id, label, optional, hint, error, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-[#171A2E]">
        {label}{optional && <span className="text-xs font-medium text-[#9AA0B6]">Optional</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-[#777D91]">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-semibold text-[#E5484D]">{error}</p>}
    </div>
  );
}

function Card({ n, title, subtitle, children }) {
  return (
    <section aria-labelledby={`step-${n}`} className="rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-[0_1px_2px_rgba(16,21,46,.04)] sm:p-7">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F1EDFF] text-xs font-extrabold text-[#4A2FC4]">{n}</span>
        <div>
          <h2 id={`step-${n}`} className="text-base font-extrabold text-[#171A2E]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-[#777D91]">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Preview({ f }) {
  const lo = Number(f.salary_min), hi = Number(f.salary_max);
  const salary = lo && hi ? `${compactMoney(lo, f.salary_currency)} – ${compactMoney(hi, f.salary_currency)}` : null;
  const place = f.arrangement === "remote" ? (f.location.trim() || "Remote") : f.location.trim();
  const Arr = ARRANGEMENTS.find((a) => a.id === f.arrangement);
  return (
    <div className="rounded-2xl border border-[#E8EAF3] bg-white p-5 shadow-[0_12px_32px_-16px_rgba(104,69,245,.3)]">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#777D91]"><Eye className="h-3.5 w-3.5" aria-hidden />Live preview</p>
      <div className="flex gap-3">
        <div aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EFEAFF] text-base font-extrabold text-[#4A2FC4]">
          {(f.company_name.trim()[0] || "?").toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-base font-bold text-[#171A2E]">{f.title.trim() || "Job title"}</p>
          <p className="truncate text-sm text-[#4B5068]">{f.company_name.trim() || "Company name"}</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#777D91]">
        {place && <li className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{place}</li>}
        <li className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" aria-hidden />{f.job_type}</li>
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#E3F7F0] px-2.5 py-1 text-xs font-semibold text-[#0E7E5E]"><Arr.icon className="h-3 w-3" aria-hidden />{Arr.label}</span>
        <span className="rounded-full bg-[#F1EDFF] px-2.5 py-1 text-xs font-semibold text-[#4A2FC4]">{f.experience_level}</span>
        {salary && <span className="rounded-full bg-[#F7F8FC] px-2.5 py-1 text-xs font-bold text-[#171A2E] ring-1 ring-inset ring-[#E8EAF3]">{salary}</span>}
      </div>
      <p className="mt-4 line-clamp-3 text-xs leading-5 text-[#777D91]">{f.about.trim() || "Your description will appear here."}</p>
    </div>
  );
}

/* ============================= page ============================= */

export default function PostJob() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const user = safeParse("jobflow_user");
  const isEmployer = user?.role === "employer";

  const [form, setForm] = useState(() => {
    const draft = safeParse(DRAFT_KEY);
    return {
      ...EMPTY,
      company_name: user?.companyName || user?.company_name || "",
      ...(draft && typeof draft === "object" ? draft : {}),
    };
  });
  const [restored] = useState(() => !!safeParse(DRAFT_KEY));
  const [showRestored, setShowRestored] = useState(restored);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(null); // holds the posted title/company
  const formRef = useRef(null);
  const first = useRef(true);

  useEffect(() => { document.title = "Post a job | JobFlow"; }, []);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify({ ...EMPTY, company_name: user?.companyName || user?.company_name || "" }), [form]); // eslint-disable-line react-hooks/exhaustive-deps

  // autosave the draft (this browser only)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (submitted) return;
    const t = setTimeout(() => {
      try { dirty ? localStorage.setItem(DRAFT_KEY, JSON.stringify(form)) : localStorage.removeItem(DRAFT_KEY); } catch { /* storage blocked */ }
    }, 600);
    return () => clearTimeout(t);
  }, [form, dirty, submitted]);

  useEffect(() => {
    if (!dirty || submitted) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, submitted]);

  const set = (name) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((p) => (p[name] ? { ...p, [name]: undefined } : p));
    setServerError("");
  };

  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
    setForm({ ...EMPTY, company_name: user?.companyName || user?.company_name || "" });
    setErrors({});
    setShowRestored(false);
  };

  const describe = (name, hint) => [errors[name] && `${name}-error`, hint && !errors[name] && `${name}-hint`].filter(Boolean).join(" ") || undefined;

  const submit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      const firstKey = Object.keys(found)[0];
      const el = document.getElementById(firstKey);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const remote = form.arrangement === "remote";
      const res = await fetch(`${API_BASE}/api/employers/jobs`, {
        method: "POST",
        // Identity comes from the session cookie. Never send the user id in a header: anyone could fake it.
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: form.title.trim(),
          company_name: form.company_name.trim(),
          location: form.location.trim() || (remote ? "Remote" : ""),
          remote,
          work_arrangement: form.arrangement,
          job_type: form.job_type,
          experience_level: form.experience_level,
          salary_min: form.salary_min ? Number(form.salary_min) : null,
          salary_max: form.salary_max ? Number(form.salary_max) : null,
          salary_currency: form.salary_currency,
          description: buildDescription(form),
          requirements: form.requirements.trim(),
          apply_url: normalizeUrl(form.apply_url),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) { toast.error("Your session expired. Please sign in again."); navigate(`/signin?next=${encodeURIComponent(pathname)}`); return; }
      if (res.status === 403) throw new Error("Only employer accounts can post jobs.");
      if (!res.ok) throw new Error(data.message || "We couldn’t post your job. Please try again.");

      try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ }
      setSubmitted({ title: form.title.trim(), company: form.company_name.trim() });
      window.scrollTo({ top: 0, behavior: "smooth" });
      toast.success("Job submitted for review");
    } catch (err) {
      const msg = err.message || "We couldn’t post your job. Please try again.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ---------- gate: must be an employer ---------- */
  if (!user || !isEmployer) {
    return (
      <main id="main" className="min-h-screen bg-[#F7F8FC] px-4 py-20 text-center" style={FONT}>
        <div className="mx-auto max-w-md rounded-3xl border border-[#E8EAF3] bg-white p-10 shadow-sm">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1EDFF] text-[#6845F5]"><Lock className="h-7 w-7" aria-hidden /></span>
          <h1 className="text-xl font-extrabold text-[#171A2E]">{user ? "Employer account needed" : "Sign in to post a job"}</h1>
          <p className="mt-2 text-sm leading-6 text-[#777D91]">
            {user ? "You’re signed in as a job seeker. Posting jobs needs an employer account." : "Create an employer account or sign in to post your first role."}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {!user && <Link to={`/signin?next=${encodeURIComponent(pathname)}`} className={`rounded-xl border border-[#E8EAF3] px-6 py-3 text-sm font-bold hover:bg-[#F1EDFF] ${FOCUS}`}>Sign in</Link>}
            <Link to="/register?role=employer" className={`rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}>Create employer account</Link>
          </div>
        </div>
      </main>
    );
  }

  /* ---------- success ---------- */
  if (submitted) {
    return (
      <main id="main" className="min-h-screen bg-[#F7F8FC] px-4 py-20 text-center" style={FONT}>
        <div className="mx-auto max-w-lg rounded-3xl border border-[#E8EAF3] bg-white p-10 shadow-sm">
          <span className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#E3F7F0] text-[#19B88A]"><CheckCircle2 className="h-8 w-8" aria-hidden /></span>
          <h1 className="text-2xl font-extrabold text-[#10152E]">Submitted for review</h1>
          <p className="mt-3 text-sm leading-6 text-[#4B5068]">
            <strong>{submitted.title}</strong> at <strong>{submitted.company}</strong> is pending review. It will appear in search results once it’s approved.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button onClick={() => { setSubmitted(null); setForm({ ...EMPTY, company_name: submitted.company }); }} className={`rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}>Post another job</button>
            <Link to="/employer/jobs" className={`rounded-xl border border-[#E8EAF3] px-6 py-3 text-sm font-bold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}>View my jobs</Link>
          </div>
        </div>
      </main>
    );
  }

  const symbol = (() => { try { return new Intl.NumberFormat("en-US", { style: "currency", currency: form.salary_currency }).formatToParts(0).find((p) => p.type === "currency")?.value || form.salary_currency; } catch { return form.salary_currency; } })();

  return (
    <main id="main" className="min-h-screen bg-[#F7F8FC] px-4 pb-24 pt-10 text-[#171A2E] sm:px-6 lg:px-8" style={FONT}>
      <div className="mx-auto max-w-6xl">
        <Link to="/employers" className={`mb-6 inline-flex items-center gap-2 rounded text-sm font-semibold text-[#4B5068] hover:text-[#6845F5] ${FOCUS}`}>
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back to Employers
        </Link>

        <header className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#10152E] sm:text-4xl">Post a job</h1>
          <p className="mt-2 max-w-2xl text-[#777D91]">Add the details candidates look for first. Listings are reviewed before they go live.</p>
        </header>

        {showRestored && (
          <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9D0FF] bg-[#F1EDFF] px-5 py-3 text-sm text-[#3B2399]">
            <span>We restored your unfinished draft from this browser.</span>
            <button type="button" onClick={discardDraft} className={`inline-flex items-center gap-1.5 rounded font-bold hover:underline ${FOCUS}`}><RotateCcw className="h-4 w-4" aria-hidden />Start over</button>
          </div>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <form ref={formRef} onSubmit={submit} noValidate className="space-y-6">
            {serverError && <div role="alert" className="rounded-xl border border-[#F6C9CB] bg-[#FDECEC] px-4 py-3 text-sm font-semibold text-[#8F1F24]">{serverError}</div>}

            <Card n={1} title="The basics">
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field id="title" label="Job title" error={errors.title}>
                    <input id="title" name="title" value={form.title} onChange={set("title")} maxLength={100} required placeholder="Senior Frontend Engineer" aria-invalid={!!errors.title || undefined} aria-describedby={describe("title")} className={`${INPUT} ${border(errors.title)}`} />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field id="company_name" label="Company name" error={errors.company_name}>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA0B6]" aria-hidden />
                      <input id="company_name" name="company_name" value={form.company_name} onChange={set("company_name")} required autoComplete="organization" placeholder="Acme Inc." aria-invalid={!!errors.company_name || undefined} aria-describedby={describe("company_name")} className={`${INPUT} pl-10 ${border(errors.company_name)}`} />
                    </div>
                  </Field>
                </div>
                <Field id="job_type" label="Employment type">
                  <select id="job_type" value={form.job_type} onChange={set("job_type")} className={`${INPUT} ${border(false)}`}>
                    {["Full-time", "Part-time", "Contract", "Internship", "Freelance"].map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field id="experience_level" label="Experience level">
                  <select id="experience_level" value={form.experience_level} onChange={set("experience_level")} className={`${INPUT} ${border(false)}`}>
                    <option value="Entry">Entry level</option><option value="Mid">Mid level</option><option value="Senior">Senior level</option><option value="Lead">Lead or manager</option>
                  </select>
                </Field>
              </div>
            </Card>

            <Card n={2} title="Where is the work?">
              <div role="radiogroup" aria-label="Work arrangement" className="grid grid-cols-3 gap-2">
                {ARRANGEMENTS.map(({ id, label, icon: Icon }) => {
                  const on = form.arrangement === id;
                  return (
                    <button key={id} type="button" role="radio" aria-checked={on} onClick={() => { setForm((f) => ({ ...f, arrangement: id })); setErrors((p) => ({ ...p, location: undefined })); }}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-bold transition ${FOCUS} ${on ? "border-[#6845F5] bg-[#F1EDFF] text-[#4A2FC4]" : "border-[#E8EAF3] bg-white text-[#4B5068] hover:border-[#D3C9FF]"}`}>
                      <Icon className="h-4 w-4" aria-hidden />{label}
                    </button>
                  );
                })}
              </div>
              <div className="mt-5">
                <Field id="location" label={form.arrangement === "remote" ? "Region" : "Office location"} optional={form.arrangement === "remote"} error={errors.location}
                  hint={form.arrangement === "remote" ? "For example “Worldwide” or “Europe”. Leave empty to show “Remote”." : undefined}>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA0B6]" aria-hidden />
                    <input id="location" name="location" value={form.location} onChange={set("location")} placeholder={form.arrangement === "remote" ? "Worldwide" : "Berlin, Germany"} aria-invalid={!!errors.location || undefined} aria-describedby={describe("location", form.arrangement === "remote")} className={`${INPUT} pl-10 ${border(errors.location)}`} />
                  </div>
                </Field>
              </div>
            </Card>

            <Card n={3} title="Pay" subtitle="Optional, but listings with a salary range are easier to compare.">
              <div className="grid gap-5 sm:grid-cols-3">
                <Field id="salary_currency" label="Currency">
                  <select id="salary_currency" value={form.salary_currency} onChange={set("salary_currency")} className={`${INPUT} ${border(false)}`}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
                <Field id="salary_min" label="Minimum" error={errors.salary_min}>
                  <div className="relative">
                    <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#9AA0B6]">{symbol}</span>
                    <input id="salary_min" type="number" inputMode="numeric" min="0" value={form.salary_min} onChange={set("salary_min")} placeholder="60000" aria-invalid={!!errors.salary_min || undefined} aria-describedby={describe("salary_min")} className={`${INPUT} pl-9 ${border(errors.salary_min)}`} />
                  </div>
                </Field>
                <Field id="salary_max" label="Maximum" error={errors.salary_max}>
                  <div className="relative">
                    <span aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#9AA0B6]">{symbol}</span>
                    <input id="salary_max" type="number" inputMode="numeric" min="0" value={form.salary_max} onChange={set("salary_max")} placeholder="90000" aria-invalid={!!errors.salary_max || undefined} aria-describedby={describe("salary_max")} className={`${INPUT} pl-9 ${border(errors.salary_max)}`} />
                  </div>
                </Field>
              </div>
              <p className="mt-3 text-xs text-[#777D91]">Enter the yearly amount before tax.</p>
            </Card>

            <Card n={4} title="Describe the role">
              <div className="space-y-5">
                <Field id="about" label="About the role" error={errors.about} hint={`${form.about.trim().length} characters. At least 40.`}>
                  <textarea id="about" name="about" value={form.about} onChange={set("about")} rows={5} required placeholder="What will this person work on, and why does the role exist?" aria-invalid={!!errors.about || undefined} aria-describedby={describe("about", true)} className={`${INPUT} resize-y ${border(errors.about)}`} />
                </Field>
                <Field id="responsibilities" label="Responsibilities" optional hint="One item per line.">
                  <textarea id="responsibilities" value={form.responsibilities} onChange={set("responsibilities")} rows={4} aria-describedby="responsibilities-hint" className={`${INPUT} resize-y ${border(false)}`} />
                </Field>
                <Field id="requirements" label="Requirements" optional hint="Skills and experience you’re looking for.">
                  <textarea id="requirements" value={form.requirements} onChange={set("requirements")} rows={4} aria-describedby="requirements-hint" className={`${INPUT} resize-y ${border(false)}`} />
                </Field>
                <Field id="benefits" label="Benefits" optional>
                  <textarea id="benefits" value={form.benefits} onChange={set("benefits")} rows={3} className={`${INPUT} resize-y ${border(false)}`} />
                </Field>
              </div>
            </Card>

            <Card n={5} title="How do people apply?">
              <Field id="apply_url" label="Application link" error={errors.apply_url} hint="Candidates are sent here from the job page. Never ask applicants to pay a fee.">
                <div className="relative">
                  <ExternalLink className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9AA0B6]" aria-hidden />
                  <input id="apply_url" name="apply_url" value={form.apply_url} onChange={set("apply_url")} onBlur={() => form.apply_url && setForm((f) => ({ ...f, apply_url: normalizeUrl(f.apply_url) }))} inputMode="url" autoComplete="url" required placeholder="yourcompany.com/careers/apply" aria-invalid={!!errors.apply_url || undefined} aria-describedby={describe("apply_url", true)} className={`${INPUT} pl-10 ${border(errors.apply_url)}`} />
                </div>
              </Field>
            </Card>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="flex items-center gap-1.5 text-xs text-[#777D91]"><Clock className="h-3.5 w-3.5" aria-hidden />Submitted listings are reviewed before they appear.</p>
              <button type="submit" disabled={loading} className={`inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-8 py-3.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS}`}>
                {loading ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Submitting…</> : "Submit for review"}
              </button>
            </div>
          </form>

          <aside aria-label="Listing preview" className="lg:sticky lg:top-24"><Preview f={form} /></aside>
        </div>
      </div>
    </main>
  );
}