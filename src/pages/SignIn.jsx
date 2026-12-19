import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight, Eye, EyeOff, Github, Linkedin, Loader2, Lock, Mail,
} from "lucide-react";
import AuthLayout from "../component/AuthLayout";

/* ============================= helpers ============================= */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6845F5] focus-visible:ring-offset-2";

const safeNext = (n) => (n && n.startsWith("/") && !n.startsWith("//") ? n : null);

function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required.";
  else if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email address.";
  if (!password) errors.password = "Password is required.";
  else if (password.length < 8) errors.password = "Password must be at least 8 characters.";
  return errors;
}

/* ============================= field ============================= */

function Field({ id, label, type = "text", icon: Icon, error, children, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[#11112B]">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <Icon
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
        )}
        <input
          id={id}
          type={type}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={[
            "w-full rounded-xl border bg-white py-3 text-sm text-[#11112B] placeholder:text-slate-400",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-[#6845F5]/30",
            Icon ? "pl-10 pr-10" : "px-4",
            error
              ? "border-red-400 focus:border-red-500"
              : "border-slate-200 focus:border-[#6845F5]",
          ].join(" ")}
          {...props}
        />
        {children}
      </div>
      <p
        id={`${id}-error`}
        role={error ? "alert" : undefined}
        className={`mt-1.5 min-h-[1.25rem] text-xs font-medium text-red-600 ${
          error ? "" : "invisible"
        }`}
      >
        {error || "placeholder"}
      </p>
    </div>
  );
}

/* ============================= social button ============================= */

function SocialButton({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#11112B] transition-colors hover:border-slate-300 hover:bg-slate-50 ${FOCUS}`}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

/* ============================= main ============================= */

export default function SignIn({ setUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();

  const next = safeNext(params.get("next"));
  const redirectTo = next || location.state?.from?.pathname || "/jobs";

  const [form, setForm] = useState({ email: "", password: "", remember: true });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  function update(field) {
    return (e) => {
      const value = field === "remember" ? e.target.checked : e.target.value;
      setForm((f) => ({ ...f, [field]: value }));
      setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
      setServerError("");
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const nextErrs = validate(form);
    setErrors(nextErrs);
    if (Object.keys(nextErrs).length) return;

    setSubmitting(true);
    setServerError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
          remember: form.remember,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.message || "Incorrect email or password.");
      }

      if (data.user) {
        localStorage.setItem("jobflow_user", JSON.stringify(data.user));
        if (setUser) setUser(data.user);
      }

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err?.message || "We couldn't sign you in. Check your details and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      {/* brand */}
      <Link to="/" className="mb-10 inline-flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#6845F5] text-sm font-black text-white">
          J
        </span>
        <span className="text-lg font-extrabold tracking-tight text-[#11112B]">JobFlow</span>
      </Link>

      <h1 className="text-3xl font-bold tracking-tight text-[#11112B]">Welcome back</h1>
      <p className="mt-2 text-sm text-slate-600">
        Sign in to pick up where you left off.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-1">
        <Field
          id="email"
          label="Email address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus
          value={form.email}
          onChange={update("email")}
          error={errors.email}
        />

        <Field
          id="password"
          label="Password"
          type={showPassword ? "text" : "password"}
          icon={Lock}
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={update("password")}
          error={errors.password}
        >
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className={`absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600 ${FOCUS}`}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </Field>

        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.remember}
              onChange={update("remember")}
              className="h-4 w-4 rounded border-slate-300 text-[#6845F5] focus:ring-[#6845F5]"
            />
            Remember me
          </label>
          <Link
            to="/forgot-password"
            className="text-sm font-semibold text-[#6845F5] underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        {serverError && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {serverError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#6845F5] px-4 py-3.5 font-semibold text-white shadow-md shadow-[#6845F5]/25 transition-all hover:bg-[#5936E0] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-70 ${FOCUS}`}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden />
            </>
          )}
        </button>
      </form>

      {/* divider */}
      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
          or continue with
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <SocialButton icon={GoogleIcon} label="Google" onClick={() => {}} />
        <SocialButton icon={Linkedin} label="LinkedIn" onClick={() => {}} />
        <SocialButton icon={Github} label="GitHub" onClick={() => {}} />
      </div>

      <p className="mt-8 text-center text-sm text-slate-600">
        New to JobFlow?{" "}
        <Link
          to={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}
          className="font-semibold text-[#6845F5] underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}

/* ============================= google icon ============================= */

function GoogleIcon(props) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden {...props}>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.24 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}