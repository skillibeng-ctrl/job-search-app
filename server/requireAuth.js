// server/requireAuth.js
// Session = a signed JWT stored in an HttpOnly cookie. JavaScript in the page can't read it,
// so an XSS bug can't steal it, and users can't edit it (it's signed with JWT_SECRET).
//
// Setup:  npm install jsonwebtoken cookie-parser
// .env:   JWT_SECRET=<48+ random bytes>   (generate: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))")
import "dotenv/config";
import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) {
  throw new Error("JWT_SECRET is missing or too short. Add a long random value to your .env file.");
}

export const COOKIE_NAME = "jf_session";
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const cookieOptions = {
  httpOnly: true,                                   // not readable from JavaScript
  sameSite: "lax",                                  // not sent on cross-site POSTs (CSRF protection)
  secure: process.env.NODE_ENV === "production",    // HTTPS only in production
  path: "/",
};

/** Call after a successful login/registration: setSession(res, { id, role }) */
export function setSession(res, user) {
  const token = jwt.sign({ sub: String(user.id), role: user.role || "seeker" }, SECRET, {
    algorithm: "HS256",
    expiresIn: "7d",
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: MAX_AGE_MS });
}

/** Call from POST /api/auth/logout */
export function clearSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

/** Blocks the request unless the cookie holds a valid token. Sets req.user = { id, role }. */
export function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ message: "Please sign in." });
  try {
    const payload = jwt.verify(token, SECRET, { algorithms: ["HS256"] });
    req.user = { id: String(payload.sub), role: payload.role };
    return next();
  } catch {
    return res.status(401).json({ message: "Your session has expired. Please sign in again." });
  }
}

/** Use after requireAuth: app.post("/api/employers/jobs", requireAuth, requireRole("employer"), ...) */
export const requireRole = (role) => (req, res, next) =>
  req.user?.role === role ? next() : res.status(403).json({ message: `Only ${role} accounts can do this.` });