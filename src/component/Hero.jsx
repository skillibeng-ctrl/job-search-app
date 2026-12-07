import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight, BadgeCheck, Globe, MapPin, Search, ShieldCheck, TrendingUp, Zap,
} from "lucide-react";
import { SAMPLE_LOCATIONS } from "../data/Simplelocations";

const JobMap = lazy(() => import("./JobMap"));

const HIGHLIGHTS = [
  { icon: BadgeCheck, text: "Verified and trusted companies only", tone: "bg-emerald-100 text-emerald-600" },
  { icon: Zap, text: "Direct applications, no middlemen", tone: "bg-violet-100 text-violet-600" },
  { icon: ShieldCheck, text: "Transparent salaries and real benefits", tone: "bg-orange-100 text-orange-600" },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

const CHIP = `inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800 ${FOCUS}`;

function HeroSearch({ onSearch }) {
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch({ role: q.trim(), location: loc.trim() });
      }}
      className="mt-8 flex flex-col gap-2 rounded-2xl border border-violet-100 bg-white p-2 shadow-[0_20px_50px_-12px_rgba(91,33,182,0.25)] transition-all duration-300 focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-500/10 sm:flex-row sm:items-center sm:gap-1"
    >
      <label htmlFor="hero-q" className="sr-only">Job title, skill or company</label>
      <div className="flex flex-1 items-center gap-3 rounded-xl px-3">
        <Search className="h-4 w-4 shrink-0 text-violet-600" aria-hidden />
        <input
          id="hero-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Job title, skill or company"
          autoComplete="off"
          className="w-full bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>

      <div className="hidden h-8 w-px bg-violet-100 sm:block" aria-hidden />

      <label htmlFor="hero-loc" className="sr-only">City or remote</label>
      <div className="flex flex-1 items-center gap-3 rounded-xl px-3">
        <MapPin className="h-4 w-4 shrink-0 text-violet-600" aria-hidden />
        <input
          id="hero-loc"
          value={loc}
          onChange={(e) => setLoc(e.target.value)}
          placeholder='City or "Remote"'
          autoComplete="off"
          className="w-full bg-transparent py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>

      <button
        type="submit"
        className={`group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-violet-500/50 sm:w-auto ${FOCUS}`}
      >
        Search Jobs
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
      </button>
    </form>
  );
}

function MapSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading map"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-50 to-indigo-100 text-sm font-medium text-violet-700 motion-safe:animate-pulse"
    >
      Loading map…
    </div>
  );
}

function MapEmpty({ browseHref }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-violet-50 to-indigo-100 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-md shadow-violet-200/50">
        <Globe className="h-7 w-7" aria-hidden />
      </div>
      <p className="text-sm text-slate-600">Roles will appear on the map as employers post them.</p>
      <Link to={browseHref} className={`rounded-lg text-sm font-semibold text-violet-700 hover:underline ${FOCUS}`}>
        Browse all jobs
      </Link>
    </div>
  );
}

export default function Hero({
  locations = SAMPLE_LOCATIONS,
  remoteCount = null,
  weeklyGrowth = null, // e.g. 14 → shows "↑ 14%"
  loading = false,
  activeRoles = "2,500+",
  browseHref = "/jobs",
  onSearch,
  tileUrl,
  attribution,
}) {
  const navigate = useNavigate();
  const usingSample = locations === SAMPLE_LOCATIONS;
  const total = locations.reduce((sum, l) => sum + l.count, 0);
  const topCities = [...locations].sort((a, b) => b.count - a.count).slice(0, 3);

  const goSearch =
    onSearch ??
    (({ role, location }) => {
      const params = new URLSearchParams();
      if (role) params.set("q", role);
      if (location) params.set("loc", location);
      navigate(`${browseHref}${params.toString() ? `?${params}` : ""}`);
    });

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-b from-white via-[#F7F5FF] to-white pb-20 pt-12 lg:pb-28 lg:pt-16">
      {/* background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-56 -top-56 h-[760px] w-[760px] rounded-full bg-gradient-to-br from-violet-600/40 via-indigo-500/25 to-transparent blur-3xl" />
        <div className="absolute -left-40 top-72 h-[420px] w-[420px] rounded-full bg-violet-200/50 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(#7c3aed22_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-[1fr_1fr]">
          {/* LEFT */}
          <div className="flex max-w-2xl flex-col justify-center">
            {activeRoles && (
              <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur">
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                {activeRoles} active jobs right now
              </div>
            )}

            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.045em] text-[#0B0720] sm:text-5xl lg:text-[4.1rem]">
              Skip the noise.
              <br />
              Find the role
              <br />
              <span className="relative inline-block bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
                that actually fits.
                <svg aria-hidden viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full">
                  <path d="M2 8 C 60 2, 160 2, 298 7" fill="none" stroke="#6d28d9" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Discover verified, curated roles that match your skills, salary expectations and
              lifestyle. In your city or anywhere in the world.
            </p>

            <HeroSearch onSearch={goSearch} />

            <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
              Or
              <Link to={browseHref} className={`inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-violet-900 ${FOCUS}`}>
                browse all open roles <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
              <span className="mx-1 text-slate-300" aria-hidden>·</span>
              Hiring?
              <Link to="/register?role=employer" className={`font-semibold text-violet-700 hover:text-violet-900 ${FOCUS}`}>
                Post a job
              </Link>
            </p>

            <ul className="mt-8 space-y-3.5">
              {HIGHLIGHTS.map(({ icon: Icon, text, tone }) => (
                <li key={text} className="group flex items-center gap-3 text-sm font-medium text-slate-700">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 ${tone}`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* RIGHT: map card */}
          <section aria-labelledby="map-title" className="relative">
            <div aria-hidden className="absolute inset-6 rounded-full bg-violet-500/25 blur-[90px]" />

            <div className="relative overflow-hidden rounded-[30px] border border-white bg-white/85 shadow-[0_40px_100px_-20px_rgba(76,29,149,0.35)] ring-1 ring-violet-100 backdrop-blur-xl">
              <div className="px-6 pt-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 id="map-title" className="flex items-center gap-2 text-sm font-bold text-[#0B0720]">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                      <Globe className="h-4 w-4" aria-hidden />
                    </span>
                    Where the jobs are
                  </h2>
                  <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 motion-safe:animate-pulse" aria-hidden />
                    Live job locations
                  </span>
                </div>

                <div className="mt-5 flex items-end gap-3">
                  <p className="text-4xl font-extrabold tracking-tight text-[#0B0720]">{total.toLocaleString()}</p>
                  {weeklyGrowth != null && (
                    <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-600">
                      <TrendingUp className="h-3 w-3" aria-hidden /> {weeklyGrowth}%
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500">
                  open roles across {locations.length} {locations.length === 1 ? "city" : "cities"}
                </p>
              </div>

              <div className="m-4 mt-5 h-[340px] overflow-hidden rounded-2xl ring-1 ring-violet-100 sm:h-[380px]">
                {loading ? (
                  <MapSkeleton />
                ) : locations.length === 0 ? (
                  <MapEmpty browseHref={browseHref} />
                ) : (
                  <Suspense fallback={<MapSkeleton />}>
                    <JobMap locations={locations} tileUrl={tileUrl} attribution={attribution} />
                  </Suspense>
                )}
              </div>

              <ul className="flex flex-wrap gap-2 px-6 pb-6">
                {topCities.map((c) => (
                  <li key={c.city}>
                    <Link to={`/jobs?loc=${encodeURIComponent(c.city)}`} className={CHIP}>
                      <MapPin className="h-3.5 w-3.5 text-violet-600" aria-hidden />
                      {c.city}
                      <span className="text-slate-400">· {c.count.toLocaleString()}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link to="/jobs?loc=Remote" className={CHIP}>
                    <Globe className="h-3.5 w-3.5 text-violet-600" aria-hidden />
                    Remote
                    {remoteCount != null && <span className="text-slate-400">· {remoteCount.toLocaleString()}</span>}
                  </Link>
                </li>
              </ul>

              {usingSample && (
                <p role="note" className="border-t border-amber-200 bg-amber-50 px-6 py-2.5 text-xs text-amber-800">
                  Sample data. Pass real locations before launch.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}