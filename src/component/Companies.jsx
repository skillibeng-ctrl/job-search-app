import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, BadgeCheck, Briefcase, Building2, Flame, RotateCcw, Search, SearchX, TriangleAlert, X,
} from "lucide-react";

const API_BASE = "http://localhost:4000";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

const GRADIENTS = [
  "from-violet-600 to-indigo-600",
  "from-fuchsia-500 to-violet-600",
  "from-indigo-500 to-sky-500",
  "from-purple-600 to-pink-500",
  "from-blue-600 to-violet-500",
  "from-emerald-500 to-teal-600",
];

const SORTS = [
  { id: "roles", label: "Most roles" },
  { id: "az", label: "A–Z" },
];

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function getLogo(website) {
  if (!website) return null;
  try {
    const domain = new URL(website.startsWith("http") ? website : `https://${website}`).hostname.replace(/^www\./, "");
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    return null;
  }
}

/* ============================= small pieces ============================= */

function Avatar({ name, website, size = "h-16 w-16" }) {
  const [broken, setBroken] = useState(false);
  const logo = getLogo(website);
  const gradient = GRADIENTS[hash(name) % GRADIENTS.length];
  const initials =
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

  if (logo && !broken) {
    return (
      <img
        src={logo}
        alt={`${name} logo`}
        onError={() => setBroken(true)}
        loading="lazy"
        className={`${size} shrink-0 rounded-2xl border-4 border-white bg-white object-contain p-2.5 shadow-lg shadow-violet-900/10`}
      />
    );
  }

  return (
    <div
      className={`${size} flex shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br ${gradient} text-xl font-bold text-white shadow-lg shadow-violet-900/10`}
      aria-hidden
    >
      {initials}
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-sm motion-safe:animate-pulse">
      <div className="h-20 bg-violet-100/70" />
      <div className="p-6 pt-0">
        <div className="-mt-8 h-16 w-16 rounded-2xl border-4 border-white bg-violet-200" />
        <div className="mt-4 h-5 w-2/3 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-1/3 rounded bg-slate-100" />
        <div className="mt-6 h-px bg-slate-100" />
        <div className="mt-4 h-4 w-1/2 rounded bg-slate-200" />
      </div>
    </div>
  );
}

function CompanyCard({ company, hot }) {
  const gradient = GRADIENTS[hash(company.name) % GRADIENTS.length];
  const roles = company.openPositions ?? 0;

  return (
    <Link
      to={`/jobs?company=${encodeURIComponent(company.name)}`}
      className={`group relative flex flex-col overflow-hidden rounded-3xl border border-violet-100 bg-white shadow-[0_10px_40px_-18px_rgba(91,33,182,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:shadow-[0_30px_70px_-20px_rgba(91,33,182,0.4)] ${FOCUS}`}
    >
      {/* banner */}
      <div className={`relative h-20 bg-gradient-to-br ${gradient} opacity-90 transition-opacity group-hover:opacity-100`}>
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(#ffffff30_1px,transparent_1px)] [background-size:16px_16px]"
        />
        {hot && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-orange-600 shadow-sm">
            <Flame className="h-3 w-3" aria-hidden /> Top hiring
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-6 pb-6">
        <div className="-mt-8">
          <Avatar name={company.name} website={company.website} />
        </div>

        <h3 className="mt-4 truncate text-lg font-bold text-[#0B0720] transition-colors group-hover:text-violet-700">
          {company.name}
        </h3>
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-600">
          <BadgeCheck className="h-4 w-4" aria-hidden /> Verified company
        </p>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${
              roles > 0 ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-500"
            }`}
          >
            <Briefcase className="h-4 w-4" aria-hidden />
            {roles} open {roles === 1 ? "role" : "roles"}
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-50 text-violet-600 transition-all duration-300 group-hover:bg-violet-600 group-hover:text-white">
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ============================= page ============================= */

export default function Companies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("roles");
  const searchRef = useRef(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetch(`${API_BASE}/api/companies`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => setCompanies(data.companies || []))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // ⌘K / Ctrl+K focuses the search
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const totalRoles = useMemo(
    () => companies.reduce((sum, c) => sum + (c.openPositions ?? 0), 0),
    [companies]
  );

  const topIds = useMemo(
    () =>
      new Set(
        [...companies]
          .filter((c) => (c.openPositions ?? 0) > 0)
          .sort((a, b) => b.openPositions - a.openPositions)
          .slice(0, 3)
          .map((c) => c.id)
      ),
    [companies]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? companies.filter((c) => c.name.toLowerCase().includes(q)) : [...companies];
    list.sort((a, b) =>
      sort === "az"
        ? a.name.localeCompare(b.name)
        : (b.openPositions ?? 0) - (a.openPositions ?? 0) || a.name.localeCompare(b.name)
    );
    return list;
  }, [companies, query, sort]);

  const stats = [
    { value: companies.length.toLocaleString(), label: "Verified companies" },
    { value: totalRoles.toLocaleString(), label: "Open roles" },
    { value: "100%", label: "Hand-screened" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F5FF]">
      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-white to-[#F7F5FF] pb-20 pt-24">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-gradient-to-br from-violet-600/35 via-indigo-500/20 to-transparent blur-3xl" />
          <div className="absolute -left-32 top-40 h-80 w-80 rounded-full bg-violet-200/50 blur-[100px]" />
          <div className="absolute inset-0 bg-[radial-gradient(#7c3aed22_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>

        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-violet-800 shadow-sm backdrop-blur">
            <Building2 className="h-4 w-4" aria-hidden />
            Discover great places to work
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.045em] text-[#0B0720] sm:text-5xl lg:text-6xl">
            Find your next <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
              dream company
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Browse verified companies hiring right now. See who they are, and find the role that fits you.
          </p>

          {/* search */}
          <div className="relative mx-auto mt-9 max-w-xl">
            <label htmlFor="company-search" className="sr-only">Search companies</label>
            <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-white p-2 pl-5 shadow-[0_20px_50px_-12px_rgba(91,33,182,0.25)] transition-all focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-500/10">
              <Search className="h-5 w-5 shrink-0 text-violet-600" aria-hidden />
              <input
                id="company-search"
                ref={searchRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search companies, e.g. Stripe, GitLab, Paystack"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => { setQuery(""); searchRef.current?.focus(); }}
                  aria-label="Clear search"
                  className={`flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-violet-50 hover:text-violet-700 ${FOCUS}`}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="mr-1 hidden rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-400 sm:block">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>

          {/* stats */}
          {!loading && !error && companies.length > 0 && (
            <dl className="mx-auto mt-12 grid max-w-xl grid-cols-3 divide-x divide-violet-100">
              {stats.map(({ value, label }) => (
                <div key={label} className="px-4">
                  <dt className="text-2xl font-extrabold tracking-tight text-[#0B0720] sm:text-3xl">{value}</dt>
                  <dd className="mt-1 text-xs font-medium text-slate-500">{label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* ================= GRID ================= */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0B0720]">
            {loading
              ? "Loading companies…"
              : query
              ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${query}”`
              : `${results.length} ${results.length === 1 ? "company" : "companies"} hiring`}
          </h2>

          <div className="flex items-center gap-3">
            <div role="group" aria-label="Sort companies" className="inline-flex rounded-xl border border-violet-100 bg-white p-1 shadow-sm">
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSort(s.id)}
                  aria-pressed={sort === s.id}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${FOCUS} ${
                    sort === s.id
                      ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/30"
                      : "text-slate-600 hover:text-violet-700"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <Link
              to="/jobs"
              className={`hidden items-center gap-1.5 rounded-lg text-sm font-semibold text-violet-700 transition hover:text-violet-900 sm:inline-flex ${FOCUS}`}
            >
              Browse all jobs <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>

        {/* loading */}
        {loading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => <CardSkeleton key={i} />)}
          </div>
        )}

        {/* error */}
        {error && !loading && (
          <div className="mx-auto max-w-md rounded-3xl border border-rose-100 bg-white px-8 py-14 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
              <TriangleAlert className="h-7 w-7" aria-hidden />
            </div>
            <h3 className="text-lg font-bold text-[#0B0720]">Couldn’t load companies</h3>
            <p className="mt-2 text-sm text-slate-500">Check your connection and try again.</p>
            <button
              type="button"
              onClick={load}
              className={`mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 ${FOCUS}`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> Try again
            </button>
          </div>
        )}

        {/* empty */}
        {!loading && !error && results.length === 0 && (
          <div className="mx-auto max-w-md rounded-3xl border border-violet-100 bg-white px-8 py-14 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <SearchX className="h-7 w-7" aria-hidden />
            </div>
            <h3 className="text-lg font-bold text-[#0B0720]">
              {query ? "No companies match your search" : "No companies yet"}
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              {query ? "Try a different name or clear the search." : "Companies will show up here as employers join."}
            </p>
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className={`mt-6 rounded-xl border border-violet-200 bg-white px-5 py-2.5 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 ${FOCUS}`}
              >
                Clear search
              </button>
            )}
          </div>
        )}

        {/* results */}
        {!loading && !error && results.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {results.map((company) => (
              <CompanyCard
                key={company.id}
                company={company}
                hot={sort === "roles" && !query && topIds.has(company.id)}
              />
            ))}
          </div>
        )}

        {/* employer CTA */}
        {!loading && !error && (
          <div className="relative mt-20 overflow-hidden rounded-[32px] bg-[#0B0720] px-6 py-14 text-center shadow-[0_40px_100px_-30px_rgba(76,29,149,0.8)] ring-1 ring-white/10 sm:px-12">
            <div aria-hidden className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-violet-600/40 blur-[100px]" />
            <div aria-hidden className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-indigo-500/30 blur-[100px]" />
            <div className="relative mx-auto max-w-xl">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Is your company hiring?
              </h2>
              <p className="mt-3 text-slate-300">
                Get in front of verified candidates and post your first role in minutes.
              </p>
              <Link
                to="/register?role=employer"
                className="group mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#0B0720] shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5"
              >
                Post a job
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}