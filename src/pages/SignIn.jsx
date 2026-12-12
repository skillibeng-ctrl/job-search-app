import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, Eye, EyeOff, Github, Linkedin, Loader2, Lock, Mail, ShieldCheck,
} from "lucide-react";

/* ============================= helpers ============================= */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={[
            "w-full rounded-xl border bg-white py-3 text-sm text-[#11112B] placeholder:text-slate-400",
            "transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500/40",
            Icon ? "pl-10 pr-10" : "px-4",
            error
              ? "border-red-400 focus:border-red-500"
              : "border-slate-200 focus:border-violet-500",
          ].join(" ")}
          {...props}
        />
        {children}
      </div>
      {/* reserved space prevents layout shift when error toggles */}
      <p
        id={`${id}-error`}
        className={`mt-1.5 min-h-[1.25rem] text-xs font-medium text-red-600 ${error ? "" : "invisible"}`}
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
      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#11112B] transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
    >
      <Icon className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

/* ============================= main ============================= */

export default function SignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/jobs";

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
    const next = validate(form);
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    setServerError("");
    try {
      // TODO: replace with your real auth call
      // await signIn({ email: form.email, password: form.password, remember: form.remember });
      await new Promise((r) => setTimeout(r, 900)); // demo delay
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
    <div className="min-h-screen bg-white">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-2">
        {/* ================= LEFT: form ================= */}
        <div className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-md">
            {/* brand */}
            <Link to="/" className="mb-10 inline-flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-sm font-black text-white">
                J
              </span>
              <span className="text-lg font-extrabold tracking-tight text-[#11112B]">JobFlow</span>
            </Link>

            <h1 className="text-3xl font-bold tracking-tight text-[#11112B]">
              Welcome back
            </h1>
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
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
                    className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                  />
                  Remember me
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-violet-700 underline-offset-4 hover:underline"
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
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3.5 font-semibold text-white shadow-md shadow-violet-500/20 transition-all hover:bg-violet-700 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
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
                to="/signup"
                className="font-semibold text-violet-700 underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>

        {/* ================= RIGHT: brand panel ================= */}
        <aside className="relative hidden overflow-hidden bg-[#0B0720] lg:block">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl"
          />

          <div className="relative flex h-full flex-col justify-between p-12 text-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-violet-400">
                JobFlow
              </p>
              <h2 className="mt-4 text-4xl font-bold leading-tight">
                Real jobs.<br />Real employers.<br />No spam.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-300">
                Every listing is hand-checked before it goes live — salary shown,
                company verified, direct application link.
              </p>
            </div>

            <ul className="space-y-4">
              {[
                "Company identity confirmed",
                "Salary range disclosed",
                "Direct application link checked",
                "Expired listings removed",
              ].map((text) => (
                <li key={text} className="flex items-center gap-3 text-sm font-medium text-gray-200">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-violet-400" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>

            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} JobFlow. All rights reserved.
            </p>
          </div>
        </aside>
      </div>
    </div>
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