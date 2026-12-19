// Universal Ingestion Script (fully fixed & safe)
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { db } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));

/* ============================= 1. ENSURE SCHEMA COLUMNS ============================= */

const columnMigrations = [
  "ALTER TABLE jobs ADD COLUMN external_id TEXT",
  "ALTER TABLE jobs ADD COLUMN requirements TEXT",
  "ALTER TABLE jobs ADD COLUMN skills TEXT",
  "ALTER TABLE jobs ADD COLUMN responsibilities TEXT",
  "ALTER TABLE jobs ADD COLUMN benefits TEXT",
  "ALTER TABLE jobs ADD COLUMN experience_min INTEGER",
  "ALTER TABLE jobs ADD COLUMN experience_max INTEGER",
  "ALTER TABLE jobs ADD COLUMN apply_url TEXT",
];

for (const sql of columnMigrations) {
  try {
    db.exec(sql);
  } catch {
    /* column already exists */
  }
}

try {
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_external_id ON jobs(external_id)");
} catch {
  /* index already exists */
}

/* ============================= 2. GLOBAL CITIES ============================= */

const CITIES = {
  "New York": ["USA", 40.7128, -74.006],
  "San Francisco": ["USA", 37.7749, -122.4194],
  "London": ["UK", 51.5072, -0.1276],
  Berlin: ["Germany", 52.52, 13.405],
  Paris: ["France", 48.8566, 2.3522],
  Amsterdam: ["Netherlands", 52.3676, 4.9041],
  Toronto: ["Canada", 43.6532, -79.3832],
  Singapore: ["Singapore", 1.3521, 103.8198],
  Sydney: ["Australia", -33.8688, 151.2093],
  Tokyo: ["Japan", 35.6762, 139.6503],
  Dublin: ["Ireland", 53.3498, -6.2603],
  Bangalore: ["India", 12.9716, 77.5946],
  Remote: ["Global", 0, 0],
};

const insertCity = db.prepare(
  "INSERT OR IGNORE INTO cities (name, country, lat, lng) VALUES (?, ?, ?, ?)"
);
for (const [name, [country, lat, lng]] of Object.entries(CITIES)) {
  insertCity.run(name, country, lat, lng);
}

const cityId = (location = "") => {
  const hit = Object.keys(CITIES).find((c) =>
    location.toLowerCase().includes(c.toLowerCase())
  );
  return hit
    ? db.prepare("SELECT id FROM cities WHERE name = ?").get(hit).id
    : null;
};

const nowIso = new Date().toISOString();
const inDays = (d) => new Date(Date.now() + d * 864e5).toISOString();

/* ============================= 3. PREPARED STATEMENTS ============================= */

const upsertCompany = db.prepare(`
  INSERT INTO companies (name, verified, verified_at)
  VALUES (?, 1, ?)
  ON CONFLICT(name) DO UPDATE SET name = excluded.name
  RETURNING id
`);

const insertJob = db.prepare(`
  INSERT INTO jobs (
    company_id, city_id, title, description, location, remote, job_type,
    experience_level, salary_disclosed, salary_min, salary_max, salary_currency,
    status, posted_at, expires_at, external_id,
    requirements, skills, responsibilities, benefits, experience_min, experience_max, apply_url
  )
  VALUES (
    @company_id, @city_id, @title, @description, @location, @remote, @job_type,
    @experience_level, @salary_disclosed, @salary_min, @salary_max, @salary_currency,
    'published', @posted_at, @expires_at, @external_id,
    @requirements, @skills, @responsibilities, @benefits, @experience_min, @experience_max, @apply_url
  )
  ON CONFLICT(external_id) DO UPDATE SET
    title = excluded.title,
    description = excluded.description,
    location = excluded.location,
    remote = excluded.remote,
    job_type = excluded.job_type,
    requirements = excluded.requirements,
    skills = excluded.skills,
    responsibilities = excluded.responsibilities,
    benefits = excluded.benefits,
    experience_min = excluded.experience_min,
    experience_max = excluded.experience_max,
    apply_url = excluded.apply_url,
    expires_at = excluded.expires_at
`);

/* ============================= 4. HTML PARSER ============================= */

function parseGreenhouseSections(html = "") {
  const text = String(html)
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
    .replace(/<h[1-4][^>]*>(.*?)<\/h[1-4]>/gi, "\n\n## $1\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "\n- $1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]*>?/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const sections = {};
  let current = "description";
  sections[current] = [];

  for (const line of text.split("\n")) {
    if (line.startsWith("## ")) {
      current = line.slice(3).trim().toLowerCase();
      sections[current] = sections[current] || [];
    } else {
      sections[current] = sections[current] || [];
      sections[current].push(line);
    }
  }

  const pick = (...keywords) => {
    const found = Object.entries(sections).find(([title]) =>
      keywords.some((k) => title.includes(k))
    );
    return found ? found[1].join("\n").trim() : "";
  };

  const requirementsText = pick(
    "requirement", "what you'll need", "what we're looking for",
    "qualifications", "you have", "must have", "basic qualifications"
  );
  const responsibilitiesText = pick(
    "what you'll do", "responsibilities", "the role",
    "about the role", "day to day", "you will"
  );
  const benefitsText = pick("benefit", "perks", "why join", "what we offer");

  const rawSkillSource = `${requirementsText}\n${responsibilitiesText}`;
  const skillHints = [
    "react", "typescript", "javascript", "node", "python", "go", "java", "rust",
    "sql", "postgres", "graphql", "aws", "gcp", "azure", "docker", "kubernetes",
    "figma", "css", "tailwind", "next.js", "api", "rest", "ci/cd", "git",
    "communication", "leadership", "product", "analytics", "excel", "salesforce",
  ];
  const lower = rawSkillSource.toLowerCase();
  const skills = skillHints.filter((s) => lower.includes(s));

  const expMatch = requirementsText.match(/(\d+)\+?\s*(?:-\s*(\d+))?\s*years?/i);
  const experience_min = expMatch ? Number(expMatch[1]) : null;
  const experience_max = expMatch && expMatch[2] ? Number(expMatch[2]) : null;

  return {
    fullText: text.substring(0, 4000),
    requirements: requirementsText.substring(0, 2000),
    responsibilities: responsibilitiesText.substring(0, 2000),
    benefits: benefitsText.substring(0, 1000),
    skills: JSON.stringify([...new Set(skills)].slice(0, 10)),
    experience_min,
    experience_max,
  };
}

/* ============================= 5. LOAD LOCAL JOBS ============================= */

async function loadLocalJobs() {
  const jobsFile = path.resolve(here, "../src/data/jobs.js");
  try {
    const mod = await import(pathToFileURL(jobsFile).href);
    const jobs = mod.MOCK_JOBS ?? mod.default;

    db.transaction(() => {
      for (const j of jobs) {
        const { id: company_id } = upsertCompany.get(j.company_name, nowIso);
        insertJob.run({
          company_id,
          city_id: cityId(j.location),
          title: j.title,
          description: j.description ?? "",
          location: j.location ?? "",
          remote: j.remote ? 1 : 0,
          job_type: j.job_type ?? "Full-time",
          experience_level: j.experience_level ?? "Mid",
          salary_disclosed: j.salary_min ? 1 : 0,
          salary_min: j.salary_min ?? null,
          salary_max: j.salary_max ?? null,
          salary_currency: j.salary_currency ?? "USD",
          posted_at: j.posted_at ?? nowIso,
          expires_at: inDays(60),
          external_id: `local:${j.id}`,
          requirements: j.requirements ?? "See full description.",
          skills: JSON.stringify(j.skills ?? []),
          responsibilities: j.responsibilities ?? "",
          benefits: j.benefits ?? "",
          experience_min: j.experience_min ?? null,
          experience_max: j.experience_max ?? null,
          apply_url: j.apply_url ?? `/jobs/${j.id}`,
        });
      }
    })();
    console.log(`✅ Seeded ${jobs.length} local jobs.`);
  } catch (err) {
    console.error(`⚠️ Couldn't load local jobs: ${err.message}`);
  }
}

/* ============================= 6. GREENHOUSE FETCHER ============================= */

async function fetchGreenhouseJobs(companySlug) {
  try {
    const res = await fetch(
      `https://boards-api.greenhouse.io/v1/boards/${companySlug}/jobs?content=true`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const jobs = data.jobs ?? [];

    if (!jobs.length) {
      console.log(`⚠️ ${companySlug}: 0 jobs returned`);
      return;
    }

    const companyName =
      companySlug.charAt(0).toUpperCase() + companySlug.slice(1);
    const { id: company_id } = upsertCompany.get(companyName, nowIso);

    let count = 0;

    db.transaction(() => {
      for (const j of jobs) {
        const location = j.location?.name || "Remote";
        const isRemote = /remote/i.test(location);
        const parsed = parseGreenhouseSections(j.content ?? "");

        insertJob.run({
          company_id,
          city_id: cityId(location),
          title: j.title,
          description: parsed.fullText,
          location,
          remote: isRemote ? 1 : 0,
          job_type: "Full-time",
          experience_level:
            parsed.experience_min >= 5 ? "Senior"
            : parsed.experience_min >= 3 ? "Mid"
            : parsed.experience_min >= 1 ? "Junior"
            : "Mid",
          salary_disclosed: 0,
          salary_min: null,
          salary_max: null,
          salary_currency: "USD",
          posted_at: j.updated_at || nowIso,
          expires_at: inDays(60),
          external_id: `gh:${companySlug}:${j.id}`,
          requirements: parsed.requirements || "See full description.",
          skills: parsed.skills,
          responsibilities: parsed.responsibilities || "",
          benefits: parsed.benefits || "",
          experience_min: parsed.experience_min,
          experience_max: parsed.experience_max,
          apply_url: j.absolute_url || "",
        });
        count++;
      }
    })();

    console.log(`✅ Seeded ${count} real jobs from ${companySlug}.`);
  } catch (err) {
    console.error(`❌ Failed to fetch ${companySlug}: ${err.message}`);
  }
}

/* ============================= 7. RUN ============================= */

async function run() {
  console.log("🚀 Starting ingestion pipeline...");
  // await loadLocalJobs();

  const BOARDS = [
    "stripe", "vercel", "gitlab", "figma", "notion",
    "discord", "shopify", "airbnb", "coinbase", "reddit",
    "spotify", "dropbox", "canva", "atlassian", "datadog",
  ];

  for (const slug of BOARDS) {
    await fetchGreenhouseJobs(slug);
  }

  const total = db.prepare("SELECT COUNT(*) as c FROM jobs").get().c;
  console.log(`🎉 Done! Database now has ${total} total jobs.`);
}

run().catch((err) => {
  console.error("Fatal ingestion error:", err);
  process.exit(1);
});