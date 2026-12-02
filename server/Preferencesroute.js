// Example Express route for GET/PUT /api/preferences. Adapt `requireAuth` and `db` to your backend.
// Never trust the browser: whitelist every field, check every value, and cap every length.
import express from "express";

const WORK = ["remote", "hybrid", "onsite"];
const TYPES = ["full-time", "part-time", "contract", "internship"];
const CATS = ["Engineering", "Design", "Data", "Product", "Marketing", "Customer Success", "Sales", "Finance"];
const LEVELS = ["entry", "mid", "senior", "lead"];
const NOTICE = ["now", "2w", "1m", "2m"];
const ALERTS = ["daily", "weekly", "off"];

const list = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, max) : []);
const pick = (v, allowed) => (Array.isArray(v) ? [...new Set(v.filter((x) => allowed.includes(x)))] : []);
const one = (v, allowed, fb = "") => (allowed.includes(v) ? v : fb);
const money = (v) => { const n = String(v ?? "").replace(/\D/g, "").slice(0, 12); return n; };

function clean(body) {
  const p = {
    version: 2,
    titles: list(body.titles, 5),
    locations: list(body.locations, 5),
    workStyles: pick(body.workStyles, WORK),
    openToRelocation: body.openToRelocation === true,
    salaryMin: money(body.salaryMin),
    salaryMax: money(body.salaryMax),
    currency: one(body.currency, ["NGN", "USD"], "NGN"),
    salaryPeriod: one(body.salaryPeriod, ["month", "year"], "month"),
    hideSalary: body.hideSalary === true,
    jobTypes: pick(body.jobTypes, TYPES),
    categories: pick(body.categories, CATS),
    experience: one(body.experience, LEVELS),
    notice: one(body.notice, NOTICE),
    alerts: one(body.alerts, ALERTS, "weekly"),
    discoverable: body.discoverable !== false,
  };
  const errors = [];
  if (!p.titles.length) errors.push("titles");
  if (!p.workStyles.length) errors.push("workStyles");
  if (!p.jobTypes.length) errors.push("jobTypes");
  if (p.salaryMin && p.salaryMax && Number(p.salaryMax) < Number(p.salaryMin)) errors.push("salary");
  return { p, errors };
}

export function preferencesRouter({ requireAuth, db }) {
  const router = express.Router();
  router.use(requireAuth); // must set req.user.id

  router.get("/", async (req, res) => {
    const row = await db.preferences.findByUser(req.user.id);
    if (!row) return res.status(404).json({ error: "No preferences yet" });
    res.json(row);
  });

  router.put("/", express.json({ limit: "10kb" }), async (req, res) => {
    const { p, errors } = clean(req.body ?? {});
    if (errors.length) return res.status(422).json({ error: "Invalid preferences", fields: errors });
    const saved = await db.preferences.upsert(req.user.id, { ...p, updatedAt: new Date().toISOString() });
    res.json(saved);
  });

  return router;
}
// app.use("/api/preferences", preferencesRouter({ requireAuth, db }));