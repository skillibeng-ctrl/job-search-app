import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, Bell, Bookmark, ChevronDown, Globe,
  Menu, Search, X,
} from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "";

/* ============================= config ============================= */

// Matches JobPreferences categories. No more Engineering -> Engineer hack.
const JOB_CATEGORIES = [
  "Engineering",
  "Design",
  "Data",
  "Product",
  "Marketing",
  "Finance",
  "Sales",
  "Customer Success",
];

const POPULAR_SEARCHES = ["Frontend Developer", "Product Designer", "Data Analyst", "Remote"];

// Kept Career Resources here because you DO want it in the nav
const RESOURCE_ITEMS = [
  { name: "Career Advice", to: "/resources" },
  { name: "Resume Match", to: "/match" },
  { name: "Salary Guide", to: "/salaries" },
  { name: "Resume Templates", to: "/resume-templates" },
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

const linkClass = ({ isActive }) =>
  [
    "relative py-1 text-sm font-semibold transition-colors",
    "after:absolute after:left-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-[#6845F5] after:transition-all after:duration-300",
    FOCUS,
    isActive ? "text-[#10152E] after:w-full" : "text-[#4B5068] hover:text-[#10152E] after:w-0 hover:after:w-full",
  ].join(" ");

const mobileLinkClass = ({ isActive }) =>
  `block rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${FOCUS} ${
    isActive ? "bg-[#F1EDFF] text-[#4A2FC4]" : "text-[#171A2E] hover:bg-[#F1EDFF]"
  }`;

const menuItemClass = `flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-[#4B5068] transition hover:bg-[#F1EDFF] hover:text-[#4A2FC4] ${FOCUS}`;
const primaryBtn = `rounded-full bg-[#6845F5] px-5 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:-translate-y-0.5 hover:bg-[#5936E0] ${FOCUS}`;

const CSS = `
@keyframes nb-pop { from { opacity: 0; transform: scale(0.96) translateY(-4px); } to { opacity: 1; transform: none; } }
.nb-pop { animation: nb-pop .2s cubic-bezier(0.16, 1, 0.3, 1); }
@media (prefers-reduced-motion: reduce) { .nb-pop { animation: none; } }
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
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[#10152E]/50 px-4 pt-[15vh] backdrop-blur-sm"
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
          <span className="text-[#777D91]">Popular:</span>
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

  const toggle = (name) => setMenu((m) => (m === name ? null : name));
  const closeAll = useCallback(() => {
    setMenu(null);
    setMobileResources(false);
  }, []);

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
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled || menu === "mobile"
          ? "border-b border-[#E8EAF3] bg-white/80 shadow-[0_8px_24px_-16px_rgba(16,21,46,.25)] backdrop-blur-xl"
          : "border-b border-transparent bg-white/95"
      }`}
      style={FONT}
    >
      <style>{CSS}</style>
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

          <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-8">
            {isEmployer ? (
              EMPLOYER_LINKS.map((l) => (
                <NavLink key={l.name} to={l.to} end={l.end} className={linkClass}>
                  {l.name}
                </NavLink>
              ))
            ) : (
              <>
                {/* Find Jobs + clean category dropdown */}
                <div className="relative flex items-center gap-0.5" data-menu="find">
                  <NavLink to="/jobs" className={linkClass}>
                    Find Jobs
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => toggle("find")}
                    {...triggerProps("find", "Browse jobs by category")}
                    className={`rounded-md p-1 text-[#777D91] hover:text-[#10152E] ${FOCUS}`}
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
                      className="nb-pop absolute left-0 top-full mt-4 w-72 rounded-2xl border border-[#E8EAF3] bg-white p-2 shadow-xl shadow-[#10152E]/10"
                    >
                      <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#9AA0B6]">
                        Browse by category
                      </p>
                      {JOB_CATEGORIES.map((cat) => (
                        <Link
                          key={cat}
                          to={`/jobs?q=${encodeURIComponent(cat)}`}
                          className={menuItemClass}
                        >
                          {cat}
                        </Link>
                      ))}
                      <div className="my-1 h-px bg-[#EEF0F7]" />
                      <Link to="/jobs?remote=true" className={menuItemClass}>
                        <span className="flex items-center gap-2">
                          <Globe className="h-3.5 w-3.5 text-[#9AA0B6]" aria-hidden />
                          Remote only
                        </span>
                      </Link>
                      <Link
                        to="/jobs"
                        className={`mt-1 flex items-center justify-between rounded-xl bg-[#F7F8FC] px-4 py-3 text-sm font-bold text-[#6845F5] transition hover:bg-[#F1EDFF] ${FOCUS}`}
                      >
                        Browse all jobs <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  )}
                </div>

                <NavLink to="/companies" className={linkClass}>
                  Companies
                </NavLink>

                {/* Career Resources dropdown (kept) */}
                <div className="relative" data-menu="resources">
                  <button
                    type="button"
                    onClick={() => toggle("resources")}
                    {...triggerProps("resources")}
                    className={`flex items-center gap-1 rounded-md py-1 text-sm font-semibold transition-colors ${FOCUS} ${
                      menu === "resources" || resourcesActive
                        ? "text-[#10152E]"
                        : "text-[#4B5068] hover:text-[#10152E]"
                    }`}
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
                      className="nb-pop absolute left-0 top-full mt-4 w-56 rounded-xl border border-[#E8EAF3] bg-white p-1.5 shadow-xl shadow-[#10152E]/10"
                    >
                      {RESOURCE_ITEMS.map((item) => (
                        <Link key={item.name} to={item.to} className={menuItemClass}>
                          {item.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <NavLink to="/how-it-works" className={linkClass}>
                  How It Works
                </NavLink>
              </>
            )}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {showSearch && (
              <button
                type="button"
                onClick={() => {
                  closeAll();
                  setSearchOpen(true);
                }}
                aria-label="Search jobs"
                className={`flex h-10 w-10 items-center justify-center rounded-full text-[#4B5068] transition hover:bg-[#F1EDFF] hover:text-[#6845F5] ${FOCUS}`}
              >
                <Search className="h-5 w-5" aria-hidden />
              </button>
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
                      className="nb-pop absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-[#E8EAF3] bg-white shadow-xl shadow-[#10152E]/10"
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
                        <p className="px-4 py-8 text-center text-sm text-[#777D91]">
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
                                  <span className="block font-semibold text-[#171A2E]">
                                    {n.title}
                                  </span>
                                  {n.body && (
                                    <span className="block truncate text-[#4B5068]">{n.body}</span>
                                  )}
                                  {n.time && (
                                    <span className="block text-xs text-[#777D91]">{n.time}</span>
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
                    className={`flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#6845F5] text-xs font-bold text-white ring-2 ring-white transition hover:ring-[#D3C9FF] ${FOCUS}`}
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
                      className="nb-pop absolute right-0 mt-3 w-64 overflow-hidden rounded-2xl border border-[#E8EAF3] bg-white shadow-xl shadow-[#10152E]/10"
                    >
                      <div className="border-b border-[#EEF0F7] bg-[#F7F8FC] px-4 py-3">
                        <p className="truncate text-sm font-bold text-[#171A2E]">{user.name}</p>
                        <p className="truncate text-xs text-[#777D91]">{user.email}</p>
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
                          className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#E5484D] transition hover:bg-[#FDECEC] ${FOCUS}`}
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
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#171A2E] hover:bg-[#F1EDFF] lg:hidden ${FOCUS}`}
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

      {/* Mobile menu */}
      {menu === "mobile" && (
        <div
          id="mobile-menu"
          data-menu="mobile"
          className="nb-pop fixed inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#E8EAF3] bg-white shadow-2xl md:left-auto md:right-4 md:top-[4.5rem] md:max-h-[calc(100dvh-5.5rem)] md:w-96 md:rounded-2xl md:border lg:hidden"
        >
          <nav aria-label="Mobile" className="space-y-1 px-4 py-4">
            {!isEmployer && (
              <button
                type="button"
                onClick={() => {
                  closeAll();
                  setSearchOpen(true);
                }}
                className={`mb-2 flex w-full items-center gap-2 rounded-xl border border-[#E8EAF3] px-3 py-3 text-sm text-[#777D91] ${FOCUS}`}
              >
                <Search className="h-4 w-4 text-[#6845F5]" aria-hidden /> Search jobs
              </button>
            )}
            {isEmployer ? (
              EMPLOYER_LINKS.map((l) => (
                <NavLink key={l.name} to={l.to} end={l.end} className={mobileLinkClass}>
                  {l.name}
                </NavLink>
              ))
            ) : (
              <>
                <NavLink to="/jobs" className={mobileLinkClass}>
                  Find Jobs
                </NavLink>
                <NavLink to="/companies" className={mobileLinkClass}>
                  Companies
                </NavLink>
                <div>
                  <button
                    type="button"
                    onClick={() => setMobileResources((v) => !v)}
                    aria-expanded={mobileResources}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}
                  >
                    Career Resources
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${
                        mobileResources ? "rotate-180" : ""
                      }`}
                      aria-hidden
                    />
                  </button>
                  {mobileResources && (
                    <div className="ml-4 mt-1 space-y-1 border-l-2 border-[#E6DFFF] pl-2">
                      {RESOURCE_ITEMS.map((item) => (
                        <Link
                          key={item.name}
                          to={item.to}
                          className={`block rounded-lg px-3 py-2 text-sm font-medium text-[#4B5068] hover:bg-[#F1EDFF] ${FOCUS}`}
                        >
                          {item.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
                <NavLink to="/how-it-works" className={mobileLinkClass}>
                  How It Works
                </NavLink>
              </>
            )}
          </nav>

          <div className="space-y-1 border-t border-[#EEF0F7] px-4 py-4">
            {!signedIn ? (
              <>
                <Link
                  to="/saved"
                  className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}
                >
                  Saved Jobs{" "}
                  {savedCount > 0 && (
                    <span className="rounded-full bg-[#F1EDFF] px-2 py-0.5 text-xs font-bold text-[#4A2FC4]">
                      {savedCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/employers"
                  className={`block rounded-xl px-3 py-3 text-sm font-semibold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}
                >
                  For Employers
                </Link>
                <div className="grid grid-cols-2 gap-3 pt-3">
                  <Link
                    to="/signin"
                    className={`rounded-full border border-[#E8EAF3] px-4 py-3 text-center text-sm font-bold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}
                  >
                    Sign in
                  </Link>
                  <Link
                    to="/register"
                    className={`rounded-full bg-[#6845F5] px-4 py-3 text-center text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] ${FOCUS}`}
                  >
                    Get Started
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-[#F7F8FC] px-3 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#6845F5] text-sm font-bold text-white">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      getInitials(user)
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-[#171A2E]">
                      {user.name}
                    </span>
                    <span className="block truncate text-xs text-[#777D91]">{user.email}</span>
                  </span>
                </div>
                {isEmployer && (
                  <Link
                    to="/employer/jobs/new"
                    className={`mb-2 block rounded-full bg-[#6845F5] px-4 py-3 text-center text-sm font-bold text-white ${FOCUS}`}
                  >
                    Post a job
                  </Link>
                )}
                {menuItems.map((item) => (
                  <Link
                    key={item.name}
                    to={item.to}
                    className={`flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold text-[#171A2E] hover:bg-[#F1EDFF] ${FOCUS}`}
                  >
                    {item.name}
                    {item.badge > 0 && (
                      <span className="rounded-full bg-[#F1EDFF] px-2 py-0.5 text-xs font-bold text-[#4A2FC4]">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`w-full rounded-xl px-3 py-3 text-left text-sm font-bold text-[#E5484D] hover:bg-[#FDECEC] ${FOCUS}`}
                >
                  Sign out
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <SearchDialog open={searchOpen} onClose={closeSearch} onSubmit={runSearch} />
    </header>
  );
}