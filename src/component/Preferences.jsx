import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  User, Phone, Linkedin, Briefcase, MapPin, DollarSign,
  CheckCircle2, Loader2, Globe, ArrowRight,
} from "lucide-react";

const JOB_CATEGORIES = [
  "Engineering", "Design", "Data", "Product", "Marketing",
  "Customer Success", "Sales", "Finance", "Operations", "Other",
];

const WORK_STYLES = [
  { id: "remote", label: "Fully Remote" },
  { id: "hybrid", label: "Hybrid" },
  { id: "onsite", label: "On-site" },
  { id: "flexible", label: "Flexible / Open" },
];

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Freelance"];
const CURRENCIES = ["USD", "EUR", "GBP", "NGN", "KES", "ZAR", "INR", "CAD", "AUD"];
const PERIODS = [
  { id: "month", label: "per month" },
  { id: "year", label: "per year" },
];

// 🔵 Blue primary — one token, change once
const FOCUS = "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
const ACCENT = "text-blue-600";
const BTN_PRIMARY =
  "bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500 shadow-md shadow-blue-500/20";

const DEFAULTS = {
  phone: "",
  linkedin: "",
  skills: "",
  roles: "",
  location: "",
  workStyle: "remote",
  expectedSalary: "",
  salaryCurrency: "USD",
  salaryPeriod: "year",
  jobTypes: ["Full-time"],
  categories: [],
};

function Field({ id, label, icon: Icon, error, hint, children, ...props }) {
  return (
    <div data-aos="fade-up" data-aos-delay="50">
      <label htmlFor={id} className="mb-2 flex items-center gap-2 text-sm font-bold text-gray-900">
        {Icon && <Icon className={`h-4 w-4 ${ACCENT}`} aria-hidden />}
        {label}
      </label>
      {children ?? (
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={`w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-900 placeholder-gray-400 transition-colors ${FOCUS} ${
            error ? "border-rose-300 focus:border-rose-500 focus:ring-rose-500" : ""
          }`}
          {...props}
        />
      )}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-gray-500">{hint}</p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      )}
    </div>
  );
}

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${FOCUS} ${
        active
          ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-500/20"
          : "border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-blue-50"
      }`}
    >
      {children}
    </button>
  );
}

export default function Preferences() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [prefs, setPrefs] = useState(DEFAULTS);

  useEffect(() => {
    const saved = localStorage.getItem("jobflow_preferences");
    if (!saved) return;
    try {
      setPrefs((prev) => ({ ...prev, ...JSON.parse(saved) }));
    } catch { /* corrupted — use defaults */ }
  }, []);

  const set = (name) => (e) => {
    const value = e.target.value;
    setPrefs((p) => ({ ...p, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const toggle = (field, item) => {
    setPrefs((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(item)
          ? list.filter((i) => i !== item)
          : [...list, item],
      };
    });
  };

  function validate() {
    const e = {};
    if (!prefs.roles.trim()) e.roles = "Add at least one job title.";
    if (!prefs.location.trim()) e.location = "Where do you want to work?";
    if (!prefs.categories.length) e.categories = "Pick at least one category.";
    if (prefs.expectedSalary && Number(prefs.expectedSalary) < 0) {
      e.expectedSalary = "Salary can't be negative.";
    }
    if (prefs.linkedin && !/^https?:\/\//i.test(prefs.linkedin)) {
      if (!/^[\w.-]+\.[a-z]{2,}/i.test(prefs.linkedin)) {
        e.linkedin = "Enter a valid URL.";
      }
    }
    return e;
  }

  function persist(skip = false) {
    if (skip) {
      localStorage.setItem("jobflow_preferences_skipped", "1");
      toast.message("You can finish your profile anytime from settings.");
      navigate("/jobs");
      return;
    }
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    const clean = {
      ...prefs,
      roles: prefs.roles.trim(),
      location: prefs.location.trim(),
      skills: prefs.skills.split(",").map((s) => s.trim()).filter(Boolean),
      linkedin: prefs.linkedin.trim()
        ? prefs.linkedin.startsWith("http")
          ? prefs.linkedin.trim()
          : `https://${prefs.linkedin.trim()}`
        : "",
      expectedSalary: prefs.expectedSalary ? Number(prefs.expectedSalary) : null,
      completedAt: new Date().toISOString(),
    };

    localStorage.setItem("jobflow_preferences", JSON.stringify(clean));
    localStorage.removeItem("jobflow_preferences_skipped");

    setTimeout(() => {
      setLoading(false);
      toast.success("Profile complete — here are your matches.");
      navigate("/jobs");
    }, 600);
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8 mt-16">
      <div className="mx-auto max-w-2xl">
        <div className="mb-10 text-center" data-aos="fade-up">
          <h1 className="mb-3 text-3xl font-bold text-gray-900">Build your profile</h1>
          <p className="text-gray-600">
            Tell us what you want once — we'll filter everything for you.
          </p>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); persist(false); }}
          noValidate
          data-aos="fade-up"
          data-aos-delay="100"
          className="space-y-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {/* Contact */}
          <div className="grid gap-6 md:grid-cols-2">
            <Field
              id="phone" label="Phone number" icon={Phone}
              name="phone" type="tel" value={prefs.phone}
              onChange={set("phone")} placeholder="+1 555 000 0000" autoComplete="tel"
            />
            <Field
              id="linkedin" label="LinkedIn URL" icon={Linkedin}
              name="linkedin" type="url" value={prefs.linkedin}
              onChange={set("linkedin")} placeholder="linkedin.com/in/yourname"
              error={errors.linkedin} autoComplete="url"
            />
          </div>

          <Field
            id="skills" label="Top skills" icon={User}
            name="skills" value={prefs.skills} onChange={set("skills")}
            placeholder="e.g. React, Node.js, Project Management"
            hint="Separate skills with commas."
          />

          <hr className="border-gray-100" />

          <Field
            id="roles" label="Job titles you're looking for" icon={Briefcase}
            name="roles" value={prefs.roles} onChange={set("roles")}
            placeholder="e.g. Frontend Developer, Product Manager"
            error={errors.roles} required
          />

          <div className="grid gap-6 md:grid-cols-2">
            <Field
              id="location" label="Preferred location" icon={MapPin}
              name="location" value={prefs.location} onChange={set("location")}
              placeholder="e.g. Berlin, Germany — or Remote"
              error={errors.location} required
            />
            <Field id="workStyle" label="Work style" icon={Globe}>
              <select
                id="workStyle" name="workStyle" value={prefs.workStyle}
                onChange={set("workStyle")}
                className={`w-full rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 transition-colors ${FOCUS}`}
              >
                {WORK_STYLES.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
              </select>
            </Field>
          </div>

          <Field
            id="expectedSalary" label="Expected salary" icon={DollarSign}
            error={errors.expectedSalary}
            hint="Leave blank if you'd rather not say."
          >
            <div className="flex gap-2">
              <select
                aria-label="Currency" name="salaryCurrency" value={prefs.salaryCurrency}
                onChange={set("salaryCurrency")}
                className={`rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 ${FOCUS}`}
              >
                {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input
                id="expectedSalary" name="expectedSalary" type="number" min="0"
                inputMode="numeric" value={prefs.expectedSalary}
                onChange={set("expectedSalary")} placeholder="e.g. 60000"
                aria-invalid={!!errors.expectedSalary}
                className={`w-full rounded-xl border border-gray-300 p-3 text-sm text-gray-900 placeholder-gray-400 ${FOCUS} ${
                  errors.expectedSalary ? "border-rose-300" : ""
                }`}
              />
              <select
                aria-label="Pay period" name="salaryPeriod" value={prefs.salaryPeriod}
                onChange={set("salaryPeriod")}
                className={`rounded-xl border border-gray-300 bg-white p-3 text-sm text-gray-900 ${FOCUS}`}
              >
                {PERIODS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
          </Field>

          <div data-aos="fade-up" data-aos-delay="50">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
              <CheckCircle2 className={`h-4 w-4 ${ACCENT}`} aria-hidden /> Job types
            </p>
            <div className="flex flex-wrap gap-2">
              {JOB_TYPES.map((type) => (
                <Chip key={type} active={prefs.jobTypes.includes(type)}
                      onClick={() => toggle("jobTypes", type)}>{type}</Chip>
              ))}
            </div>
          </div>

          <div data-aos="fade-up" data-aos-delay="50">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
              <CheckCircle2 className={`h-4 w-4 ${ACCENT}`} aria-hidden /> Categories
            </p>
            <div className="flex flex-wrap gap-2">
              {JOB_CATEGORIES.map((cat) => (
                <Chip key={cat} active={prefs.categories.includes(cat)}
                      onClick={() => toggle("categories", cat)}>{cat}</Chip>
              ))}
            </div>
            {errors.categories && (
              <p className="mt-2 text-xs font-medium text-rose-600">{errors.categories}</p>
            )}
          </div>

          <div className="space-y-3 border-t border-gray-100 pt-6" data-aos="fade-up">
            <button
              type="submit" disabled={loading}
              className={`flex w-full items-center justify-center gap-2 rounded-xl py-4 text-base font-bold text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-70 ${BTN_PRIMARY}`}
            >
              {loading ? (
                <><Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Saving…</>
              ) : (
                <>Complete profile <ArrowRight className="h-4 w-4" aria-hidden /></>
              )}
            </button>
            <button
              type="button" onClick={() => persist(true)} disabled={loading}
              className="w-full rounded-xl py-2.5 text-sm font-medium text-gray-500 transition hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2"
            >
              Skip for now — I'll browse jobs first
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}