import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const file = process.env.DB_FILE || "./data/jobflow.db";
fs.mkdirSync(path.dirname(file), { recursive: true });

export const db = new Database(file);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// SQLite for now. This SQL is plain and portable, so moving to PostgreSQL later is mostly a driver swap.
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'seeker' CHECK (role IN ('seeker','employer')),
  company_name  TEXT,
  created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  job_id INTEGER NOT NULL REFERENCES jobs(id),
  status TEXT NOT NULL DEFAULT 'applied',  -- applied | interview | offer | rejected
  applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  UNIQUE(user_id, job_id)
);

CREATE TABLE IF NOT EXISTS cities (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  name    TEXT NOT NULL UNIQUE,
  country TEXT,
  lat     REAL NOT NULL,
  lng     REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS jobs (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id         INTEGER NOT NULL REFERENCES companies(id),
  city_id            INTEGER REFERENCES cities(id),   -- NULL for remote-only roles
  title              TEXT NOT NULL,
  description        TEXT NOT NULL DEFAULT '',
  requirements       TEXT,       
  responsibilities   TEXT,       
  benefits           TEXT,       
  location           TEXT NOT NULL DEFAULT '',
  remote             INTEGER NOT NULL DEFAULT 0,
  job_type           TEXT,
  experience_level   TEXT,
  salary_disclosed   INTEGER NOT NULL DEFAULT 0,
  salary_min         INTEGER,
  salary_max         INTEGER,
  salary_currency    TEXT,
  status             TEXT NOT NULL DEFAULT 'pending_review', -- draft | pending_review | published | closed
  posted_at          TEXT NOT NULL,
  expires_at         TEXT
);
CREATE INDEX IF NOT EXISTS idx_jobs_status_posted ON jobs(status, posted_at);
CREATE INDEX IF NOT EXISTS idx_jobs_city ON jobs(city_id);

CREATE TABLE IF NOT EXISTS saved_resumes (
  id TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resumes (
  user_id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);