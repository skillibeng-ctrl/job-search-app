// Universal Ingestion Script
// 1. Loads local mock jobs from src/data/jobs.js
// 2. Fetches real live jobs from Greenhouse ATS APIs

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { db } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));

// --- 1. SETUP CITIES & HELPERS ---
const CITIES = {
  Lagos: ["Nigeria", 6.5244, 3.3792], Abuja: ["Nigeria", 9.0765, 7.3986], 
  London: ["UK", 51.5072, -0.1276], "New York": ["USA", 40.7128, -74.006], 
  "San Francisco": ["USA", 37.7749, -122.4194], Toronto: ["Canada", 43.6532, -79.3832], 
  "Remote": ["Global", 0, 0],
};

const insertCity = db.prepare("INSERT OR IGNORE INTO cities (name, country, lat, lng) VALUES (?, ?, ?, ?)");
for (const [name, [country, lat, lng]] of Object.entries(CITIES)) insertCity.run(name, country, lat, lng);

const cityId = (location = "") => {
  const hit = Object.keys(CITIES).find((c) => location.toLowerCase().includes(c.toLowerCase()));
  return hit ? db.prepare("SELECT id FROM cities WHERE name = ?").get(hit).id : null;
};

const nowIso = new Date().toISOString();
const inDays = (d) => new Date(Date.now() + d * 864e5).toISOString();

const upsertCompany = db.prepare(
  "INSERT INTO companies (name, verified, verified_at) VALUES (?, 1, ?) ON CONFLICT(name) DO UPDATE SET name = excluded.name RETURNING id"
);

const insertJob = db.prepare(`
  INSERT INTO jobs (company_id, city_id, title, description, location, remote, job_type, experience_level,
                    salary_disclosed, salary_min, salary_max, salary_currency, status, posted_at, expires_at)
  VALUES (@company_id, @city_id, @title, @description, @location, @remote, @job_type, @experience_level,
          @salary_disclosed, @salary_min, @salary_max, @salary_currency, 'published', @posted_at, @expires_at)
`);

// --- 2. LOAD LOCAL MOCK JOBS ---
async function loadLocalJobs() {
  const jobsFile = path.resolve(here, "../src/data/jobs.js");
  try {
    const mod = await import(pathToFileURL(jobsFile).href);
    const jobs = mod.MOCK_JOBS ?? mod.default;
    
    db.transaction(() => {
      for (const j of jobs) {
        const { id: company_id } = upsertCompany.get(j.company_name, nowIso);
        insertJob.run({
          company_id, city_id: cityId(j.location), title: j.title,
          description: j.description ?? "", location: j.location ?? "",
          remote: j.remote ? 1 : 0, job_type: j.job_type ?? "Full-time",
          experience_level: j.experience_level ?? "Mid",
          salary_disclosed: j.salary_min ? 1 : 0, salary_min: j.salary_min ?? null,
          salary_max: j.salary_max ?? null, salary_currency: j.salary_currency ?? "NGN",
          posted_at: j.posted_at ?? nowIso, expires_at: inDays(60),
        });
      }
    })();
    console.log(`✅ Seeded ${jobs.length} local jobs.`);
  } catch (err) {
    console.error(`⚠️ Couldn't load local jobs: ${err.message}`);
  }
}

// --- 3. FETCH REAL JOBS FROM GREENHOUSE ---
async function fetchGreenhouseJobs(companySlug) {
  try {
    console.log(`Fetching jobs from ${companySlug}...`);
    const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${companySlug}/jobs?content=true`);
    const data = await res.json();
    
    const { id: company_id } = upsertCompany.get(companySlug.charAt(0).toUpperCase() + companySlug.slice(1), nowIso);
    let count = 0;

    db.transaction(() => {
      for (const j of data.jobs) {
        // Clean up Greenhouse data for our DB
        const location = j.location?.name || "Remote";
        const isRemote = location.toLowerCase().includes("remote");
        
        insertJob.run({
          company_id,
          city_id: cityId(location),
          title: j.title,
          description: j.content ? j.content.replace(/<[^>]*>?/gm, '').substring(0, 2000) : "No description provided.",
          location: location,
          remote: isRemote ? 1 : 0,
          job_type: "Full-time", // Defaulting since Greenhouse doesn't always provide this
          experience_level: "Mid",
          salary_disclosed: 0,
          salary_min: null, salary_max: null, salary_currency: "USD",
          posted_at: j.updated_at || nowIso,
          expires_at: inDays(60),
        });
        count++;
      }
    })();
    console.log(`✅ Seeded ${count} real jobs from ${companySlug}.`);
  } catch (err) {
    console.error(`❌ Failed to fetch ${companySlug}:`, err.message);
  }
}

// --- 4. RUN EVERYTHING ---
async function run() {
  console.log("Starting ingestion pipeline...");
  await loadLocalJobs();
  
  // Fetch real jobs from these 3 companies
  await fetchGreenhouseJobs("stripe");
  await fetchGreenhouseJobs("vercel");
  await fetchGreenhouseJobs("gitlab");
  
  console.log("🎉 All done! Your database is full of real jobs.");
}

run();