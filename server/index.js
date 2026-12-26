import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { createRequire } from "module";
import OpenAI from "openai";
import { db } from "./db.js";
import { preferencesRouter } from "./Preferencesroute.js";
import applicationsRouter from "./applications.js";
import templatesRouter from "./templates.js";

const require = createRequire(import.meta.url);
const pdf = require("pdf-parse");

const app = express();
const PORT = process.env.PORT || 4000;
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

try {
  const { c } = db.prepare("SELECT COUNT(*) AS c FROM jobs").get();
  if (c === 0) {
    console.log("DB is empty — seeding Greenhouse jobs...");
    const { execSync } = await import("node:child_process");
    execSync("node seed.js", { stdio: "inherit", cwd: new URL(".", import.meta.url).pathname });
  }
} catch (e) {
  console.warn("Auto-seed skipped:", e.message);
}

/* ---------- helpers ---------- */

const now = () => new Date().toISOString();
const int = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};
const like = (s) => `%${String(s).replace(/[\\%_]/g, "\\$&")}%`;

// When you add real auth, replace this.
const mockAuth = (req, res, next) => {
  const hdr = req.headers["x-user-id"];
  req.user = { id: hdr ? String(hdr) : "test-user-123" };
  next();
};

/* ---------- core middleware (MUST come first) ---------- */

app.use(helmet());
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174", "https://job-flow-rho-nine.vercel.app,"],
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

app.post("/api/employers/jobs", (req, res) => {
  const {
    title, company_name, location, remote, job_type,
    experience_level, salary_min, salary_max, salary_currency,
    description, requirements, apply_url,
  } = req.body || {};

  if (!title?.trim() || !company_name?.trim()) {
    return res.status(400).json({ message: "Title and company name are required." });
  }
  if (!apply_url?.trim()) {
    return res.status(400).json({ message: "Application URL is required." });
  }

  try {
    // 1. find or create company (no ON CONFLICT needed)
    let company = db.prepare("SELECT id FROM companies WHERE name = ?").get(company_name.trim());
    if (!company) {
      const info = db.prepare(
        "INSERT INTO companies (name, verified, verified_at) VALUES (?, 0, NULL)"
      ).run(company_name.trim());
      company = { id: info.lastInsertRowid };
    }

    // 2. insert job — city_id is nullable, so pass NULL
    const info = db.prepare(`
      INSERT INTO jobs (
        company_id, city_id, title, description, location, remote, job_type,
        experience_level, salary_disclosed, salary_min, salary_max, salary_currency,
        status, posted_at, expires_at, apply_url, requirements, skills,
        responsibilities, benefits, experience_min, experience_max
      )
      VALUES (
        ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, '[]', '', '', NULL, NULL
      )
    `).run(
      company.id,
      title.trim(),
      description || "",
      location?.trim() || (remote ? "Remote" : ""),
      remote ? 1 : 0,
      job_type || "Full-time",
      experience_level || "Mid",
      salary_min || salary_max ? 1 : 0,
      salary_min ? Number(salary_min) : null,
      salary_max ? Number(salary_max) : null,
      salary_currency || "USD",
      now(),
      new Date(Date.now() + 60 * 864e5).toISOString(),
      apply_url.trim(),
      requirements || ""
    );

    return res.status(201).json({
      jobId: info.lastInsertRowid,
      status: "pending",
      message: "Submitted for review.",
    });
  } catch (err) {
    console.error("PostJob error:", err.message);
    return res.status(500).json({ message: `Could not save job: ${err.message}` });
  }
});

/* ---------- visible job filter + response mappers ---------- */

const VISIBLE = `c.verified = 1 AND j.status = 'published' AND (j.expires_at IS NULL OR j.expires_at > ?)`;

const parseSkills = (s) => {
  if (!s) return [];
  if (Array.isArray(s)) return s;
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return String(s).split(",").map((x) => x.trim()).filter(Boolean);
  }
};

const toApi = (r, withDetail = false) => {
  const base = {
    id: String(r.id),
    title: r.title,
    company_name: r.company_name,
    company_verified: !!r.company_verified,
    location: r.location,
    city_name: r.city_name ?? null,
    city_country: r.city_country ?? null,
    remote: !!r.remote,
    job_type: r.job_type,
    experience_level: r.experience_level,
    experience_min: r.experience_min ?? null,
    experience_max: r.experience_max ?? null,
    posted_at: r.posted_at,
    expires_at: r.expires_at,
    salary_disclosed: !!r.salary_disclosed,
    salary_min: r.salary_min,
    salary_max: r.salary_max,
    salary_currency: r.salary_currency,
    apply_url: r.apply_url || null,
  };

  if (withDetail) {
    return {
      ...base,
      description: r.description || "",
      requirements: r.requirements || "",
      responsibilities: r.responsibilities || "",
      benefits: r.benefits || "",
      skills: parseSkills(r.skills),
    };
  }
  return base;
};

/* ---------- mounted routers (after body parser) ---------- */

app.use("/api/applications", applicationsRouter);
app.use("/api/preferences", preferencesRouter({ requireAuth: mockAuth, db }));
app.use(templatesRouter);

/* ---------- health ---------- */

app.get("/api/health", (_req, res) => res.json({ ok: true }));

/* ---------- jobs list ---------- */

app.get("/api/jobs", (req, res) => {
  const { q, loc, remote, seniority, postedWithin, minSalary, sort } = req.query;
  const where = [VISIBLE];
  const params = [now()];

  if (q) {
    where.push(`(j.title LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')`);
    params.push(like(q), like(q));
  }
  if (loc) {
    where.push(`j.location LIKE ? ESCAPE '\\'`);
    params.push(like(loc));
  }
  if (remote === "true") where.push("j.remote = 1");
  if (remote === "false") where.push("j.remote = 0");
  if (seniority) {
    where.push("j.experience_level = ?");
    params.push(String(seniority));
  }
  if (postedWithin) {
    where.push("j.posted_at >= ?");
    params.push(new Date(Date.now() - int(postedWithin, 30) * 864e5).toISOString());
  }
  if (minSalary) {
    where.push("COALESCE(j.salary_max, 0) >= ?");
    params.push(int(minSalary, 0));
  }

  const pageSize = Math.min(50, Math.max(1, int(req.query.pageSize, 10)));
  const page = Math.max(1, int(req.query.page, 1));
  const order =
    sort === "salary"
      ? "COALESCE(j.salary_max, 0) DESC, j.posted_at DESC"
      : "j.posted_at DESC";

  const from = `
    FROM jobs j
    JOIN companies c ON c.id = j.company_id
    LEFT JOIN cities ci ON ci.id = j.city_id
    WHERE ${where.join(" AND ")}
  `;

  const total = db.prepare(`SELECT COUNT(*) AS n ${from}`).get(...params).n;
  const rows = db
    .prepare(
      `SELECT j.*, c.name AS company_name, c.verified AS company_verified,
              ci.name AS city_name, ci.country AS city_country
       ${from}
       ORDER BY ${order}
       LIMIT ? OFFSET ?`
    )
    .all(...params, pageSize, (page - 1) * pageSize);

  res.json({ jobs: rows.map((r) => toApi(r)), total });
});

/* ---------- job locations ---------- */

app.get("/api/jobs/locations", (_req, res) => {
  const t = now();
  const locations = db
    .prepare(
      `SELECT ci.name AS city, ci.lat, ci.lng, COUNT(*) AS count
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       JOIN cities ci ON ci.id = j.city_id
       WHERE ${VISIBLE}
       GROUP BY ci.id
       ORDER BY count DESC`
    )
    .all(t);
  const remoteCount = db
    .prepare(
      `SELECT COUNT(*) AS n
       FROM jobs j JOIN companies c ON c.id = j.company_id
       WHERE ${VISIBLE} AND j.remote = 1`
    )
    .get(t).n;
  res.set("Cache-Control", "public, max-age=300");
  res.json({ locations, remoteCount });
});

/* ---------- stats ---------- */

app.get("/api/stats", (_req, res) => {
  const t = now();
  const openRoles = db
    .prepare(`SELECT COUNT(*) AS n FROM jobs j JOIN companies c ON c.id = j.company_id WHERE ${VISIBLE}`)
    .get(t).n;
  const verifiedCompanies = db
    .prepare("SELECT COUNT(*) AS n FROM companies WHERE verified = 1")
    .get().n;
  res.set("Cache-Control", "public, max-age=300");
  res.json({ openRoles, verifiedCompanies });
});

/* ---------- single job (detail) ---------- */

app.get("/api/jobs/:id", (req, res) => {
  const row = db
    .prepare(
      `SELECT j.*, c.name AS company_name, c.verified AS company_verified,
              ci.name AS city_name, ci.country AS city_country
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       LEFT JOIN cities ci ON ci.id = j.city_id
       WHERE j.id = ? AND ${VISIBLE}`
    )
    .get(int(req.params.id, -1), now());

  if (!row) return res.status(404).json({ message: "Job not found." });
  res.json({ job: toApi(row, true) });
});

/* ---------- companies ---------- */

app.get("/api/companies", (_req, res) => {
  try {
    const companies = db
      .prepare(
        `SELECT c.id, c.name, c.website, COUNT(j.id) AS openPositions
         FROM companies c
         LEFT JOIN jobs j ON c.id = j.company_id
           AND j.status = 'published'
           AND (j.expires_at IS NULL OR j.expires_at > ?)
         GROUP BY c.id
         HAVING openPositions > 0
         ORDER BY openPositions DESC`
      )
      .all(now());

    res.json({ companies });
  } catch (err) {
    console.error("Companies fetch error:", err);
    res.status(500).json({ error: "Failed to fetch companies" });
  }
});

/* ---------- salaries ---------- */

app.get("/api/salaries", (_req, res) => {
  try {
    const salaries = db
      .prepare(
        `SELECT
           title AS role,
           CASE
             WHEN location LIKE '%Remote%' THEN 'Global Remote'
             WHEN location LIKE '%,%' THEN TRIM(SUBSTR(location, INSTR(location, ',') + 1))
             ELSE location
           END AS country,
           salary_currency AS currency,
           MIN(salary_min) AS min,
           MAX(salary_max) AS max,
           AVG(salary_min) AS avg_min,
           AVG(salary_max) AS avg_max,
           COUNT(*) AS job_count
         FROM jobs
         WHERE status = 'published'
           AND salary_disclosed = 1
           AND salary_min IS NOT NULL
           AND salary_max IS NOT NULL
         GROUP BY title, country, salary_currency
         HAVING job_count > 0
         ORDER BY job_count DESC
         LIMIT 100`
      )
      .all();

    const formatted = salaries.map((s) => ({
      ...s,
      type: s.country === "Global Remote" ? "Remote" : "On-site",
    }));

    res.json({ salaries: formatted });
  } catch (err) {
    console.error("Salary fetch error:", err);
    res.status(500).json({ error: "Failed to fetch salaries" });
  }
});

/* ---------- resume builder ---------- */

db.exec(`
  CREATE TABLE IF NOT EXISTS resumes (
    user_id TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

app.get("/api/resume-builder", (req, res) => {
  const userId = String(req.query.userId || "test-user");
  const row = db.prepare("SELECT data FROM resumes WHERE user_id = ?").get(userId);
  if (!row) return res.json({ resume: null });
  try {
    res.json({ resume: JSON.parse(row.data) });
  } catch {
    res.json({ resume: null });
  }
});

app.post("/api/resume-builder", (req, res) => {
  const userId = String(req.body?.userId || "test-user");
  const resumeData = req.body?.resume;
  if (!resumeData || typeof resumeData !== "object") {
    return res.status(400).json({ message: "Missing resume data." });
  }
  db.prepare(
    `INSERT INTO resumes (user_id, data) VALUES (?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP`
  ).run(userId, JSON.stringify(resumeData));
  res.json({ success: true });
});

/* ---------- AI Resume Match ---------- */

app.get("/api/resume", (_req, res) => {
  res.json({ resume: null });
});

app.get("/api/me/jobs", (_req, res) => {
  try {
    const jobs = db
      .prepare(
        `SELECT j.id, j.title, c.name AS company
         FROM jobs j JOIN companies c ON c.id = j.company_id
         WHERE ${VISIBLE}
         ORDER BY j.posted_at DESC
         LIMIT 3`
      )
      .all(now());
    res.json({
      jobs: jobs.map((j) => ({
        id: String(j.id),
        title: j.title,
        company: j.company,
        status: "saved",
      })),
    });
  } catch {
    res.json({ jobs: [] });
  }
});

app.post("/api/resume", upload.single("file"), async (req, res) => {
  try {
    let resumeText = "";
    if (req.file) {
      if (req.file.mimetype === "application/pdf") {
        const data = await pdf(req.file.buffer);
        resumeText = data.text;
      } else {
        resumeText = req.file.buffer.toString("utf-8");
      }
    } else if (req.body.text) {
      resumeText = req.body.text;
    } else {
      return res.status(400).json({ message: "No file or text provided." });
    }

    const resumeId = "res_" + Date.now();
    db.prepare(
      "CREATE TABLE IF NOT EXISTS saved_resumes (id TEXT PRIMARY KEY, text TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP)"
    ).run();
    db.prepare("INSERT INTO saved_resumes (id, text) VALUES (?, ?)").run(
      resumeId,
      resumeText
    );

    res.json({
      resume: {
        id: resumeId,
        filename: req.file ? req.file.originalname : "Pasted Resume",
        uploadedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: "Failed to read the resume." });
  }
});

app.post("/api/match", async (req, res) => {
  const { resumeId, jobIds } = req.body;
  if (!resumeId || !Array.isArray(jobIds) || !jobIds.length) {
    return res.status(400).json({ message: "resumeId and jobIds are required." });
  }

  const row = db.prepare("SELECT text FROM saved_resumes WHERE id = ?").get(resumeId);
  const resumeText = row?.text;
  if (!resumeText) {
    return res.status(400).json({ message: "Resume not found. Please upload again." });
  }

  try {
    const results = await Promise.all(
      jobIds.map(async (id) => {
        const job = db
          .prepare(
            `SELECT j.*, c.name AS company_name
             FROM jobs j JOIN companies c ON c.id = j.company_id
             WHERE j.id = ?`
          )
          .get(int(id, -1));
        if (!job) throw new Error(`Job ${id} not found`);

        const prompt = `
You are an expert tech recruiter. Compare the following resume to the job description.

RESUME: ${resumeText.substring(0, 3000)}

JOB TITLE: ${job.title}
JOB DESCRIPTION: ${job.description || "No description provided."}

Return valid JSON with EXACTLY this structure:
{
  "score": (number 0-100),
  "matched": [{"skill": "Skill Name", "evidence": "Quote from resume"}],
  "missing": [{"skill": "Skill Name", "importance": "required" or "preferred"}],
  "experience": {"required": (number), "found": (number), "ok": (boolean)},
  "suggestions": ["Tip to improve resume for this role"]
}`;

        const response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [{ role: "user", content: prompt }],
        });

        return {
          jobId: id,
          ...JSON.parse(response.choices[0].message.content),
        };
      })
    );

    res.json({ results });
  } catch (err) {
    console.error("AI MATCH ERROR:", err);
    res.status(500).json({ message: "AI analysis failed.", error: String(err.message || err) });
  }
});

/* ---------- 404 + error handlers ---------- */

app.use("/api", (_req, res) => res.status(404).json({ message: "Not found." }));
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "Something went wrong." });
});

app.listen(PORT, () => console.log(`JobFlow API running at http://localhost:${PORT}`));