import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/* =====================================================================
   BACKEND CONTRACT

   POST /api/auth/register  { name, email, password, role, companyName?, captchaToken? }
                            -> 201 { user }
   POST /api/auth/login     { email, password, remember?, captchaToken? }
                            -> 200 { user }
   POST /api/auth/logout                               -> 204
   GET  /api/me                                        -> 200 { user } (401 if not signed in)

   user = { id, name, email, role: "seeker" | "employer", initials?, avatarUrl?, companyName? }

   Errors: JSON { message, errors?: { fieldName: "message" } }
   Status: 400/422 validation, 401 wrong credentials, 403 CAPTCHA/blocked, 409 email used, 429 rate limit.

   Server must set session as httpOnly, Secure, SameSite cookie. Never store tokens in localStorage.
   ===================================================================== */

const USE_MOCK = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK_AUTH !== "false";
const API_BASE = import.meta.env.VITE_API_URL || "";

if (import.meta.env.PROD && USE_MOCK) {
  console.error("❌ Auth is running in MOCK mode in production! Set VITE_USE_MOCK_AUTH=false.");
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || "Something went wrong.");
    this.name = "ApiError";
    this.status = status;
    this.code = body?.code || null;
    this.fieldErrors = body?.errors || null;
  }
}

async function request(path, options = {}) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = isFormData ? {} : { "Content-Type": "application/json", ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    ...options,
    headers,
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    /* 204 or non-JSON */
  }

  if (!res.ok) throw new ApiError(res.status, body);
  return body;
}

/* ============================= mock mode (DEV ONLY) ============================= */

const USERS_KEY = "jobflow:mock-users";
const SESSION_KEY = "jobflow:mock-session";
const delay = (ms = 450) => new Promise((r) => setTimeout(r, ms));

const mockUsers = () => {
  try {
    const v = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

const initialsOf = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join("") || "?";

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  role: u.role || "seeker",
  initials: u.initials || initialsOf(u.name),
  avatarUrl: u.avatarUrl || null,
  companyName: u.companyName || null,
});

const authApi = {
  async me() {
    if (USE_MOCK) {
      await delay(120);
      const id = localStorage.getItem(SESSION_KEY);
      const u = id && mockUsers().find((x) => x.id === id);
      return u ? publicUser(u) : null;
    }
    try {
      return (await request("/api/me")).user;
    } catch (e) {
      if (e.status === 401) return null;
      throw e;
    }
  },

  async login({ email, password, remember, captchaToken }) {
    if (USE_MOCK) {
      await delay();
      const cleanEmail = String(email || "").trim().toLowerCase();
      const u = mockUsers().find(
        (x) => x.email === cleanEmail && x.password === password
      );
      if (!u) {
        throw new ApiError(401, {
          message: "Incorrect email or password.",
          errors: { password: "Incorrect email or password." },
        });
      }
      localStorage.setItem(SESSION_KEY, u.id);
      return publicUser(u);
    }
    const res = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password, remember, captchaToken }),
    });
    return res.user;
  },

  async register({ name, email, password, role, companyName, captchaToken }) {
    if (USE_MOCK) {
      await delay();
      const users = mockUsers();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (users.some((x) => x.email === cleanEmail)) {
        throw new ApiError(409, {
          message: "That email is already registered.",
          errors: { email: "An account with this email already exists." },
        });
      }
      const u = {
        id: String(Date.now()),
        name: name.trim(),
        email: cleanEmail,
        password, // DEV ONLY mock storage
        role: role || "seeker",
        companyName: role === "employer" ? companyName?.trim() : undefined,
        initials: initialsOf(name.trim()),
      };
      localStorage.setItem(USERS_KEY, JSON.stringify([...users, u]));
      localStorage.setItem(SESSION_KEY, u.id);
      return publicUser(u);
    }

    const res = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        ...(role === "employer" ? { companyName: companyName?.trim() } : {}),
        captchaToken,
      }),
    });
    return res.user;
  },

  async logout() {
    if (USE_MOCK) {
      localStorage.removeItem(SESSION_KEY);
      return;
    }
    try {
      await request("/api/auth/logout", { method: "POST" });
    } catch {
      /* clear client state regardless */
    }
  },
};

/* ============================= context ============================= */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const u = await authApi.me();
      setUser(u);
      return u;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    authApi
      .me()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep multiple tabs in sync when logging in/out in another tab
  useEffect(() => {
    const onStorage = (e) => {
      if (!USE_MOCK) return;
      if (e.key === SESSION_KEY || e.key === USERS_KEY) {
        authApi.me().then(setUser).catch(() => {});
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = useCallback(async (credentials) => {
    // Supports both login(email, password) and login({ email, password, captchaToken })
    const payload =
      typeof credentials === "string"
        ? { email: credentials, password: arguments[1] }
        : credentials;
    const u = await authApi.login(payload);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (data) => {
    const u = await authApi.register(data);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      // Tell NavBar to reset badge counts if needed
      window.dispatchEvent(new Event("jobsUpdated"));
    }
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      isEmployer: user?.role === "employer",
      isSeeker: user?.role === "seeker",
      login,
      register,
      logout,
      refresh,
      updateUser,
      setUser, // backwards-compatible with Register.jsx `setUser` prop
    }),
    [user, loading, login, register, logout, refresh, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}