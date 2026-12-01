import { db } from "./db.js";

console.log("📦 Creating tables...");

// 1. Insert Cities
console.log("🏙️ Seeding cities...");
const insertCity = db.prepare("INSERT OR IGNORE INTO cities (name, country, lat, lng) VALUES (?, ?, ?, ?)");
const cities = [
  { name: "Lagos", country: "Nigeria", lat: 6.5244, lng: 3.3792 },
  { name: "Abuja", country: "Nigeria", lat: 9.0765, lng: 7.3986 },
  { name: "Port Harcourt", country: "Nigeria", lat: 4.8156, lng: 7.0498 },
  { name: "London", country: "UK", lat: 51.5072, lng: -0.1276 },
  { name: "Nairobi", country: "Kenya", lat: -1.2921, lng: 36.8219 },
];
for (const c of cities) insertCity.run(c.name, c.country, c.lat, c.lng);

// 2. Insert Companies
console.log("🏢 Seeding companies...");
const insertCompany = db.prepare("INSERT OR IGNORE INTO companies (name, verified) VALUES (?, 1)");
const companies = ["Paystack", "Flutterwave", "Kuda", "Moniepoint", "Andela", "TechCorp"];
for (const co of companies) insertCompany.run(co);

// 3. Insert Jobs
console.log("💼 Seeding jobs...");
const getCompanyId = db.prepare("SELECT id FROM companies WHERE name = ?");
const getCityId = db.prepare("SELECT id FROM cities WHERE name = ?");
const insertJob = db.prepare(`
  INSERT INTO jobs (title, description, company_id, city_id, location, remote, job_type, experience_level, salary_min, salary_max, salary_currency, salary_disclosed, status, posted_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'published', ?)
`);

const mockJobs = [
  { title: "Senior Frontend Engineer", company: "Paystack", location: "Lagos", remote: false, type: "Full-time", level: "Senior", min: 12000000, max: 18000000, currency: "NGN", description: "React, TypeScript, design systems." },
  { title: "React Developer", company: "Flutterwave", location: "Lagos", remote: false, type: "Full-time", level: "Mid", min: 8000000, max: 12000000, currency: "NGN", description: "React, Node.js, REST APIs." },
  { title: "Backend Engineer", company: "Kuda", location: "Remote", remote: true, type: "Full-time", level: "Senior", min: 9000000, max: 14000000, currency: "NGN", description: "Node.js, PostgreSQL, microservices." },
  { title: "Product Designer", company: "Moniepoint", location: "Abuja", remote: false, type: "Full-time", level: "Mid", min: 7000000, max: 10000000, currency: "NGN", description: "Figma, prototyping, user research." },
  { title: "Data Analyst", company: "Andela", location: "Remote", remote: true, type: "Contract", level: "Mid", min: 5000000, max: 8000000, currency: "NGN", description: "SQL, Python, dashboards." },
  { title: "DevOps Engineer", company: "TechCorp", location: "London", remote: true, type: "Full-time", level: "Senior", min: 80000, max: 120000, currency: "GBP", description: "AWS, Terraform, Kubernetes." },
];

const now = new Date().toISOString();
for (const j of mockJobs) {
  const company = getCompanyId.get(j.company);
  const city = getCityId.get(j.location);
  insertJob.run(
    j.title, j.description, company?.id, city?.id, j.location, j.remote ? 1 : 0,
    j.type, j.level, j.min, j.max, j.currency, now
  );
}

console.log("✅ Done! Your database is ready.");