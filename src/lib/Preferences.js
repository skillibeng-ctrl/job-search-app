// Everything about job preferences that is not UI: options, defaults, validation, storage.

export const STORAGE_KEY = "jobflow_preferences";
export const API_URL = "/api/preferences";
export const MAX_TITLES = 5;
export const MAX_LOCATIONS = 5;

export const WORK_STYLES = [
  { id: "remote", label: "Remote" },
  { id: "hybrid", label: "Hybrid" },
  { id: "onsite", label: "On-site" },
];
export const EMPLOYMENT_TYPES = [
  { id: "full-time", label: "Full-time" },
  { id: "part-time", label: "Part-time" },
  { id: "contract", label: "Contract" },
  { id: "internship", label: "Internship" },
];
export const JOB_CATEGORIES = [
  "Engineering", "Design", "Data", "Product",
  "Marketing", "Customer Success", "Sales", "Finance",
];
export const EXPERIENCE = [
  { id: "entry", label: "Entry", hint: "0 to 2 years" },
  { id: "mid", label: "Mid", hint: "2 to 5 years" },
  { id: "senior", label: "Senior", hint: "5+ years" },
  { id: "lead", label: "Lead", hint: "Manager or lead" },
];
export const NOTICE = [
  { id: "now", label: "Immediately" },
  { id: "2w", label: "2 weeks" },
  { id: "1m", label: "1 month" },
  { id: "2m", label: "2+ months" },
];
export const ALERTS = [
  { id: "daily", label: "Daily" },
  { id: "weekly", label: "Weekly" },
  { id: "off", label: "Off" },
];
export const CURRENCIES = [
  { id: "NGN", symbol: "₦" },
  { id: "USD", symbol: "$" },
];
export const LOCATION_SUGGESTIONS = [
  "Lagos", "Abuja", "Port Harcourt", "Ibadan", "Kano", "Enugu", "Benin City", "Remote (Nigeria)", "Remote (Worldwide)",
];
export const TITLE_SUGGESTIONS = [
  "Frontend Developer", "Backend Developer", "Full-stack Developer", "Product Manager", "UI/UX Designer",
  "Data Analyst", "Customer Success Manager", "Sales Executive", "Digital Marketer", "Accountant",
];

export const DEFAULTS = {
  version: 2,
  titles: [],
  locations: [],
  workStyles: ["remote"],
  openToRelocation: false,
  salaryMin: "",
  salaryMax: "",
  currency: "NGN",
  salaryPeriod: "month",
  hideSalary: false,
  jobTypes: ["full-time"],
  categories: [],
  experience: "",
  notice: "",
  alerts: "weekly",
  discoverable: true,
  updatedAt: null,
};

const ids = (list) => list.map((x) => x.id);
const strArr = (v, max) =>
  (Array.isArray(v) ? v : [])
    .filter((x) => typeof x === "string")
    .map((x) => x.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, max);
const only = (v, allowed) => (Array.isArray(v) ? v.filter((x) => allowed.includes(x)) : []);
const oneOf = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);
const digits = (v) => String(v ?? "").replace(/\D/g, "").slice(0, 12);

/** Turns anything we might find in storage or from the server into a clean preferences object.
 *  Also upgrades the first version of this form (roles, location, workStyle, expectedSalary). */
export function migrate(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const split = (s) => (typeof s === "string" ? s.split(",") : []);
  return {
    version: 2,
    titles: strArr(r.titles ?? split(r.roles), MAX_TITLES),
    locations: strArr(r.locations ?? (typeof r.location === "string" && r.location.trim() ? [r.location] : []), MAX_LOCATIONS), // v1 stored one place, e.g. "Lagos, Nigeria"
    workStyles: only(r.workStyles ?? (r.workStyle ? [r.workStyle] : DEFAULTS.workStyles), ids(WORK_STYLES)),
    openToRelocation: !!r.openToRelocation,
    salaryMin: digits(r.salaryMin ?? r.expectedSalary),
    salaryMax: digits(r.salaryMax),
    currency: oneOf(r.currency, ids(CURRENCIES), "NGN"),
    salaryPeriod: oneOf(r.salaryPeriod, ["month", "year"], "month"),
    hideSalary: !!r.hideSalary,
    jobTypes: only(r.jobTypes ?? DEFAULTS.jobTypes, ids(EMPLOYMENT_TYPES)),
    categories: only(r.categories, JOB_CATEGORIES),
    experience: oneOf(r.experience, ids(EXPERIENCE), ""),
    notice: oneOf(r.notice, ids(NOTICE), ""),
    alerts: oneOf(r.alerts, ids(ALERTS), "weekly"),
    discoverable: r.discoverable === undefined ? true : !!r.discoverable,
    updatedAt: typeof r.updatedAt === "string" ? r.updatedAt : null,
  };
}

export function validate(p) {
  const e = {};
  if (p.titles.length === 0) e.titles = "Add at least one job title so we can match you.";
  if (p.workStyles.length === 0) e.workStyles = "Pick at least one work arrangement.";
  const needsPlace = p.workStyles.some((w) => w !== "remote");
  if (needsPlace && p.locations.length === 0) e.locations = "Add a location for hybrid or on-site roles.";
  if (p.jobTypes.length === 0) e.jobTypes = "Pick at least one employment type.";
  if (p.salaryMin && p.salaryMax && Number(p.salaryMax) < Number(p.salaryMin))
    e.salary = "Maximum salary cannot be lower than the minimum.";
  return e;
}

/** 0 to 100, shown as the progress bar. */
export function completeness(p) {
  let score = 0;
  if (p.titles.length) score += 25;
  if (p.locations.length || p.workStyles.includes("remote")) score += 10;
  if (p.categories.length) score += 15;
  if (p.experience) score += 15;
  if (p.salaryMin) score += 15;
  if (p.notice) score += 10;
  if (p.jobTypes.length) score += 10;
  return score;
}

export const sameContent = (a, b) =>
  JSON.stringify({ ...a, updatedAt: null }) === JSON.stringify({ ...b, updatedAt: null });

export const formatDigits = (v) => (v ? Number(v).toLocaleString("en-NG") : "");

/** One plain sentence describing what the person is looking for. */
export function summarize(p) {
  if (!p.titles.length) return "";
  const symbol = CURRENCIES.find((c) => c.id === p.currency)?.symbol ?? "";
  const where = [
    ...p.locations,
    ...(p.workStyles.includes("remote") && !p.locations.some((l) => /remote/i.test(l)) ? ["remote"] : []),
  ];
  let s = p.titles.slice(0, 2).join(" or ") + (p.titles.length > 2 ? ` and ${p.titles.length - 2} more` : "");
  if (where.length) s += ` in ${where.slice(0, 3).join(", ")}`;
  if (p.salaryMin) s += `, from ${symbol}${formatDigits(p.salaryMin)} per ${p.salaryPeriod}`;
  return s;
}

// ---------- storage: server first, this device as a safety net ----------

const hasLS = () => typeof localStorage !== "undefined";
export function readLocal() {
  if (!hasLS()) return null;
  try {
    const s = localStorage.getItem(STORAGE_KEY);
    return s ? migrate(JSON.parse(s)) : null;
  } catch {
    return null;
  }
}
function writeLocal(p) {
  if (!hasLS()) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* storage full or blocked */ }
}

/** Uses the newer of the server copy and the device copy. Falls back to the device if the server is unreachable. */
export async function loadPreferences(signal) {
  const local = readLocal();
  try {
    const res = await fetch(API_URL, { credentials: "include", signal });
    if (!res.ok) throw new Error(String(res.status));
    const server = migrate(await res.json());
    const newer = local && local.updatedAt && (!server.updatedAt || local.updatedAt > server.updatedAt) ? local : server;
    return { prefs: newer, source: "server" };
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    return { prefs: local ?? migrate({}), source: "device" };
  }
}

/** Always keeps a copy on the device, then tries to sync. `synced` says whether the server got it. */
export async function savePreferences(prefs) {
  const toSave = { ...prefs, updatedAt: new Date().toISOString() };
  writeLocal(toSave);
  try {
    const res = await fetch(API_URL, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toSave),
    });
    if (!res.ok) throw new Error(String(res.status));
    return { prefs: toSave, synced: true };
  } catch {
    return { prefs: toSave, synced: false };
  }
}

export function timeAgo(iso) {
  if (!iso) return "";
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}