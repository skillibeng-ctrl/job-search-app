import express from "express";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { verifyTurnstile } from "../middleware/verifyTurnstile.js";
// Adjust these two paths to where the files sit in your project
import { requireAuth, setSession, clearSession } from "./requireAuth.js";
import { db } from "./db.js";

const router = express.Router();
const ALLOWED_ROLES = ["seeker", "employer"];
// Compared against when the email is unknown, so both failures take about as long
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

const sendError = (res, status, message) => res.status(status).json({ success: false, message });
const tooLong = (password) => Buffer.byteLength(password, "utf8") > 72; // bcrypt limit

const formatUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role,
  companyName: u.company_name || null,
  initials: u.name.trim().split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
});

router.post("/register", limiter, verifyTurnstile, async (req, res) => {
  try {
    const { name, email, password, role = "seeker", companyName } = req.body ?? {};
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return sendError(res, 400, "Please provide valid registration details.");
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 80) return sendError(res, 400, "Name must be between 2 and 80 characters.");
    if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return sendError(res, 400, "Please provide a valid email address.");
    if (password.length < 8 || tooLong(password)) return sendError(res, 400, "Password must be at least 8 characters and not too long.");
    if (!ALLOWED_ROLES.includes(role)) return sendError(res, 400, "Invalid account type.");

    let company = null;
    if (role === "employer") {
      company = typeof companyName === "string" ? companyName.trim() : "";
      if (company.length < 2 || company.length > 120) return sendError(res, 400, "Please provide a valid company name.");
    }

    const user = { id: crypto.randomUUID(), name: cleanName, email: cleanEmail, role, company_name: company };
    const hash = await bcrypt.hash(password, 12);

    try {
      db.prepare(`INSERT INTO users (id, name, email, password_hash, role, company_name)
                  VALUES (?, ?, ?, ?, ?, ?)`).run(user.id, user.name, user.email, hash, user.role, user.company_name);
    } catch (err) {
      if (err.code === "SQLITE_CONSTRAINT_UNIQUE") return sendError(res, 409, "An account with this email already exists.");
      throw err;
    }

    setSession(res, user);
    return res.status(201).json({ success: true, message: "Account created successfully.", user: formatUser(user) });
  } catch (error) {
    console.error("Registration error:", error);
    return sendError(res, 500, "Something went wrong while creating your account.");
  }
});

router.post("/login", limiter, verifyTurnstile, async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return sendError(res, 400, "Email and password are required.");
    }
    const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email.trim().toLowerCase());
    const matches = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !matches || tooLong(password)) return sendError(res, 401, "Invalid email or password.");

    setSession(res, user);
    return res.json({ success: true, message: "Login successful.", user: formatUser(user) });
  } catch (error) {
    console.error("Login error:", error);
    return sendError(res, 500, "Something went wrong while logging in.");
  }
});

router.get("/me", requireAuth, (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  if (!user) return sendError(res, 401, "Please sign in.");
  return res.json({ success: true, user: formatUser(user) });
});

router.post("/logout", (req, res) => {
  clearSession(res);
  return res.json({ success: true });
});

export default router;