import express from "express";
import { db } from "./db.js";

const router = express.Router();

// 🔥 TEMPORARY AUTH: In production, use JWT middleware to get req.user.id
const getUserId = (req) => req.headers["x-user-id"] || "test-user";

/* ============================= ROUTES ============================= */

// GET /api/applications -> Fetch all applications for the current user
router.get("/", (req, res) => {
  try {
    const userId = getUserId(req);
    const apps = db.prepare(`
      SELECT 
        a.id as application_id,
        a.job_id,
        a.status,
        a.applied_at,
        a.notes,
        j.title,
        j.company_name,
        j.location,
        j.salary_min,
        j.salary_max,
        j.salary_currency
      FROM applications a
      JOIN jobs j ON a.job_id = j.id
      WHERE a.user_id = ?
      ORDER BY a.applied_at DESC
    `).all(userId);

    res.json({ applications: apps });
  } catch (err) {
    console.error("Fetch applications error:", err);
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

// POST /api/applications -> Save a new application
router.post("/", (req, res) => {
  try {
    const userId = getUserId(req);
    const { jobId, status = "applied", notes = null } = req.body;

    if (!jobId) return res.status(400).json({ error: "Job ID is required" });

    const result = db.prepare(`
      INSERT INTO applications (user_id, job_id, status, notes)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(user_id, job_id) DO UPDATE SET 
        status = excluded.status,
        notes = excluded.notes
      RETURNING *
    `).get(userId, jobId, status, notes);

    res.status(201).json({ application: result });
  } catch (err) {
    console.error("Save application error:", err);
    res.status(500).json({ error: "Failed to save application" });
  }
});

// PATCH /api/applications/:id -> Update status (e.g., Applied -> Interviewing)
router.patch("/:id", (req, res) => {
  try {
    const userId = getUserId(req);
    const { status, notes } = req.body;
    const { id } = req.params;

    const updates = [];
    const params = [];

    if (status) { updates.push("status = ?"); params.push(status); }
    if (notes !== undefined) { updates.push("notes = ?"); params.push(notes); }

    if (updates.length === 0) return res.status(400).json({ error: "Nothing to update" });

    params.push(id, userId);

    const result = db.prepare(`
      UPDATE applications 
      SET ${updates.join(", ")} 
      WHERE id = ? AND user_id = ?
      RETURNING *
    `).get(...params);

    if (!result) return res.status(404).json({ error: "Application not found" });

    res.json({ application: result });
  } catch (err) {
    console.error("Update application error:", err);
    res.status(500).json({ error: "Failed to update application" });
  }
});

// DELETE /api/applications/:id -> Remove an application
router.delete("/:id", (req, res) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const result = db.prepare(`
      DELETE FROM applications 
      WHERE id = ? AND user_id = ?
    `).run(id, userId);

    if (result.changes === 0) return res.status(404).json({ error: "Application not found" });

    res.json({ success: true });
  } catch (err) {
    console.error("Delete application error:", err);
    res.status(500).json({ error: "Failed to delete application" });
  }
});

export default router;