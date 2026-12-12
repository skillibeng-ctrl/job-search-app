import { useState, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  User, Mail, Lock, Building2, Eye, EyeOff,
  Briefcase, Search, ArrowRight, Loader2, ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import TurnstileWidget from "../component/TurnstileWidget";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FOCUS = "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500";
const safeNext = (n) => (n && n.startsWith("/") ? n : null);

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-[85vh] items-center justify-center bg-gray-50 px-4 py-12 mt-16">
      <div className="w-full max-w-md space-y-8 rounded-3xl border border-gray-200 bg-white p-8 shadow-xl shadow-gray-200/50">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">{title}</h2>
          <p className="mt-2 text-sm text-gray-600">{subtitle}</p>
        </div>
        {children}
        {footer && <div className="text-center text-sm text-gray-600">{footer}</div>}
      </div>
    </div>
  );
}

function Field({ id, label, icon: Icon, error, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-900">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />}
        <input
          id={id}
          className={`w-full rounded-xl border border-gray-300 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors ${Icon ? "pl-10 pr-4" : "px-4"} ${FOCUS} ${error ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500" : ""}`}
          {...props}
        />
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

function PasswordField({ id, label, error, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-900">{label}</label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          id={id}
          type={show ? "text" : "password"}
          className={`w-full rounded-xl border border-gray-300 py-3 pl-10 pr-12 text-sm text-gray-900 placeholder-gray-400 transition-colors ${FOCUS} ${error ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500" : ""}`}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

const ROLES = [
  { id: "seeker", label: "I'm looking for a job", icon: Search },
  { id: "employer", label: "I'm hiring", icon: Briefcase },
];

export default function Register({ setUser }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  const [role, setRole] = useState(params.get("role") === "employer" ? "employer" : "seeker");
  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Turnstile state
  const [captchaToken, setCaptchaToken] = useState(null);
  const [captchaError, setCaptchaError] = useState("");
  const turnstileRef = useRef(null);

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaError("");
    turnstileRef.current?.reset();
  };

  const home = (u) => {
    if (u.role === "employer") return "/employers";
    if (next) return next;
    return "/preferences";
  };

  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!name.trim()) found.name = "Enter your name.";
    if (role === "employer" && !companyName.trim()) found.companyName = "Enter your company name.";
    if (!EMAIL_RE.test(email.trim())) found.email = "Enter a valid email address.";
    if (password.length < 8) found.password = "Use at least 8 characters.";
    if (!captchaToken) found.captcha = "Please complete the security check.";

    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          companyName: role === "employer" ? companyName.trim() : undefined,
          captchaToken, // 🔑 sent to backend for verification
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.code?.startsWith("CAPTCHA")) resetCaptcha();
        throw new Error(data.message || "Registration failed. Please try again.");
      }

      localStorage.setItem("jobflow_user", JSON.stringify(data.user));
      if (setUser) setUser(data.user);
      toast.success("Account created! Let's set up your preferences.");
      navigate(home(data.user), { replace: true });
    } catch (err) {
      setFormError(err.message);
      if (!captchaToken) resetCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle={role === "employer" ? "Set up your company and start hiring." : "Free for job seekers. No credit card required."}
      footer={<>Already have an account? <Link to={next ? `/signin?next=${encodeURIComponent(next)}` : "/signin"} className={`rounded font-semibold text-emerald-700 hover:underline ${FOCUS}`}>Sign in</Link></>}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError && (
          <div className="rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-700 border border-rose-200">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = role === r.id;
            return (
              <label
                key={r.id}
                className={`flex flex-col items-center gap-2 rounded-xl border p-4 cursor-pointer transition-all ${
                  active
                    ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                <input type="radio" name="role" value={r.id} checked={active} onChange={() => setRole(r.id)} className="sr-only" />
                <Icon className={`h-6 w-6 ${active ? "text-emerald-600" : "text-gray-400"}`} />
                <span className="text-sm font-semibold">{r.label}</span>
              </label>
            );
          })}
        </div>

        <Field id="reg-name" label="Full name" icon={User} autoComplete="name" placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
        {role === "employer" && (
          <Field id="reg-company" label="Company name" icon={Building2} autoComplete="organization" placeholder="Acme Inc." value={companyName} onChange={(e) => setCompanyName(e.target.value)} error={errors.companyName} />
        )}
        <Field id="reg-email" label={role === "employer" ? "Work email" : "Email address"} icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} />
        <PasswordField id="reg-password" label="Password" autoComplete="new-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />

        {/* 🔑 Turnstile widget */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-gray-700">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Security Check
          </div>
          <TurnstileWidget
            ref={turnstileRef}
            onVerify={(token) => { setCaptchaToken(token); setCaptchaError(""); }}
            onError={(msg) => { setCaptchaToken(null); setCaptchaError(msg); }}
            onExpire={() => { setCaptchaToken(null); setCaptchaError("Security check expired. Please verify again."); }}
          />
          {(errors.captcha || captchaError) && (
            <p className="mt-2 text-xs font-medium text-rose-600">{errors.captcha || captchaError}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-700 disabled:opacity-70"
        >
          {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : (role === "employer" ? "Create company account" : "Create free account")}
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>
        <p className="text-center text-xs text-gray-500 leading-relaxed">
          By creating an account you agree to our{" "}
          <Link to="/terms" className={`underline ${FOCUS}`}>Terms</Link> and{" "}
          <Link to="/privacy" className={`underline ${FOCUS}`}>Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}