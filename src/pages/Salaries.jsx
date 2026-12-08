import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Globe, MapPin, Search, Sparkles, TrendingUp, X, Loader2 } from "lucide-react";

const API_BASE = "http://localhost:4000";
const CURRENCY_LABEL = { NGN: "₦ Naira", USD: "$ US dollars", GBP: "£ British pounds", EUR: "€ Euros" };
const SYMBOL = { NGN: "₦", USD: "$", GBP: "£", EUR: "€" };

const TYPE_STYLE = {
  Remote: "bg-violet-100 text-violet-700",
  Hybrid: "bg-indigo-100 text-indigo-700",
  "On-site": "bg-slate-100 text-slate-700",
};

function formatMoney(n, currency) {
  if (!n) return "N/A";
  const sym = SYMBOL[currency] ?? "";
  const trim = (v) => String(Math.round(v * 10) / 10);
  if (n >= 1_000_000) return `${sym}${trim(n / 1_000_000)}M`;
  if (n >= 1_000) return `${sym}${trim(n / 1_000)}k`;
  return `${sym}${n}`;
}

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition-all ${FOCUS} ${
        active
          ? "border-transparent bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30"
          : "border-violet-100 bg-white text-slate-700 shadow-sm hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
      }`}
    >
      {children}
    </button>
  );
}

export default function Salaries() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [search, setSearch] = useState("");
  const [type, setType] = useState("All");
  const [currency, setCurrency] = useState("All");
  const [sort, setSort] = useState("role");

  // 🔥 Fetch real data from the database
  useEffect(() => {
    fetch(`${API_BASE}/api/salaries`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((json) => {
        // Clean up the data (rounding averages, filtering out empty results)
        const cleaned = (json.salaries || [])
          .filter(d => d.min > 0 && d.max > 0)
          .map(d => ({
            ...d,
            min: Math.round(d.avg_min),
            max: Math.round(d.avg_max),
          }));
        setData(cleaned);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  const types = useMemo(() => ["All", ...new Set(data.map((d) => d.type))], [data]);
  const currencies = useMemo(() => ["All", ...new Set(data.map((d) => d.currency))], [data]);

  const scale = useMemo(() => {
    const out = {};
    data.forEach((d) => { out[d.currency] = Math.max(out[d.currency] ?? 0, d.max); });
    return out;
  }, [data]);

  const effectiveSort = sort === "pay" && currency !== "All" ? "pay" : "role";

  const results = useMemo(() => {
    const terms = search.toLowerCase().split(/\s+/).filter(Boolean);
    const list = data.filter(
      (d) =>
        (type === "All" || d.type === type) &&
        (currency === "All" || d.currency === currency) &&
        terms.every((t) => `${d.role} ${d.location}`.toLowerCase().includes(t))
    );
    return list.sort((a, b) => (effectiveSort === "pay" ? b.max - a.max : a.role.localeCompare(b.role)));
  }, [data, search, type, currency, effectiveSort]);

  const filtersActive = search || type !== "All" || currency !== "All";
  const clearAll = () => { setSearch(""); setType("All"); setCurrency("All"); setSort("role"); };

  const locationCount = useMemo(() => new Set(data.map((d) => d.location)).size, [data]);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F5FF] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-violet-600 mx-auto mb-4" />
          <p className="text-slate-600 font-medium">Loading salary data...</p>
        </div>
      </div>
    );
  }

  return (
    <main id="main" className="relative isolate min-h-screen overflow-hidden bg-[#F7F5FF] pb-24 pt-16">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-gradient-to-br from-violet-600/35 via-indigo-500/20 to-transparent blur-3xl" />
        <div className="absolute -left-32 top-72 h-80 w-80 rounded-full bg-violet-200/50 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#7c3aed22_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_60%)]" />
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-12 max-w-2xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-violet-800 shadow-sm backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Salary guide
          </div>
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.04em] text-[#0B0720] sm:text-5xl lg:text-6xl">
            Know your worth{" "}
            <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
              before you apply
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-slate-600">
            Explore typical salary ranges for top roles in Nigeria and around the world.
          </p>

          <dl className="mx-auto mt-8 grid max-w-md grid-cols-3 divide-x divide-violet-100">
            {[
              [data.length, "Roles"],
              [locationCount, "Locations"],
              [Math.max(currencies.length - 1, 0), "Currencies"],
            ].map(([value, label]) => (
              <div key={label} className="px-4">
                <dt className="text-2xl font-extrabold tracking-tight text-[#0B0720]">{value}</dt>
                <dd className="mt-0.5 text-xs font-medium text-slate-500">{label}</dd>
              </div>
            ))}
          </dl>
        </header>

        {error && (
          <p role="note" className="mx-auto mb-8 max-w-2xl rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm text-rose-900">
            Failed to load salary data. Please ensure the backend is running.
          </p>
        )}

        <div className="mx-auto mb-8 max-w-2xl">
          <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-white p-2 pl-5 shadow-[0_20px_50px_-12px_rgba(91,33,182,0.25)] transition-all focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-500/10">
            <Search className="h-5 w-5 shrink-0 text-violet-600" aria-hidden />
            <label htmlFor="salary-search" className="sr-only">Search by job title or location</label>
            <input
              id="salary-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by job title or location"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent py-3 text-slate-900 outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-violet-50 hover:text-violet-700 ${FOCUS}`}
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        </div>

        <div className="mb-8 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Work type">
            {types.map((t) => (
              <Chip key={t} active={type === t} onClick={() => setType(t)}>{t === "All" ? "All work types" : t}</Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Currency">
              {currencies.map((c) => (
                <Chip key={c} active={currency === c} onClick={() => setCurrency(c)}>
                  {c === "All" ? "All currencies" : CURRENCY_LABEL[c] ?? c}
                </Chip>
              ))}
            </div>

            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="salary-sort" className="font-medium text-slate-500">Sort by</label>
              <select
                id="salary-sort"
                value={effectiveSort}
                onChange={(e) => setSort(e.target.value)}
                className={`rounded-xl border border-violet-100 bg-white px-3 py-2 text-sm font-medium text-slate-900 shadow-sm ${FOCUS}`}
              >
                <option value="role">Job title (A–Z)</option>
                <option value="pay" disabled={currency === "All"}>
                  {currency === "All" ? "Highest pay (pick a currency)" : "Highest pay"}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="mb-5 flex items-center justify-between text-sm">
          <p aria-live="polite" className="font-semibold text-slate-600">
            {results.length} {results.length === 1 ? "role" : "roles"}
          </p>
          {filtersActive && (
            <button type="button" onClick={clearAll} className={`inline-flex items-center gap-1 rounded font-semibold text-violet-700 hover:text-violet-900 ${FOCUS}`}>
              <X className="h-4 w-4" aria-hidden /> Clear filters
            </button>
          )}
        </div>

        {results.length > 0 ? (
          <ul className="grid gap-6 md:grid-cols-2">
            {results.map((item) => {
              const top = scale[item.currency] || item.max;
              const left = (item.min / top) * 100;
              const width = ((item.max - item.min) / top) * 100;
              return (
                <li key={item.role + item.location}>
                  <article className="group flex h-full flex-col rounded-3xl border border-violet-100 bg-white p-6 shadow-[0_10px_40px_-18px_rgba(91,33,182,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:shadow-[0_30px_70px_-20px_rgba(91,33,182,0.4)]">
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-xl font-extrabold tracking-tight text-[#0B0720]">{item.role}</h2>
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-500">
                          {item.location.startsWith("Remote") ? (
                            <Globe className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-hidden />
                          )}
                          {item.location || "Global"}
                        </p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${TYPE_STYLE[item.type] ?? "bg-slate-100 text-slate-700"}`}>
                        {item.type}
                      </span>
                    </div>

                    <div className="mt-auto rounded-2xl bg-gradient-to-br from-violet-50 to-indigo-50/60 p-4 ring-1 ring-violet-100">
                      <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Typical range per year
                      </p>
                      <div className="flex items-end justify-between gap-3">
                        <p className="flex items-baseline gap-2 text-3xl font-extrabold tracking-tight">
                          <span className="bg-gradient-to-r from-violet-700 to-indigo-600 bg-clip-text text-transparent">
                            {formatMoney(item.min, item.currency)}
                          </span>
                          <span className="text-slate-300" aria-hidden>–</span>
                          <span className="text-[#0B0720]">{formatMoney(item.max, item.currency)}</span>
                        </p>
                        <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm ring-1 ring-violet-100 transition-transform duration-300 group-hover:scale-110">
                          <TrendingUp className="h-5 w-5" aria-hidden />
                        </span>
                      </div>

                      <div className="relative mt-4 h-2.5 rounded-full bg-white ring-1 ring-violet-100" aria-hidden>
                        <div
                          className="absolute top-0 h-2.5 rounded-full bg-gradient-to-r from-violet-400 via-violet-600 to-indigo-600 shadow-sm shadow-violet-500/40"
                          style={{ left: `${left}%`, width: `${width}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      to={`/jobs?q=${encodeURIComponent(item.role)}`}
                      className={`group/link mt-5 inline-flex w-fit items-center gap-1.5 rounded text-sm font-bold text-violet-700 transition-colors hover:text-violet-900 ${FOCUS}`}
                    >
                      See open {item.role} jobs
                      <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" aria-hidden />
                    </Link>
                  </article>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mx-auto max-w-md rounded-3xl border border-violet-100 bg-white px-8 py-14 text-center shadow-sm">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <Search className="h-7 w-7" aria-hidden />
            </div>
            <p className="text-lg font-bold text-[#0B0720]">
              No salary data found{search ? <> for “{search}”</> : null}.
            </p>
            <p className="mt-2 text-sm text-slate-500">Try a different title or location, or remove a filter.</p>
            <button
              type="button"
              onClick={clearAll}
              className={`mt-6 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition hover:-translate-y-0.5 ${FOCUS}`}
            >
              Clear filters
            </button>
          </div>
        )}

        <p className="mt-10 text-center text-xs text-slate-500">
          Ranges are estimates and vary by experience, company and location. Use them as a guide, not a guarantee.
        </p>

        <div className="relative mt-16 overflow-hidden rounded-[32px] bg-[#0B0720] px-6 py-14 text-center shadow-[0_40px_100px_-30px_rgba(76,29,149,0.8)] ring-1 ring-white/10 sm:px-12">
          <div aria-hidden className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-violet-600/40 blur-[100px]" />
          <div aria-hidden className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-indigo-500/30 blur-[100px]" />
          <div className="relative mx-auto max-w-xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Ready to put a number on it?</h2>
            <p className="mt-3 text-slate-300">Find roles with salaries shown up front, and learn how to negotiate yours.</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/jobs"
                className={`group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#0B0720] shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 sm:w-auto ${FOCUS}`}
              >
                Browse jobs
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <Link
                to="/resources?q=negotiation"
                className={`inline-flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10 sm:w-auto ${FOCUS}`}
              >
                Negotiation guides
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}