import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import AOS from "aos";
import "aos/dist/aos.css";
import {
  ArrowRight, Banknote, BarChart3, Bell, BookOpen, Bookmark, Briefcase, Building2, ChevronDown,
  ChevronRight, Code2, FileText, Globe, Headphones, LayoutTemplate, Megaphone, Menu, Package,
  Palette, Search, TrendingUp, Users, X,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "";

/* ============================= config ============================= */

// Matches JobPreferences categories.
const JOB_CATEGORIES = [
  { name: "Engineering", icon: Code2 },
  { name: "Design", icon: Palette },
  { name: "Data", icon: BarChart3 },
  { name: "Product", icon: Package },
  { name: "Marketing", icon: Megaphone },
  { name: "Finance", icon: Banknote },
  { name: "Sales", icon: TrendingUp },
  { name: "Customer Success", icon: Headphones },
];

const POPULAR_SEARCHES = ["Frontend Developer", "Product Designer", "Data Analyst", "Remote"];

const RESOURCE_ITEMS = [
  { name: "Career Advice", to: "/resources", icon: BookOpen, desc: "Guides for every stage" },
  { name: "Resume Match", to: "/match", icon: FileText, desc: "Check your fit for a role" },
  { name: "Salary Guide", to: "/salaries", icon: Banknote, desc: "Know your market rate" },
  { name: "Resume Templates", to: "/resume-templates", icon: LayoutTemplate, desc: "Clean, ready-to-use layouts" },
];

const EMPLOYER_LINKS = [
  { name: "Dashboard", to: "/employer", end: true },
  { name: "My Jobs", to: "/employer/jobs" },
  { name: "Candidates", to: "/employer/candidates" },
];

const EMPLOYER_MENU = [
  { name: "Company profile", to: "/employer/profile" },
  { name: "Billing", to: "/employer/billing" },
  { name: "Settings", to: "/settings", divider: true },
  { name: "Help", to: "/help" },
];

const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };

const pillClass = (active) =>
  `rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${FOCUS} ${
    active ? "bg-[#F1EDFF] text-[#4A2FC4]" : "text-[#4B5068] hover:bg-[#F7F8FC] hover:text-[#10152E]"
  }`;

const linkClass = ({ isActive }) => pillClass(isActive);

const menuItemClass = `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#4B5068] transition hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`;
const catItemClass = `flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-semibold text-[#171A2E] transition hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`;
const iconTile = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1EDFF] text-[#6845F5]";
const primaryBtn = `rounded-full bg-gradient-to-b from-[#7A5BFF] to-[#6845F5] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.8),inset_0_1px_0_rgba(255,255,255,.25)] transition motion-safe:hover:-translate-y-0.5 hover:brightness-110 ${FOCUS}`;

const CSS = `
@keyframes nb-pop { from { opacity: 0; transform: scale(0.96) translateY(-4px); } to { opacity: 1; transform: none; } }
@keyframes nb-fade { from { opacity: 0; } to { opacity: 1; } }
.nb-pop { animation: nb-pop .2s cubic-bezier(0.16, 1, 0.3, 1); }
.nb-fade { animation: nb-fade .25s ease-out; }
/* AOS defaults slide 100px; keep the mobile menu motion short and crisp */
#mobile-menu [data-aos="fade-up"] { transform: translate3d(0, 14px, 0); }
#mobile-menu [data-aos="fade-up"].aos-animate { transform: translate3d(0, 0, 0); }
@media (prefers-reduced-motion: reduce) { .nb-pop, .nb-fade { animation: none; } }
`;

/* ============================= helpers ============================= */

function readCount(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(v) ? v.length : 0;
  } catch {
    return 0;
  }
}

function getInitials(user) {
  if (user?.initials) return user.initials;
  const src = user?.name || user?.email || "";
  return (
    src
      .split(/[\s@.]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join("") || "?"
  );
}

function onMenuKeyDown(e) {
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
  const items = [...e.currentTarget.querySelectorAll("a[href], button:not([disabled])")];
  if (!items.length) return;
  e.preventDefault();
  const i = items.indexOf(document.activeElement);
  const next =
    e.key === "Home"
      ? 0
      : e.key === "End"
      ? items.length - 1
      : e.key === "ArrowDown"
      ? (i + 1) % items.length
      : (i - 1 + items.length) % items.length;
  items[next].focus();
}

/* A mobile menu row: optional icon tile, label, optional badge, chevron */
function MobileRow({ to, end, icon: Icon, label, badge = 0, aos }) {
  return (
    <NavLink
      to={to}
      end={end}
      {...aos}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${FOCUS} ${
          isActive ? "bg-[#F1EDFF]" : "hover:bg-[#F7F8FC]"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {Icon && (
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isActive ? "bg-[#6845F5] text-white" : "bg-[#F1EDFF] text-[#6845F5]"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
            </span>
          )}
          <span className="flex-1 text-[15px] font-semibold text-[#171A2E]">{label}</span>
          {badge > 0 && (
            <span className="rounded-full bg-[#F1EDFF] px-2 py-0.5 text-[11px] font-bold text-[#4A2FC4]">
              {badge}
            </span>
          )}
          <ChevronRight className="h-4 w-4 text-[#9AA0B6]" aria-hidden />
        </>
      )}
    </NavLink>
  );
}

/* ============================= search dialog ============================= */

function SearchDialog({ open, onClose, onSubmit }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);
  const returnRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    returnRef.current = document.activeElement;
    setQ("");
    inputRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      returnRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  const submit = (term) => {
    const v = (term ?? q).trim();
    if (v) onSubmit(v);
  };

  return (
    <div
      className="nb-fade fixed inset-0 z-[60] flex items-start justify-center bg-[#10152E]/50 px-4 pt-[15vh] backdrop-blur-sm"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search jobs"
        onMouseDown={(e) => e.stopPropagation()}
        className="nb-pop w-full max-w-xl rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/5"
        style={FONT}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="flex items-center gap-3 rounded-xl border border-[#E8EAF3] px-3 transition-all focus-within:border-[#6845F5] focus-within:ring-4 focus-within:ring-[#6845F5]/10"
        >
          <Search className="h-5 w-5 shrink-0 text-[#6845F5]" aria-hidden />
          <label htmlFor="nav-search" className="sr-only">
            Job title, skill or company
          </label>
          <input
            id="nav-search"
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Job title, skill or company"
            autoComplete="off"
            className="h-12 w-full bg-transparent text-sm text-[#171A2E] outline-none placeholder:text-[#777D91]"
          />
          <button
            type="submit"
            className={`rounded-lg bg-[#6845F5] px-4 py-2 text-sm font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}
          >
            Search
          </button>
        </form>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-[#5E6478]">Popular:</span>
          {POPULAR_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => submit(term)}
              className={`rounded-full border border-[#E8EAF3] px-3 py-1 font-medium text-[#4B5068] transition hover:border-[#D3C9FF] hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`}
            >
              {term}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================= main ============================= */

export default function NavBar({
  user = null,
  unread = 0,
  onLogout,
  notifications = [],
  onMarkAllRead,
}) {
  const [menu, setMenu] = useState(null);
  const [mobileResources, setMobileResources] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [appliedCount, setAppliedCount] = useState(0);

  const { pathname } = useLocation();
  const navigate = useNavigate();

  const role = user?.role ?? "guest";
  const isEmployer = role === "employer";
  const signedIn = role !== "guest";
  const showSearch = !isEmployer && (pathname !== "/" || pastHero);
  const unreadCount = unread || notifications.filter((n) => !n.read).length;
  const isMac = useMemo(
    () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || ""),
    []
  );

  const toggle = (name) => setMenu((m) => (m === name ? null : name));
  const closeAll = useCallback(() => {
    setMenu(null);
    setMobileResources(false);
  }, []);

  /* AOS: init once, respect reduced motion */
  useEffect(() => {
    AOS.init({
      duration: 450,
      easing: "ease-out-cubic",
      once: true,
      offset: 0,
      disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, []);

  /* The menu mounts on open, so tell AOS to pick up the new elements */
  useEffect(() => {
    if (menu !== "mobile") return;
    const id = requestAnimationFrame(() => AOS.refreshHard());
    return () => cancelAnimationFrame(id);
  }, [menu]);

  // Saved jobs live in localStorage; applications come from the backend
  useEffect(() => {
    let alive = true;
    const update = () => {
      setSavedCount(readCount("savedJobs"));
      if (!signedIn || isEmployer) {
        setAppliedCount(0);
        return;
      }
      fetch(`${API_BASE}/api/applications`, { credentials: "include" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (alive && d) setAppliedCount((d.applications || []).length);
        })
        .catch(() => {});
    };
    update();
    window.addEventListener("jobsUpdated", update);
    window.addEventListener("storage", update);
    return () => {
      alive = false;
      window.removeEventListener("jobsUpdated", update);
      window.removeEventListener("storage", update);
    };
  }, [signedIn, isEmployer]);

  useEffect(() => {
    closeAll();
  }, [pathname, closeAll]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      setPastHero(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      const trigger = document.querySelector(`[data-menu-trigger="${menu}"]`);
      closeAll();
      trigger?.focus();
    };
    const onDown = (e) => {
      if (!e.target.closest(`[data-menu="${menu}"]`)) closeAll();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [menu, closeAll]);

  useEffect(() => {
    if (menu !== "mobile" && !searchOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menu, searchOpen]);

  useEffect(() => {
    if (!showSearch) return;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        closeAll();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showSearch, closeAll]);

  const openFromKey = (name) => (e) => {
    if (e.key !== "ArrowDown") return;
    e.preventDefault();
    setMenu(name);
    requestAnimationFrame(() =>
      document
        .querySelector(`[data-panel="${name}"] a, [data-panel="${name}"] button`)
        ?.focus()
    );
  };

  const runSearch = (value) => {
    setSearchOpen(false);
    navigate(`/jobs?q=${encodeURIComponent(value)}`);
  };
  const handleLogout = () => {
    closeAll();
    onLogout?.();
  };
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openSearch = () => {
    closeAll();
    setSearchOpen(true);
  };

  const seekerMenu = [
    { name: "My Applications", to: "/applications", badge: appliedCount },
    { name: "Saved Jobs", to: "/saved", badge: savedCount },
    { name: "Resume Match", to: "/match" },
    { name: "Profile", to: "/profile", divider: true },
    { name: "Settings", to: "/settings" },
    { name: "Help", to: "/help" },
  ];
  const menuItems = isEmployer ? EMPLOYER_MENU : seekerMenu;

  const resourcesActive = ["/resources", "/salaries", "/resume-templates", "/match"].some(
    (p) => pathname.startsWith(p)
  );

  const triggerProps = (name, label) => ({
    "data-menu-trigger": name,
    "aria-expanded": menu === name,
    "aria-haspopup": "true",
    ...(label ? { "aria-label": label } : {}),
    onKeyDown: openFromKey(name),
  });

  /* staggered AOS props for the mobile menu */
  let step = 0;
  const aos = () => ({ "data-aos": "fade-up", "data-aos-delay": Math.min(step++ * 40, 320) });

  const savedLink = (
    <NavLink
      to="/saved"
      aria-label={savedCount ? `Saved jobs, ${savedCount}` : "Saved jobs"}
      className={`relative flex h-10 w-10 items-center justify-center rounded-full text-[#4B5068] transition hover:bg-[#F1EDFF] hover:text-[#6845F5] ${FOCUS}`}
    >
      <Bookmark className="h-5 w-5" aria-hidden />
      {savedCount > 0 && (
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6845F5] px-1 text-[10px] font-bold text-white ring-2 ring-white"
        >
          {savedCount > 9 ? "9+" : savedCount}
        </span>
      )}
    </NavLink>
  );

  return (
    <>
      <style>{CSS}</style>

      <header
        className={`sticky top-0 z-50 transition-all duration-300 after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-gradient-to-r after:from-transparent after:via-[#6845F5]/35 after:to-transparent after:transition-opacity ${
          scrolled || menu === "mobile"
            ? "bg-white/80 shadow-[0_10px_30px_-18px_rgba(16,21,46,.35)] backdrop-blur-xl after:opacity-100"
            : "bg-white/95 after:opacity-0"
        }`}
        style={FONT}
      >
        <a
          href="#main"
          className="sr-only rounded-lg bg-[#6845F5] px-4 py-2 text-sm font-bold text-white shadow-lg focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[70]"
        >
          Skip to content
        </a>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link to="/" className={`group flex shrink-0 items-center gap-2.5 rounded-lg ${FOCUS}`}>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6845F5] to-[#8F72FF] text-base font-extrabold text-white shadow-[0_6px_14px_-6px_rgba(104,69,245,.8)] transition-transform group-hover:scale-105">
                J
              </span>
              <span className="text-xl font-extrabold tracking-tight text-[#10152E]">JobFlow</span>
            </Link>

            <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
              {isEmployer ? (
                EMPLOYER_LINKS.map((l) => (
                  <NavLink key={l.name} to={l.to} end={l.end} className={linkClass}>
                    {l.name}
                  </NavLink>
                ))
              ) : (
                <>
                  {/* Find Jobs + category dropdown */}
                  <div className="relative flex items-center" data-menu="find">
                    <NavLink
                      to="/jobs"
                      className={({ isActive }) => `${pillClass(isActive || menu === "find")} !pr-1.5`}
                    >
                      Find Jobs
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => toggle("find")}
                      {...triggerProps("find", "Browse jobs by category")}
                      className={`-ml-1 rounded-full p-1.5 text-[#777D91] hover:text-[#10152E] ${FOCUS}`}
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          menu === "find" ? "rotate-180 text-[#6845F5]" : ""
                        }`}
                        aria-hidden
                      />
                    </button>

                    {menu === "find" && (
                      <div
                        data-panel="find"
                        onKeyDown={onMenuKeyDown}
                        className="nb-pop absolute left-0 top-full mt-3 w-[26rem] rounded-2xl border border-[#E8EAF3] bg-white p-3 shadow-2xl shadow-[#10152E]/10"
                      >
                        <p className="px-2.5 pb-2 pt-1 text-sm font-bold text-[#5E6478]">Browse by category</p>
                        <div className="grid grid-cols-2 gap-1">
                          {JOB_CATEGORIES.map(({ name, icon: Icon }) => (
                            <Link key={name} to={`/jobs?q=${encodeURIComponent(name)}`} className={catItemClass}>
                              <span className={iconTile}>
                                <Icon className="h-4 w-4" aria-hidden />
                              </span>
                              {name}
                            </Link>
                          ))}
                        </div>
                        <div className="my-2 h-px bg-[#EEF0F7]" />
                        <Link to="/jobs?remote=true" className={catItemClass}>
                          <span className={iconTile}>
                            <Globe className="h-4 w-4" aria-hidden />
                          </span>
                          Remote only
                        </Link>
                        <Link
                          to="/jobs"
                          className={`mt-2 flex items-center justify-between rounded-xl bg-[#F7F8FC] px-4 py-3 text-sm font-bold text-[#6845F5] transition hover:bg-[#F1EDFF] ${FOCUS}`}
                        >
                          Browse all jobs <ArrowRight className="h-4 w-4" aria-hidden />
                        </Link>
                      </div>
                    )}
                  </div>

                  <NavLink to="/companies" className={linkClass}>
                    Companies
                  </NavLink>

                  {/* Career Resources dropdown */}
                  <div className="relative" data-menu="resources">
                    <button
                      type="button"
                      onClick={() => toggle("resources")}
                      {...triggerProps("resources")}
                      className={`flex items-center gap-1 ${pillClass(menu === "resources" || resourcesActive)}`}
                    >
                      Career Resources
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          menu === "resources" ? "rotate-180 text-[#6845F5]" : ""
                        }`}
                        aria-hidden
                      />
                    </button>
                    {menu === "resources" && (
                      <div
                        data-panel="resources"
                        onKeyDown={onMenuKeyDown}
                        className="nb-pop absolute left-0 top-full mt-3 w-72 rounded-2xl border border-[#E8EAF3] bg-white p-2 shadow-2xl shadow-[#10152E]/10"
                      >
                        {RESOURCE_ITEMS.map(({ name, to, icon: Icon, desc }) => (
                          <Link key={name} to={to} className={catItemClass}>
                            <span className={iconTile}>
                              <Icon className="h-4 w-4" aria-hidden />
                            </span>
                            <span className="min-w-0">
                              <span className="block leading-tight">{name}</span>
                              <span className="block text-xs font-medium text-[#5E6478]">{desc}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2">
              {showSearch && (
                <>
                  <button
                    type="button"
                    onClick={openSearch}
                    className={`hidden items-center gap-2 rounded-full border border-[#E8EAF3] bg-[#F7F8FC] py-2 pl-3.5 pr-2 text-sm text-[#5E6478] transition hover:border-[#D3C9FF] hover:bg-white xl:flex ${FOCUS}`}
                  >
                    <Search className="h-4 w-4 text-[#6845F5]" aria-hidden />
                    Search jobs
                    <kbd className="ml-3 rounded-md border border-[#E8EAF3] bg-white px-1.5 py-0.5 text-[11px] font-semibold text-[#5E6478]">
                      {isMac ? "⌘K" : "Ctrl K"}
                    </kbd>
                  </button>
                  <button
                    type="button"
                    onClick={openSearch}
                    aria-label="Search jobs"
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-[#4B5068] transition hover:bg-[#F1EDFF] hover:text-[#6845F5] xl:hidden ${FOCUS}`}
                  >
                    <Search className="h-5 w-5" aria-hidden />
                  </button>
                </>
              )}

              {!isEmployer && <div className="hidden lg:block">{savedLink}</div>}

              {!signedIn && (
                <div className="hidden items-center gap-3 lg:flex xl:gap-4">
                  <Link
                    to="/employers"
                    className={`text-sm font-semibold text-[#4B5068] hover:text-[#10152E] ${FOCUS}`}
                  >
                    For Employers
                  </Link>
                  <Link
                    to="/signin"
                    className={`text-sm font-semibold text-[#171A2E] hover:text-[#6845F5] ${FOCUS}`}
                  >
                    Sign in
                  </Link>
                  <Link to="/register" className={primaryBtn}>
                    Get Started
                  </Link>
                </div>
              )}

              {signedIn && (
                <div className="hidden items-center gap-2 lg:flex">
                  {isEmployer && (
                    <Link to="/employer/jobs/new" className={`mr-1 ${primaryBtn}`}>
                      Post a job
                    </Link>
                  )}

                  <div className="relative" data-menu="notifications">
                    <button
                      type="button"
                      onClick={() => toggle("notifications")}
                      {...triggerProps(
                        "notifications",
                        unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"
                      )}
                      className={`relative flex h-10 w-10 items-center justify-center rounded-full text-[#4B5068] transition hover:bg-[#F1EDFF] ${FOCUS}`}
                    >
                      <Bell className="h-5 w-5" aria-hidden />
                      {unreadCount > 0 && (
                        <span
                          aria-hidden
                          className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5484D] px-1 text-[10px] font-bold text-white ring-2 ring-white"
                        >
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </button>
                    {menu === "notifications" && (
                      <div
                        data-panel="notifications"
                        onKeyDown={onMenuKeyDown}
                        className="nb-pop absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-[#E8EAF3] bg-white shadow-2xl shadow-[#10152E]/10"
                      >
                        <div className="flex items-center justify-between border-b border-[#EEF0F7] px-4 py-3">
                          <p className="text-sm font-bold text-[#171A2E]">Notifications</p>
                          {onMarkAllRead && unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={onMarkAllRead}
                              className={`rounded text-xs font-semibold text-[#6845F5] hover:underline ${FOCUS}`}
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        {notifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-sm text-[#5E6478]">
                            You’re all caught up.
                          </p>
                        ) : (
                          <ul className="max-h-80 overflow-y-auto py-1">
                            {notifications.map((n) => (
                              <li key={n.id}>
                                <Link
                                  to={n.to || "#"}
                                  className={`flex gap-3 px-4 py-3 text-sm hover:bg-[#F1EDFF] ${FOCUS}`}
                                >
                                  <span
                                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                      n.read ? "bg-transparent" : "bg-[#6845F5]"
                                    }`}
                                    aria-hidden
                                  />
                                  <span className="min-w-0">
                                    <span className="block font-semibold text-[#171A2E]">{n.title}</span>
                                    {n.body && (
                                      <span className="block truncate text-[#4B5068]">{n.body}</span>
                                    )}
                                    {n.time && (
                                      <span className="block text-xs text-[#5E6478]">{n.time}</span>
                                    )}
                                  </span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="relative" data-menu="account">
                    <button
                      type="button"
                      onClick={() => toggle("account")}
                      {...triggerProps("account", "Account menu")}
                      className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6845F5] to-[#8F72FF] text-xs font-bold text-white ring-2 ring-white transition hover:ring-[#D3C9FF] ${FOCUS}`}
                    >
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        getInitials(user)
                      )}
                    </button>
                    {menu === "account" && (
                      <div
                        data-panel="account"
                        onKeyDown={onMenuKeyDown}
                        className="nb-pop absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl border border-[#E8EAF3] bg-white shadow-2xl shadow-[#10152E]/10"
                      >
                        <div className="border-b border-[#EEF0F7] bg-[#F7F8FC] px-4 py-3">
                          <p className="truncate text-sm font-bold text-[#171A2E]">{user.name}</p>
                          <p className="truncate text-xs text-[#5E6478]">{user.email}</p>
                        </div>
                        <div className="p-1.5">
                          {menuItems.map((item) => (
                            <div key={item.name}>
                              {item.divider && <div className="my-1 h-px bg-[#EEF0F7]" />}
                              <Link to={item.to} className={menuItemClass}>
                                {item.name}
                                {item.badge > 0 && (
                                  <span className="rounded-full bg-[#F1EDFF] px-2 py-0.5 text-[11px] font-bold text-[#4A2FC4]">
                                    {item.badge}
                                  </span>
                                )}
                              </Link>
                            </div>
                          ))}
                          <div className="my-1 h-px bg-[#EEF0F7]" />
                          <button
                            type="button"
                            onClick={handleLogout}
                            className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#C8363B] transition hover:bg-[#FDECEC] ${FOCUS}`}
                          >
                            Sign out
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                data-menu="mobile"
                data-menu-trigger="mobile"
                onClick={() => toggle("mobile")}
                aria-expanded={menu === "mobile"}
                aria-controls="mobile-menu"
                aria-label={menu === "mobile" ? "Close menu" : "Open menu"}
                className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#171A2E] transition hover:bg-[#F1EDFF] lg:hidden ${
                  menu === "mobile" ? "bg-[#F1EDFF]" : ""
                } ${FOCUS}`}
              >
                {menu === "mobile" ? (
                  <X className="h-5 w-5" aria-hidden />
                ) : (
                  <Menu className="h-5 w-5" aria-hidden />
                )}
                {signedIn && unreadCount > 0 && menu !== "mobile" && (
                  <span
                    className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#E5484D] ring-2 ring-white"
                    aria-hidden
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ================= Mobile menu =================
          Rendered outside <header>: the header's backdrop-blur would otherwise
          trap these fixed elements inside the header box. */}
      {menu === "mobile" && (
        <>
          <div
            aria-hidden
            className="nb-fade fixed inset-0 top-16 z-40 bg-[#10152E]/40 backdrop-blur-sm lg:hidden"
          />
          <div
            id="mobile-menu"
            data-menu="mobile"
            style={FONT}
            className="nb-pop fixed inset-x-0 top-16 z-[45] flex max-h-[calc(100dvh-4rem)] flex-col overflow-hidden rounded-b-3xl bg-white shadow-2xl shadow-[#10152E]/20 md:left-auto md:right-4 md:top-[4.5rem] md:max-h-[calc(100dvh-5.5rem)] md:w-96 md:rounded-3xl md:border md:border-[#E8EAF3] lg:hidden"
          >
            {/* AOS listens to window scroll, so forward the panel's scroll to it */}
            <div
              className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-4"
              onScroll={() => window.dispatchEvent(new Event("scroll"))}
            >
              {!isEmployer && (
                <button
                  type="button"
                  {...aos()}
                  onClick={openSearch}
                  className={`mb-4 flex w-full items-center gap-3 rounded-2xl border border-[#E8EAF3] bg-[#F7F8FC] px-4 py-3.5 text-left text-sm text-[#5E6478] ${FOCUS}`}
                >
                  <Search className="h-4 w-4 text-[#6845F5]" aria-hidden /> Search jobs, skills, companies
                </button>
              )}

              <nav aria-label="Mobile" className="space-y-1">
                {isEmployer ? (
                  EMPLOYER_LINKS.map((l) => (
                    <MobileRow key={l.name} to={l.to} end={l.end} label={l.name} aos={aos()} />
                  ))
                ) : (
                  <>
                    <MobileRow to="/jobs" icon={Briefcase} label="Find Jobs" aos={aos()} />
                    <MobileRow to="/companies" icon={Building2} label="Companies" aos={aos()} />

                    <div {...aos()}>
                      <button
                        type="button"
                        onClick={() => setMobileResources((v) => !v)}
                        aria-expanded={mobileResources}
                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[#F7F8FC] ${FOCUS}`}
                      >
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            resourcesActive ? "bg-[#6845F5] text-white" : "bg-[#F1EDFF] text-[#6845F5]"
                          }`}
                        >
                          <BookOpen className="h-5 w-5" aria-hidden />
                        </span>
                        <span className="flex-1 text-left text-[15px] font-semibold text-[#171A2E]">
                          Career Resources
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-[#9AA0B6] transition-transform ${
                            mobileResources ? "rotate-180" : ""
                          }`}
                          aria-hidden
                        />
                      </button>
                      {mobileResources && (
                        <div className="nb-pop ml-8 mt-1 space-y-0.5 border-l-2 border-[#E6DFFF] pl-3">
                          {RESOURCE_ITEMS.map(({ name, to, icon: Icon }) => (
                            <Link
                              key={name}
                              to={to}
                              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#4B5068] hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`}
                            >
                              <Icon className="h-4 w-4 text-[#6845F5]" aria-hidden /> {name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>

                    <MobileRow to="/saved" icon={Bookmark} label="Saved Jobs" badge={savedCount} aos={aos()} />
                    {!signedIn && <MobileRow to="/employers" icon={Users} label="For Employers" aos={aos()} />}
                  </>
                )}
              </nav>

              {!isEmployer && (
                <div {...aos()} className="mt-5">
                  <p className="mb-2.5 px-1 text-sm font-bold text-[#5E6478]">Browse by category</p>
                  <div className="flex flex-wrap gap-2">
                    {JOB_CATEGORIES.map(({ name, icon: Icon }) => (
                      <Link
                        key={name}
                        to={`/jobs?q=${encodeURIComponent(name)}`}
                        className={`inline-flex items-center gap-1.5 rounded-full border border-[#E8EAF3] bg-white px-3.5 py-2 text-sm font-semibold text-[#171A2E] transition hover:border-[#D3C9FF] hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`}
                      >
                        <Icon className="h-4 w-4 text-[#6845F5]" aria-hidden /> {name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {signedIn && (
                <div className="mt-5 border-t border-[#EEF0F7] pt-4">
                  <div {...aos()} className="mb-2 flex items-center gap-3 rounded-2xl bg-[#F7F8FC] px-3 py-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#6845F5] to-[#8F72FF] text-sm font-bold text-white">
                      {user.avatarUrl ? (
                        <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        getInitials(user)
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-[#171A2E]">{user.name}</span>
                      <span className="block truncate text-xs text-[#5E6478]">{user.email}</span>
                    </span>
                  </div>

                  {isEmployer && (
                    <Link
                      to="/employer/jobs/new"
                      {...aos()}
                      className={`mb-2 block rounded-full bg-gradient-to-b from-[#7A5BFF] to-[#6845F5] px-4 py-3 text-center text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.8)] ${FOCUS}`}
                    >
                      Post a job
                    </Link>
                  )}

                  {menuItems.map((item) => (
                    <MobileRow
                      key={item.name}
                      to={item.to}
                      label={item.name}
                      badge={item.badge}
                      aos={aos()}
                    />
                  ))}

                  <button
                    type="button"
                    {...aos()}
                    onClick={handleLogout}
                    className={`mt-1 w-full rounded-2xl px-3 py-3 text-left text-[15px] font-bold text-[#C8363B] hover:bg-[#FDECEC] ${FOCUS}`}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>

            {!signedIn && (
              <div
                {...aos()}
                className="grid grid-cols-2 gap-3 border-t border-[#EEF0F7] bg-white p-4"
              >
                <Link
                  to="/signin"
                  className={`rounded-full border border-[#E8EAF3] px-4 py-3 text-center text-sm font-bold text-[#171A2E] transition hover:bg-[#F1EDFF] ${FOCUS}`}
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className={`rounded-full bg-gradient-to-b from-[#7A5BFF] to-[#6845F5] px-4 py-3 text-center text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.8),inset_0_1px_0_rgba(255,255,255,.25)] ${FOCUS}`}
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </>
      )}

      <SearchDialog open={searchOpen} onClose={closeSearch} onSubmit={runSearch} />
    </>
  );
}