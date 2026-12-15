import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight, BadgeCheck, Briefcase, Building2, RotateCcw, Search, SearchX, TriangleAlert, X, Zap,
} from "lucide-react";

const API_BASE = "http://localhost:4000";

/* Brand tokens (from the JobFlow redesign brief) */
const BRAND = "#6845F5";
const NAVY = "#10152E";
const INK = "#171A2E";
const MUTED = "#777D91";
const BG = "#F7F8FC";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

/* Calm, on-brand tints for logo fallbacks (bg + text) */
const TINTS = [
  "bg-[#EFEBFF] text-[#4B2BC8]",
  "bg-[#E3F7F0] text-[#0B6B4F]",
  "bg-[#E8F0FF] text-[#2851B8]",
  "bg-[#FFF1E5] text-[#A84E0B]",
  "bg-[#FDEBF3] text-[#A3225F]",
  "bg-[#EAF6FB] text-[#0F6A8A]",
];

const SORTS = [
  { id: "roles", label: "Most roles" },
  { id: "az", label: "A–Z" },
];

function hash(str = "") {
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

const rolesLabel = (n) => `${n} open ${n === 1 ? "role" : "roles"}`;

/* ============================= small pieces ============================= */

function Avatar({ name = "", website, size = "h-14 w-14", text = "text-lg" }) {
  const [broken, setBroken] = useState(false);
  const logo = getLogo(website);
  const tint = TINTS[hash(name) % TINTS.length];
  const initials =
    name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

  if (logo && !broken) {
    return (
      <img
        src={logo}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        loading="lazy"
        className={`${size} shrink-0 rounded-2xl border border-[#E7E9F2] bg-white object-contain p-2`}
      />
    );
  }

  return (
    <div
      className={`${size} ${text} ${tint} flex shrink-0 items-center justify-center rounded-2xl font-extrabold`}
      aria-hidden
    >
      {initials}
    </div>
  );
}

function RolesPill({ roles }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${
        roles > 0 ? "bg-[#EFEBFF] text-[#4B2BC8]" : "bg-slate-100 text-slate-600"
      }`}
    >
      <Briefcase className="h-4 w-4" aria-hidden />
      {rolesLabel(roles)}
    </span>
  );
}

function FeaturedCard({ company, rank }) {
  const roles = company.openPositions ?? 0;
  return (
    <Link
      to={`/jobs?company=${encodeURIComponent(company.name)}`}
      className={`group flex flex-col rounded-3xl border border-[#E7E9F2] bg-white p-6 shadow-[0_12px_32px_-16px_rgba(16,21,46,0.18)] transition motion-safe:hover:-translate-y-1 hover:border-[#6845F5]/40 hover:shadow-[0_24px_48px_-20px_rgba(104,69,245,0.35)] ${FOCUS}`}
    >
      <div className="flex items-start justify-between">
        <Avatar name={company.name} website={company.website} size="h-16 w-16" text="text-xl" />
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E5] px-2.5 py-1 text-xs font-bold text-[#A84E0B]">
          <Zap className="h-3.5 w-3.5" aria-hidden /> Hiring most · #{rank}
        </span>
      </div>

      <h3 className="mt-5 truncate text-xl font-bold text-[#171A2E] transition-colors group-hover:text-[#6845F5]">
        {company.name}
      </h3>
      <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#0B6B4F]">
        <BadgeCheck className="h-4 w-4" aria-hidden /> Verified company
      </p>

      <div className="mt-6 flex items-center justify-between border-t border-[#E7E9F2] pt-4">
        <RolesPill roles={roles} />
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFEBFF] text-[#6845F5] transition group-hover:bg-[#6845F5] group-hover:text-white">
          <ArrowRight className="h-4 w-4" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

function CompanyRow({ company }) {
  const roles = company.openPositions ?? 0;
  return (
    <Link
      to={`/jobs?company=${encodeURIComponent(company.name)}`}
      className={`group flex items-center gap-4 bg-white px-5 py-4 transition hover:bg-[#F7F5FF] ${FOCUS} focus-visible:-outline-offset-2`}
    >
      <Avatar name={company.name} website={company.website} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold text-[#171A2E] transition-colors group-hover:text-[#6845F5]">
          {company.name}
        </h3>
        <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-[#0B6B4F]">
          <BadgeCheck className="h-4 w-4" aria-hidden /> Verified
        </p>
      </div>
      <RolesPill roles={roles} />
      <ArrowRight
        className="hidden h-4 w-4 shrink-0 text-[#777D91] transition group-hover:translate-x-0.5 group-hover:text-[#6845F5] sm:block"
        aria-hidden
      />
    </Link>
  );
}

function RowSkeleton() {
  return (
    <div className="flex items-center gap-4 bg-white px-5 py-4">
      <div className="h-14 w-14 rounded-2xl bg-slate-200" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-1/2 rounded bg-slate-200" />
        <div className="h-3 w-1/4 rounded bg-slate-100" />
      </div>
      <div className="h-8 w-28 rounded-full bg-slate-100" />
    </div>
  );
}

function FeaturedSkeleton() {
  return (
    <div className="rounded-3xl border border-[#E7E9F2] bg-white p-6">
      <div className="h-16 w-16 rounded-2xl bg-slate-200" />
      <div className="mt-5 h-5 w-2/3 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-1/3 rounded bg-slate-100" />
      <div className="mt-6 h-9 w-40 rounded-full bg-slate-100" />
    </div>
  );
}

function StateCard({ icon: Icon, tone, title, text, children }) {
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[#E7E9F2] bg-white px-8 py-14 text-center shadow-sm">
      <div className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl ${tone}`}>
        <Icon className="h-7 w-7" aria-hidden />
      </div>
      <h3 className="text-lg font-bold text-[#171A2E]">{title}</h3>
      <p className="mt-2 text-sm text-[#5E6478]">{text}</p>
      {children}
    </div>
  );
}

/* ============================= page ============================= */

export default function Companies() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const sort = searchParams.get("sort") === "az" ? "az" : "roles";
  const hiringOnly = searchParams.get("hiring") === "1";

  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const searchRef = useRef(null);

  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");

  /* keep filters in the URL so a view can be shared or bookmarked */
  const setParam = useCallback(
    (key, value) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const load = useCallback((signal) => {
    setLoading(true);
    setError(false);
    fetch(`${API_BASE}/api/companies`, { signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => setCompanies(Array.isArray(data) ? data : data.companies || []))
      .catch((err) => {
        if (err.name !== "AbortError") setError(true);
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  /* Cmd/Ctrl + K focuses the search */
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

  const hiringCount = useMemo(
    () => companies.filter((c) => (c.openPositions ?? 0) > 0).length,
    [companies]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = companies.filter((c) => (c.name || "").toLowerCase().includes(q));
    if (hiringOnly) list = list.filter((c) => (c.openPositions ?? 0) > 0);
    list.sort((a, b) =>
      sort === "az"
        ? (a.name || "").localeCompare(b.name || "")
        : (b.openPositions ?? 0) - (a.openPositions ?? 0) || (a.name || "").localeCompare(b.name || "")
    );
    return list;
  }, [companies, query, sort, hiringOnly]);

  /* top 3 get a larger card, only on the default view */
  const featured = useMemo(() => {
    const isDefaultView = !query.trim() && !hiringOnly && sort === "roles";
    if (!isDefaultView || results.length <= 6) return [];
    return results.filter((c) => (c.openPositions ?? 0) > 0).slice(0, 3);
  }, [results, query, hiringOnly, sort]);

  const featuredIds = useMemo(() => new Set(featured.map((c) => c.id)), [featured]);
  const listItems = featured.length ? results.filter((c) => !featuredIds.has(c.id)) : results;

  const stats = [
    { value: companies.length.toLocaleString(), label: "Verified companies" },
    { value: totalRoles.toLocaleString(), label: "Open roles" },
    { value: hiringCount.toLocaleString(), label: "Hiring right now" },
  ];

  const heading = loading
    ? "Loading companies…"
    : query
    ? `${results.length} ${results.length === 1 ? "result" : "results"} for “${query}”`
    : `${results.length} ${results.length === 1 ? "company" : "companies"}${hiringOnly ? " hiring now" : ""}`;

  return (
    <div className="min-h-screen font-['Plus_Jakarta_Sans',Inter,system-ui,sans-serif]" style={{ background: BG, color: INK }}>
      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-[#EFEBFF] to-[#F7F8FC] pb-16 pt-20">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full bg-[#6845F5]/20 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(#6845F51f_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>

        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D9D3FA] bg-white/80 px-4 py-2 text-xs font-semibold text-[#4B2BC8] shadow-sm backdrop-blur">
            <Building2 className="h-4 w-4" aria-hidden />
            Verified employers, hand-screened
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-5xl lg:text-6xl" style={{ color: NAVY }}>
            Find a company worth <span style={{ color: BRAND }}>working for</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-[#5E6478]">
            See who is hiring, check their open roles, and apply straight to the employer.
          </p>

          {/* search */}
          <form role="search" onSubmit={(e) => e.preventDefault()} className="mx-auto mt-9 max-w-xl">
            <label htmlFor="company-search" className="sr-only">Search companies</label>
            <div className="flex items-center gap-3 rounded-2xl border border-[#E7E9F2] bg-white p-2 pl-5 shadow-[0_20px_50px_-16px_rgba(104,69,245,0.3)] transition focus-within:border-[#6845F5]/50 focus-within:ring-4 focus-within:ring-[#6845F5]/10">
              <Search className="h-5 w-5 shrink-0 text-[#6845F5]" aria-hidden />
              <input
                id="company-search"
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setParam("q", e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && query) setParam("q", "");
                }}
                placeholder="Search companies, e.g. Stripe, Paystack"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent py-3 text-sm text-[#171A2E] outline-none placeholder:text-slate-500 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => { setParam("q", ""); searchRef.current?.focus(); }}
                  aria-label="Clear search"
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition hover:bg-[#EFEBFF] hover:text-[#4B2BC8] ${FOCUS}`}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="mr-1 hidden rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-500 sm:block">
                  {isMac ? "⌘K" : "Ctrl K"}
                </kbd>
              )}
            </div>
          </form>

          {/* stats */}
          {!loading && !error && companies.length > 0 && (
            <dl className="mx-auto mt-12 grid max-w-xl grid-cols-3 divide-x divide-[#E7E9F2]">
              {stats.map(({ value, label }) => (
                <div key={label} className="px-4">
                  <dt className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: NAVY }}>{value}</dt>
                  <dd className="mt-1 text-xs font-medium text-[#5E6478]">{label}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* ================= RESULTS ================= */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        {/* toolbar */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight" style={{ color: NAVY }} aria-live="polite">
            {heading}
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setParam("hiring", hiringOnly ? "" : "1")}
              aria-pressed={hiringOnly}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${FOCUS} ${
                hiringOnly
                  ? "border-[#6845F5] bg-[#EFEBFF] text-[#4B2BC8]"
                  : "border-[#E7E9F2] bg-white text-[#3D435A] hover:border-[#D9D3FA]"
              }`}
            >
              <Zap className="h-4 w-4" aria-hidden /> Hiring now
            </button>

            <div role="group" aria-label="Sort companies" className="inline-flex rounded-xl border border-[#E7E9F2] bg-white p-1">
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setParam("sort", s.id === "roles" ? "" : s.id)}
                  aria-pressed={sort === s.id}
                  className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${FOCUS} ${
                    sort === s.id ? "bg-[#6845F5] text-white shadow-md shadow-[#6845F5]/30" : "text-[#3D435A] hover:text-[#4B2BC8]"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <Link
              to="/jobs"
              className={`hidden items-center gap-1.5 rounded-lg px-1 text-sm font-semibold text-[#4B2BC8] transition hover:text-[#10152E] sm:inline-flex ${FOCUS}`}
            >
              Browse all jobs <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>

        {/* loading */}
        {loading && (
          <div aria-busy="true" className="motion-safe:animate-pulse">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => <FeaturedSkeleton key={i} />)}
            </div>
            <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-[#E7E9F2] bg-[#E7E9F2] lg:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => <RowSkeleton key={i} />)}
            </div>
          </div>
        )}

        {/* error */}
        {error && !loading && (
          <StateCard
            icon={TriangleAlert}
            tone="bg-rose-50 text-rose-600"
            title="Couldn’t load companies"
            text="We couldn’t reach the server. Check your connection and try again."
          >
            <button
              type="button"
              onClick={() => load()}
              className={`mt-6 inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#6845F5]/30 transition hover:bg-[#5A38E0] ${FOCUS}`}
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> Try again
            </button>
          </StateCard>
        )}

        {/* empty */}
        {!loading && !error && results.length === 0 && (
          <StateCard
            icon={SearchX}
            tone="bg-[#EFEBFF] text-[#6845F5]"
            title={query || hiringOnly ? "No companies match" : "No companies yet"}
            text={
              query || hiringOnly
                ? "Try a different name or remove a filter."
                : "Companies will show up here as employers join."
            }
          >
            {(query || hiringOnly) && (
              <button
                type="button"
                onClick={() => setSearchParams({}, { replace: true })}
                className={`mt-6 rounded-xl border border-[#D9D3FA] bg-white px-5 py-2.5 text-sm font-semibold text-[#4B2BC8] transition hover:bg-[#EFEBFF] ${FOCUS}`}
              >
                Clear filters
              </button>
            )}
          </StateCard>
        )}

        {/* featured */}
        {!loading && !error && featured.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {featured.map((company, i) => (
              <FeaturedCard key={company.id ?? company.name} company={company} rank={i + 1} />
            ))}
          </div>
        )}

        {/* directory list */}
        {!loading && !error && listItems.length > 0 && (
          <>
            {featured.length > 0 && (
              <h3 className="mb-4 mt-12 text-sm font-bold text-[#5E6478]">All companies</h3>
            )}
            <div className={`grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-[#E7E9F2] bg-[#E7E9F2] lg:grid-cols-2 ${featured.length ? "" : "mt-0"}`}>
              {listItems.map((company) => (
                <CompanyRow key={company.id ?? company.name} company={company} />
              ))}
            </div>
          </>
        )}

        {/* employer CTA (light, no dark box) */}
        {!loading && !error && (
          <div className="mt-20 flex flex-col items-start justify-between gap-6 rounded-[28px] border border-[#D9D3FA] bg-[#EFEBFF] px-8 py-10 sm:flex-row sm:items-center sm:px-12">
            <div className="max-w-lg">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl" style={{ color: NAVY }}>
                Is your company hiring?
              </h2>
              <p className="mt-2 text-[#5E6478]">
                Reach verified candidates and post your first role in minutes.
              </p>
            </div>
            <Link
              to="/register?role=employer"
              className={`group inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#6845F5] px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#6845F5]/30 transition hover:bg-[#5A38E0] ${FOCUS}`}
            >
              Post a job
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}