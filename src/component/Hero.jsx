
import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Globe,
  MapPin,
  Search,
  ShieldCheck,
  Target,
  Zap,
  TrendingUp,
  BriefcaseBusiness,
} from "lucide-react";
import { SAMPLE_LOCATIONS } from "../data/Simplelocations";

const JobMap = lazy(() => import("./JobMap"));

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    text: "Hand-screened, verified companies only",
    tone: "bg-violet-100 text-violet-700",
  },
  {
    icon: Zap,
    text: "Direct application links. No middlemen.",
    tone: "bg-purple-100 text-purple-700",
  },
  {
    icon: Target,
    text: "Transparent salaries and real benefits",
    tone: "bg-fuchsia-100 text-fuchsia-700",
  },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

const CHIP = `inline-flex items-center gap-1.5 rounded-full border border-violet-100 bg-white/80 px-3 py-1.5 text-sm text-slate-700 transition-all duration-200 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800 hover:-translate-y-0.5 ${FOCUS}`;

/* ============================= SEARCH ============================= */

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
      className="mt-7 flex flex-col gap-2 rounded-2xl border border-violet-100 bg-white/90 p-2 shadow-[0_12px_40px_rgba(109,40,217,0.09)] backdrop-blur-xl transition-all duration-300 focus-within:border-violet-300 focus-within:ring-4 focus-within:ring-violet-500/10 sm:flex-row sm:items-center sm:gap-1"
    >
      <label htmlFor="hero-q" className="sr-only">
        Job title, skill or company
      </label>

      <div className="flex flex-1 items-center gap-3 rounded-xl bg-violet-50/60 px-3 transition-colors focus-within:bg-violet-50 sm:bg-transparent">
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

      <div className="hidden h-9 w-px bg-violet-100 sm:block" aria-hidden />

      <label htmlFor="hero-loc" className="sr-only">
        City or remote
      </label>

      <div className="flex flex-1 items-center gap-3 rounded-xl bg-violet-50/60 px-3 transition-colors focus-within:bg-violet-50 sm:bg-transparent">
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
        className={`group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-700 to-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 transition-all duration-300 hover:-translate-y-0.5 hover:from-violet-800 hover:to-purple-700 hover:shadow-violet-500/40 sm:w-auto ${FOCUS}`}
      >
        Search Jobs
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </button>
    </form>
  );
}

/* ============================= MAP STATES ============================= */

function MapSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading map"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-50 to-purple-100 text-sm font-medium text-violet-700 motion-safe:animate-pulse"
    >
      Loading map…
    </div>
  );
}

function MapEmpty({ browseHref }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-violet-50 to-purple-100 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-violet-700 shadow-md shadow-violet-200/50">
        <Globe className="h-7 w-7" aria-hidden />
      </div>

      <p className="text-sm text-slate-600">
        Roles will appear on the map as employers post them.
      </p>

      <Link
        to={browseHref}
        className={`rounded-lg text-sm font-semibold text-violet-700 hover:text-violet-900 hover:underline ${FOCUS}`}
      >
        Browse all jobs
      </Link>
    </div>
  );
}

/* ============================= MAIN HERO ============================= */

export default function Hero({
  locations = SAMPLE_LOCATIONS,
  remoteCount = null,
  loading = false,
  activeRoles = "2,500+",
  browseHref = "/jobs",
  onSearch,
  tileUrl,
  attribution,
}) {
  const navigate = useNavigate();

  const usingSample = locations === SAMPLE_LOCATIONS;

  const topCities = [...locations]
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const goSearch =
    onSearch ??
    (({ role, location }) => {
      const params = new URLSearchParams();

      if (role) params.set("q", role);
      if (location) params.set("loc", location);

      navigate(`${browseHref}${params.toString() ? `?${params}` : ""}`);
    });

  return (
    <section className="relative isolate overflow-hidden bg-[#FAF9FF] pb-16 pt-10 sm:pt-14 lg:pb-24 lg:pt-16">

      {/* BACKGROUND DECORATION */}
      <div className="pointer-events-none absolute -right-40 -top-48 -z-10 h-[550px] w-[550px] rounded-full bg-violet-200/40 blur-[110px]" />

      <div className="pointer-events-none absolute -left-40 top-64 -z-10 h-[400px] w-[400px] rounded-full bg-purple-100/60 blur-[100px]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">

          {/* ================= LEFT CONTENT ================= */}

          <div className="flex max-w-2xl flex-col justify-center">

            {/* ACTIVE ROLES BADGE */}

            {activeRoles && (
              <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-violet-800 shadow-sm shadow-violet-100">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>

                {activeRoles} active jobs right now
              </div>
            )}

            {/* MAIN HEADING */}

            <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] text-[#11112B] sm:text-5xl lg:text-[4.15rem]">
              Skip the noise.
              <br />

              Find the role
              <br />

              <span className="relative inline-block bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
                that actually fits.
              </span>
            </h1>

            {/* DESCRIPTION */}

            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
              Discover verified, curated roles that match your skills, salary
              expectations and lifestyle, in your city or anywhere in the world.
            </p>

            {/* SEARCH */}

            <HeroSearch onSearch={goSearch} />

            {/* QUICK LINKS */}

            <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
              Or

              <Link
                to={browseHref}
                className={`inline-flex items-center gap-1 font-semibold text-violet-700 transition-colors hover:text-violet-900 ${FOCUS}`}
              >
                browse all open roles
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <span className="mx-1 text-slate-300" aria-hidden>
                ·
              </span>

              Hiring?

              <Link
                to="/register?role=employer"
                className={`font-semibold text-violet-700 transition-colors hover:text-violet-900 ${FOCUS}`}
              >
                Post a job
              </Link>
            </p>

            {/* TRUST HIGHLIGHTS */}

            <ul className="mt-8 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, text, tone }) => (
                <li
                  key={text}
                  className="group flex items-center gap-3 text-sm font-medium text-slate-700"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${tone}`}
                  >
                    <Icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>

                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* ================= RIGHT MAP CARD ================= */}

          <section
            aria-labelledby="map-title"
            className="relative flex min-h-[380px] lg:min-h-[510px]"
          >

            {/* GLOW BEHIND MAP */}

            <div className="absolute inset-8 rounded-full bg-violet-300/30 blur-[80px]" />

            <div className="relative flex w-full flex-col overflow-hidden rounded-[28px] border border-white/80 bg-white/90 shadow-[0_25px_80px_rgba(76,29,149,0.13)] backdrop-blur-xl">

              {/* MAP HEADER */}

              <div className="flex items-center justify-between gap-3 border-b border-violet-100/70 px-5 py-4 sm:px-6">

                <h2
                  id="map-title"
                  className="flex items-center gap-2 text-sm font-bold text-[#11112B]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                    <Globe className="h-4 w-4" aria-hidden />
                  </span>

                  Where the jobs are
                </h2>

                <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 sm:text-xs">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Live job locations
                </span>
              </div>

              {/* MAP CONTENT - EXISTING COMPONENT PRESERVED */}

              <div className="relative min-h-[320px] flex-1 bg-gradient-to-br from-violet-50/60 to-purple-50/40 sm:min-h-[390px]">
                <div className="absolute inset-0">
                  {loading ? (
                    <MapSkeleton />
                  ) : locations.length === 0 ? (
                    <MapEmpty browseHref={browseHref} />
                  ) : (
                    <Suspense fallback={<MapSkeleton />}>
                      <JobMap
                        locations={locations}
                        tileUrl={tileUrl}
                        attribution={attribution}
                      />
                    </Suspense>
                  )}
                </div>
              </div>

              {/* CITY CHIPS */}

              <div className="border-t border-violet-100/70 px-5 py-4 sm:px-6">

                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    Explore popular locations
                  </span>

                  <TrendingUp className="h-4 w-4 text-violet-600" />
                </div>

                <ul className="flex flex-wrap gap-2">
                  {topCities.map((c) => (
                    <li key={c.city}>
                      <Link
                        to={`/jobs?loc=${encodeURIComponent(c.city)}`}
                        className={CHIP}
                      >
                        <MapPin className="h-3.5 w-3.5 text-violet-600" />

                        {c.city}

                        <span className="text-slate-400">
                          · {c.count.toLocaleString()}
                        </span>
                      </Link>
                    </li>
                  ))}

                  <li>
                    <Link to="/jobs?loc=Remote" className={CHIP}>
                      <Globe className="h-3.5 w-3.5 text-violet-600" />

                      Remote

                      {remoteCount != null && (
                        <span className="text-slate-400">
                          · {remoteCount.toLocaleString()}
                        </span>
                      )}
                    </Link>
                  </li>
                </ul>
              </div>

              {/* SAMPLE DATA NOTICE */}

              {usingSample && (
                <p
                  role="note"
                  className="border-t border-amber-200 bg-amber-50 px-5 py-2.5 text-xs text-amber-800"
                >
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
