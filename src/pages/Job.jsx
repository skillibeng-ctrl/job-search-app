import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useJobFilters } from "../hooks/useJobFilters";
import JobRow from "../pages/JobsRow";
import FilterSidebar from "../component/FilterSidebar";
import { JobCardSkeleton, EmptyState, ErrorState } from "../component/states.jsx";
import { MOCK_JOBS } from "../data/Jobs.js";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, MapPin, Search, SlidersHorizontal, X } from "lucide-react";

/* =====================================================================
   BACKEND CONTRACT (unchanged)
   ===================================================================== */

const USE_MOCK = false;
const API_BASE = import.meta.env.VITE_API_URL || "";
const PAGE_SIZE = 10;

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include", ...options });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

function searchMock(filters, sort, page) {
  let results = [...MOCK_JOBS];

  if (filters.q) {
    const q = filters.q.toLowerCase();
    results = results.filter((j) => j.title.toLowerCase().includes(q) || j.company_name.toLowerCase().includes(q));
  }
  if (filters.loc) results = results.filter((j) => j.location.toLowerCase().includes(filters.loc.toLowerCase()));
  if (filters.arrangement) results = results.filter((j) => j.work_arrangement === filters.arrangement);
  else if (filters.remote === true) results = results.filter((j) => j.remote);
  if (filters.seniority) results = results.filter((j) => j.experience_level === filters.seniority);
  if (filters.jobType) results = results.filter((j) => j.job_type === filters.jobType);
  if (filters.postedWithin) {
    const cutoff = Date.now() - parseInt(filters.postedWithin, 10) * 8.64e7;
    results = results.filter((j) => new Date(j.posted_at).getTime() >= cutoff);
  }
  if (filters.minSalary) results = results.filter((j) => (j.salary_max ?? 0) >= parseInt(filters.minSalary, 10));

  results.sort((a, b) =>
    sort === "salary"
      ? (b.salary_max ?? 0) - (a.salary_max ?? 0)
      : new Date(b.posted_at) - new Date(a.posted_at)
  );

  const start = (page - 1) * PAGE_SIZE;
  return { jobs: results.slice(start, start + PAGE_SIZE), total: results.length };
}

const jobsApi = {
  async search(filters, { sort, page, signal }) {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 400));
      return searchMock(filters, sort, page);
    }
    const qs = new URLSearchParams();
    Object.entries({ ...filters, sort, page, pageSize: PAGE_SIZE }).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    });
    return request(`/api/jobs?${qs}`, { signal });
  },
  async setSaved(id, on) {
    if (!USE_MOCK) await request(`/api/jobs/${id}/save`, { method: on ? "PUT" : "DELETE" });
  },
};

/* ============================= helpers ============================= */

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };

const CSS = `
@keyframes jb-slide { from { transform: translateX(100%); } to { transform: none; } }
.jb-slide { animation: jb-slide .2s ease-out; }
@keyframes jb-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
.jb-rise { animation: jb-rise .35s ease-out both; }
@media (prefers-reduced-motion: reduce) { .jb-slide, .jb-rise { animation: none; } }
`;

const PRESETS = [
  { label: "Remote", patch: { arrangement: "remote", remote: true } },
  { label: "Engineering", patch: { q: "engineer" } },
  { label: "Design", patch: { q: "design" } },
  { label: "Marketing", patch: { q: "marketing" } },
  { label: "Finance", patch: { q: "finance" } },
];

function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem("savedJobs") || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function useSavedJobs() {
  const [saved, setSaved] = useState(readSaved);

  useEffect(() => {
    const sync = () => setSaved(readSaved());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const persist = (next) => {
    setSaved(next);
    try { localStorage.setItem("savedJobs", JSON.stringify(next)); } catch { }
    window.dispatchEvent(new Event("jobsUpdated"));
  };

  const toggle = async (id) => {
    const on = !saved.includes(id);
    const before = saved;
    persist(on ? [...saved, id] : saved.filter((x) => x !== id));
    try {
      await jobsApi.setSaved(id, on);
      if (on) toast.success("Job saved"); else toast("Job removed from saved");
    } catch {
      persist(before);
      toast.error("Couldn't update saved jobs. Please try again.");
    }
  };

  return [saved, toggle];
}

/* ============================= small components ============================= */

function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const from = Math.max(1, page - 2);
  const to = Math.min(totalPages, page + 2);
  const numbers = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const btn = `flex h-10 min-w-10 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition ${FOCUS}`;
  const idle = "border-[#E8EAF3] bg-white text-[#4B5068] hover:border-[#D3C9FF] hover:bg-[#F1EDFF]";

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} className={`${btn} ${idle} disabled:cursor-not-allowed disabled:opacity-40`} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </button>
      {from > 1 && <span className="px-1 text-[#777D91]" aria-hidden>…</span>}
      {numbers.map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-current={n === page ? "page" : undefined}
          aria-label={`Page ${n}`}
          className={`${btn} ${n === page ? "border-[#6845F5] bg-[#6845F5] text-white shadow-[0_6px_16px_-6px_rgba(104,69,245,.6)]" : idle}`}
        >
          {n}
        </button>
      ))}
      {to < totalPages && <span className="px-1 text-[#777D91]" aria-hidden>…</span>}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === totalPages} className={`${btn} ${idle} disabled:cursor-not-allowed disabled:opacity-40`} aria-label="Next page">
        <ChevronRight className="h-4 w-4" aria-hidden />
      </button>
    </nav>
  );
}

function FilterDrawer({ open, onClose, returnFocusRef, resultCount, onClear, activeCount, children }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab" || !panelRef.current) return;
      const f = [...panelRef.current.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const trigger = returnFocusRef.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      trigger?.focus();
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex lg:hidden">
      <div className="fixed inset-0 bg-[#10152E]/50 backdrop-blur-[2px]" onClick={onClose} aria-hidden />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="filters-title" className="jb-slide relative ml-auto flex h-full w-full max-w-sm flex-col bg-white shadow-2xl" style={FONT}>
        <div className="flex items-center justify-between border-b border-[#EEF0F7] px-5 py-4">
          <h2 id="filters-title" className="text-lg font-extrabold text-[#171A2E]">Filters</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close filters" className={`flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F8FC] text-[#4B5068] hover:bg-[#EEF0F7] ${FOCUS}`}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-6">{children}</div>
        <div className="flex gap-3 border-t border-[#EEF0F7] px-5 py-4">
          {activeCount > 0 && (
            <button type="button" onClick={onClear} className={`rounded-xl border border-[#E8EAF3] px-4 py-3 text-sm font-semibold text-[#4B5068] hover:bg-[#F7F8FC] ${FOCUS}`}>Clear</button>
          )}
          <button type="button" onClick={onClose} className={`flex-1 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white shadow-[0_6px_16px_-6px_rgba(104,69,245,.6)] hover:bg-[#5936E0] ${FOCUS}`}>
            {resultCount != null ? `Show ${resultCount.toLocaleString()} ${resultCount === 1 ? "job" : "jobs"}` : "Show results"}
          </button>
        </div>
      </div>
    </div>
  );
}

const SORTS = [
  { id: "recent", label: "Most recent" },
  { id: "salary", label: "Highest salary" },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/* ============================= page ============================= */

export default function Jobs() {
  const { filters, setFilters } = useJobFilters();
  const page = Math.max(1, parseInt(filters.page, 10) || 1);

  const [sort, setSort] = useState("recent");
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [q, setQ] = useState(filters.q ?? "");
  const [loc, setLoc] = useState(filters.loc ?? "");
  useEffect(() => { setQ(filters.q ?? ""); setLoc(filters.loc ?? ""); }, [filters.q, filters.loc]);

  const [saved, toggleSave] = useSavedJobs();
  const filterButtonRef = useRef(null);
  const resultsRef = useRef(null);

  const updateFilters = useCallback(
    (patch) => setFilters("page" in patch ? patch : { ...patch, page: 1 }),
    [setFilters]
  );

  useEffect(() => { document.title = "Find jobs | JobFlow"; }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    setStatus("loading");
    jobsApi.search(filters, { sort, page, signal: controller.signal })
      .then((json) => { if (!cancelled) { setData(json); setStatus("success"); } })
      .catch((err) => { if (!cancelled && err?.name !== "AbortError") setStatus("error"); });
    return () => { cancelled = true; controller.abort(); };
  }, [filters, sort, page, reloadKey]);

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useEffect(() => {
    if (status === "success" && page > totalPages) updateFilters({ page: totalPages });
  }, [status, page, totalPages, updateFilters]);

  const chips = useMemo(() => {
    const out = [];
    if (filters.arrangement) out.push({ key: "arr", label: cap(filters.arrangement), clear: { arrangement: "", remote: undefined } });
    else if (filters.remote === true) out.push({ key: "remote", label: "Remote", clear: { remote: undefined } });
    if (filters.seniority) out.push({ key: "seniority", label: cap(filters.seniority), clear: { seniority: "" } });
    if (filters.jobType) out.push({ key: "jobType", label: cap(filters.jobType), clear: { jobType: "" } });
    if (filters.postedWithin) out.push({ key: "posted", label: `Last ${filters.postedWithin} ${filters.postedWithin === "1" ? "day" : "days"}`, clear: { postedWithin: "" } });
    if (filters.minSalary) out.push({ key: "salary", label: `Min ${Number(filters.minSalary).toLocaleString()}`, clear: { minSalary: "" } });
    return out;
  }, [filters]);

  const clearFilters = () =>
    updateFilters({ remote: undefined, arrangement: "", seniority: "", jobType: "", postedWithin: "", minSalary: "" });

  const goToPage = (p) => {
    updateFilters({ page: p });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    resultsRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const submitSearch = (e) => {
    e.preventDefault();
    updateFilters({ q: q.trim(), loc: loc.trim() });
  };

  const firstLoad = !data && status === "loading";
  const refetching = Boolean(data) && status === "loading";
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  return (
    <main id="main" className="min-h-screen bg-[#F7F8FC] text-[#171A2E]" style={FONT}>
      <style>{CSS}</style>

      {/* ---------- Hero ---------- */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#E9E3FF] via-[#F1EDFF] to-[#F7F8FC] pb-12 pt-14">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 -top-24 h-80 w-80 rounded-full bg-[#6845F5]/15 blur-3xl" />
          <div className="absolute -right-24 top-4 h-72 w-72 rounded-full bg-[#B7A4FF]/30 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.1] tracking-tight text-[#10152E] sm:text-5xl lg:text-[3.5rem]">
            Find work you’ll actually love.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5068] sm:text-lg">
            Discover exciting opportunities, connect with leading companies, and take the next step in your career.
          </p>

          <form role="search" onSubmit={submitSearch} className="mt-8 flex max-w-4xl flex-col gap-2 rounded-2xl border border-white bg-white p-2 shadow-[0_24px_48px_-20px_rgba(104,69,245,.35)] sm:flex-row sm:items-center sm:gap-1">
            <label htmlFor="job-q" className="sr-only">Job title, skill or company</label>
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-[#F7F8FC] px-4 sm:bg-transparent">
              <Search className="h-5 w-5 shrink-0 text-[#6845F5]" aria-hidden />
              <input id="job-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill, or company" autoComplete="off" className="w-full bg-transparent py-3.5 text-base text-[#171A2E] outline-none placeholder:text-[#777D91]" />
            </div>
            <div className="hidden h-8 w-px bg-[#E8EAF3] sm:block" aria-hidden />
            <label htmlFor="job-loc" className="sr-only">City or remote</label>
            <div className="flex flex-1 items-center gap-3 rounded-xl bg-[#F7F8FC] px-4 sm:bg-transparent">
              <MapPin className="h-5 w-5 shrink-0 text-[#6845F5]" aria-hidden />
              <input id="job-loc" value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="City or “Remote”" autoComplete="off" className="w-full bg-transparent py-3.5 text-base text-[#171A2E] outline-none placeholder:text-[#777D91]" />
            </div>
            <button type="submit" className={`w-full rounded-xl bg-[#6845F5] px-8 py-3.5 text-base font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] sm:w-auto ${FOCUS}`}>Search jobs</button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-[#777D91]">Popular:</span>
            {PRESETS.map((p) => (
              <button key={p.label} type="button" onClick={() => updateFilters(p.patch)} className={`rounded-full border border-[#D9D0FF] bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-[#4A2FC4] transition hover:border-[#6845F5] hover:bg-white ${FOCUS}`}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ---------- Results ---------- */}
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside aria-label="Filters" className="hidden lg:block">
            <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-[0_1px_2px_rgba(16,21,46,.04)]">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#171A2E]">Filters</h2>
                {chips.length > 0 && (
                  <button type="button" onClick={clearFilters} className={`rounded text-sm font-semibold text-[#6845F5] hover:underline ${FOCUS}`}>Reset</button>
                )}
              </div>
              <FilterSidebar filters={filters} setFilters={updateFilters} />
            </div>
          </aside>

          <section ref={resultsRef} aria-labelledby="results-heading" className="scroll-mt-24">
            <h2 id="results-heading" className="sr-only">Search results</h2>

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div aria-live="polite">
                {data && status !== "error" && (
                  total === 0 ? (
                    <p className="text-lg font-bold">No jobs found</p>
                  ) : (
                    <>
                      <p className="text-2xl font-extrabold tracking-tight">
                        {total.toLocaleString()} {total === 1 ? "job" : "jobs"} available
                        {filters.q && <span className="font-semibold text-[#777D91]"> for “{filters.q}”</span>}
                      </p>
                      <p className="mt-0.5 text-sm text-[#777D91]">Showing {from}–{to}</p>
                    </>
                  )
                )}
                {USE_MOCK && (
                  <p className="mt-2 inline-block rounded-md bg-[#FFF1DC] px-2.5 py-1 text-xs font-bold text-[#9A5B00]">Demo data — not real vacancies</p>
                )}
              </div>

              <div className="flex items-center gap-3">
                <div role="radiogroup" aria-label="Sort by" className="inline-flex rounded-xl border border-[#E8EAF3] bg-white p-1">
                  {SORTS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={sort === s.id}
                      onClick={() => { setSort(s.id); updateFilters({ page: 1 }); }}
                      className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${FOCUS} ${sort === s.id ? "bg-[#6845F5] text-white shadow-sm" : "text-[#4B5068] hover:bg-[#F1EDFF]"}`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <button
                  ref={filterButtonRef}
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className={`flex items-center gap-2 rounded-xl border border-[#E8EAF3] bg-white px-4 py-2.5 text-sm font-semibold text-[#4B5068] hover:bg-[#F1EDFF] lg:hidden ${FOCUS}`}
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden />
                  Filters
                  {chips.length > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6845F5] px-1.5 text-xs font-bold text-white">{chips.length}</span>}
                </button>
              </div>
            </div>

            {chips.length > 0 && (
              <ul className="mb-5 flex flex-wrap items-center gap-2" aria-label="Applied filters">
                {chips.map((c) => (
                  <li key={c.key}>
                    <button type="button" onClick={() => updateFilters(c.clear)} aria-label={`Remove filter: ${c.label}`} className={`flex items-center gap-1.5 rounded-full border border-[#D9D0FF] bg-[#F1EDFF] py-1.5 pl-3.5 pr-2.5 text-sm font-semibold text-[#4A2FC4] hover:bg-[#E6DFFF] ${FOCUS}`}>
                      {c.label}<X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </li>
                ))}
                <li>
                  <button type="button" onClick={clearFilters} className={`rounded px-1 text-sm font-semibold text-[#777D91] hover:text-[#171A2E] hover:underline ${FOCUS}`}>Clear all</button>
                </li>
              </ul>
            )}

            {firstLoad && (
              <div className="space-y-4" role="status" aria-label="Loading jobs">
                {Array.from({ length: 5 }).map((_, i) => <JobCardSkeleton key={i} />)}
              </div>
            )}

            {status === "error" && <ErrorState onRetry={() => setReloadKey((k) => k + 1)} />}

            {data && status !== "error" && total === 0 && !refetching && (
              <EmptyState filters={filters} setFilters={updateFilters} />
            )}

            {data && status !== "error" && data.jobs.length > 0 && (
              <>
                <ul aria-busy={refetching} className={`space-y-4 transition-opacity ${refetching ? "opacity-60" : ""}`}>
                  {data.jobs.map((job, i) => (
                    <li key={job.id} className="jb-rise" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                      <JobRow job={job} saved={saved.includes(job.id)} onSave={toggleSave} />
                    </li>
                  ))}
                </ul>
                <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
              </>
            )}
          </section>
        </div>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        returnFocusRef={filterButtonRef}
        resultCount={data ? total : null}
        activeCount={chips.length}
        onClear={clearFilters}
      >
        <FilterSidebar filters={filters} setFilters={updateFilters} />
      </FilterDrawer>
    </main>
  );
}