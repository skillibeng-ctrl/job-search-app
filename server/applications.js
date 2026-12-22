import express from "express";
import { db } from "./db.js";
import { requireAuth } from "./requireAuth.js";

const router = express.Router();
const STATUSES = ["applied", "interview", "offer", "rejected"];

// Every route below needs a signed-in user. The id comes from the verified session cookie,
// never from a header or the request body, so people can only touch their own applications.
router.use(requireAuth);

// GET /api/applications
router.get("/", (req, res) => {
  try {
    const apps = db.prepare(`
      SELECT
        a.id AS application_id, a.job_id, a.status, a.applied_at, a.notes,
        j.title, c.name AS company_name, j.location,
        j.salary_min, j.salary_max, j.salary_currency
      FROM applications a
      JOIN jobs j ON j.id = a.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE a.user_id = ?
      ORDER BY a.applied_at DESC
    `).all(req.user.id);
    res.json({ applications: apps });
  } catch (err) {
    console.error("Fetch applications error:", err);
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

// POST /api/applications  { jobId }
router.post("/", (req, res) => {
  try {
    const jobId = parseInt(req.body?.jobId, 10);
    if (!Number.isFinite(jobId)) return res.status(400).json({ error: "A valid job ID is required" });

    const job = db.prepare("SELECT id FROM jobs WHERE id = ? AND status = 'published'").get(jobId);
    if (!job) return res.status(404).json({ error: "Job not found" });

    const notes = typeof req.body?.notes === "string" ? req.body.notes.slice(0, 2000) : null;

    // Applying again must NOT reset a status you already moved (e.g. interview -> applied)
    const result = db.prepare(`
      INSERT INTO applications (user_id, job_id, status, notes)
      VALUES (?, ?, 'applied', ?)
      ON CONFLICT(user_id, job_id) DO UPDATE SET notes = COALESCE(excluded.notes, applications.notes)
      RETURNING *
    `).get(req.user.id, jobId, notes);

    res.status(201).json({ application: result });
  } catch (err) {
    console.error("Save application error:", err);
    res.status(500).json({ error: "Failed to save application" });
  }
});

// PATCH /api/applications/:id  { status?, notes? }
router.patch("/:id", (req, res) => {
  try {
    const { status, notes } = req.body || {};
    const updates = [];
    const params = [];

    if (status !== undefined) {
      if (!STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });
      updates.push("status = ?");
      params.push(status);
    }
    if (notes !== undefined) {
      updates.push("notes = ?");
      params.push(typeof notes === "string" ? notes.slice(0, 2000) : null);
    }
    if (!updates.length) return res.status(400).json({ error: "Nothing to update" });

    params.push(parseInt(req.params.id, 10), req.user.id);
    const result = db.prepare(`
      UPDATE applications SET ${updates.join(", ")}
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

// DELETE /api/applications/:id
router.delete("/:id", (req, res) => {
  try {
    const result = db.prepare("DELETE FROM applications WHERE id = ? AND user_id = ?")
      .run(parseInt(req.params.id, 10), req.user.id);
    if (result.changes === 0) return res.status(404).json({ error: "Application not found" });
    res.json({ success: true });
  } catch (err) {
    console.error("Delete application error:", err);
    res.status(500).json({ error: "Failed to delete application" });
  }
});

export default router;