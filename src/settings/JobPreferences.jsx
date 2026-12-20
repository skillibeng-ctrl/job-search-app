import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Banknote, Bell, Briefcase, Clock, Eye, Loader2, MapPin } from "lucide-react";
import TagInput from "../component/TagInput";
import {
  ALERTS, CURRENCIES, EMPLOYMENT_TYPES, EXPERIENCE, JOB_CATEGORIES, LOCATION_SUGGESTIONS,
  MAX_LOCATIONS, MAX_TITLES, NOTICE, TITLE_SUGGESTIONS, WORK_STYLES,
  completeness, formatDigits, loadPreferences, migrate, sameContent, savePreferences, summarize, timeAgo, validate,
} from "../lib/Preferences.js";

const FIELD_IDS = {
  titles: "pref-titles",
  locations: "pref-locations",
  workStyles: "pref-workStyles",
  jobTypes: "pref-jobTypes",
  salary: "pref-salary-min",
};

// 🔵 Blue primary — one token, change once across the app
const inputCls =
  "rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
const chipCls = (on) =>
  `rounded-xl border px-4 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
    on
      ? "border-blue-500 bg-blue-50 text-blue-700"
      : "border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:bg-blue-50/40"
  }`;

function Section({ title, description, children }) {
  return (
    <section className="grid gap-4 py-8 md:grid-cols-[14rem_1fr] md:gap-10">
      <div>
        <h2 className="text-sm font-bold text-gray-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>
      <div className="space-y-6">{children}</div>
    </section>
  );
}

function Label({ htmlFor, icon: Icon, children, hint }) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-gray-900"
    >
      {Icon && <Icon className="h-4 w-4 text-blue-600" aria-hidden="true" />}
      {children}
      {hint && <span className="font-normal text-gray-400">{hint}</span>}
    </label>
  );
}

const ErrorText = ({ id, children }) =>
  children ? (
    <p id={id} role="alert" className="mt-2 text-sm text-red-600">
      {children}
    </p>
  ) : null;

/** One choice from a list. Click the selected choice again to clear it when allowClear is set. */
function Segmented({ label, options, value, onChange, allowClear, cols = "grid-cols-2 sm:grid-cols-4" }) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-2 ${cols}`}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(allowClear && value === o.id ? "" : o.id)}
          className={`${chipCls(value === o.id)} text-center`}
        >
          {o.label}
          {o.hint && (
            <span className="mt-0.5 block text-xs font-normal opacity-70">{o.hint}</span>
          )}
        </button>
      ))}
    </div>
  );
}

function Switch({ id, checked, onChange, label, description }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-gray-900">
          {label}
        </label>
        {description && <p className="text-sm text-gray-500">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
          checked ? "bg-blue-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

export default function JobPreferences() {
  const [saved, setSaved] = useState(() => migrate({}));
  const [prefs, setPrefs] = useState(() => migrate({}));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState("server");
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const ctrl = new AbortController();
    let alive = true;
    loadPreferences(ctrl.signal)
      .then(({ prefs: p, source: s }) => {
        if (!alive) return;
        setSaved(p);
        setPrefs(p);
        setSource(s);
      })
      .catch(() => {
        // aborted on unmount, or network error — fall back to device copy silently
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      ctrl.abort();
    };
  }, []);

  const dirty = useMemo(() => !sameContent(prefs, saved), [prefs, saved]);

  // Warn before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // After a failed save, keep errors up to date as the person fixes them
  useEffect(() => {
    if (submitted) setErrors(validate(prefs));
  }, [prefs, submitted]);

  const set = (patch) => setPrefs((p) => ({ ...p, ...patch }));
  const toggle = (field, item) =>
    setPrefs((p) => ({
      ...p,
      [field]: p[field].includes(item)
        ? p[field].filter((x) => x !== item)
        : [...p[field], item],
    }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    const errs = validate(prefs);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      toast.error("Please fix the highlighted fields.");
      const el = document.getElementById(FIELD_IDS[first]);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.focus({ preventScroll: true });
      return;
    }
    setSaving(true);
    try {
      const { prefs: p, synced } = await savePreferences(prefs);
      setSaved(p);
      setPrefs(p);
      setSubmitted(false);
      setErrors({});
      if (synced) {
        setSource("server");
        toast.success("Preferences saved.");
      } else {
        setSource("device");
        toast.warning("Saved on this device only. We could not reach the server.");
      }
    } catch {
      toast.error("Could not save preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const discard = () => {
    setPrefs(saved);
    setSubmitted(false);
    setErrors({});
  };

  if (loading) {
    return (
      <div
        className="animate-pulse space-y-6 rounded-2xl border border-gray-200 bg-white p-8"
        aria-busy="true"
        aria-label="Loading your preferences"
      >
        <div className="h-7 w-48 rounded bg-gray-200" />
        <div className="h-4 w-80 max-w-full rounded bg-gray-100" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-xl bg-gray-100" />
        ))}
      </div>
    );
  }

  const percent = completeness(prefs);
  const summary = summarize(prefs);
  const symbol = CURRENCIES.find((c) => c.id === prefs.currency)?.symbol;
  const needsPlace = prefs.workStyles.some((w) => w !== "remote");

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-8">
      <header>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="mb-1 text-2xl font-bold text-gray-900">Job Preferences</h1>
            <p className="text-gray-500">
              Tell us what you want and we will match you with the right roles.
            </p>
          </div>
          <span className="text-sm font-semibold text-blue-700">{percent}% complete</span>
        </div>
        <div
          className="mt-4 h-2 overflow-hidden rounded-full bg-gray-100"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Profile completeness"
        >
          <div
            className="h-full rounded-full bg-blue-500 transition-all duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        {source === "device" && (
          <p className="mt-3 text-sm text-amber-700">
            Showing preferences saved on this device. We could not reach the server.
          </p>
        )}
        {summary && (
          <p className="mt-5 border-l-4 border-blue-500 py-1 pl-4 text-sm text-gray-700">
            <span className="font-semibold text-gray-900">We will look for: </span>
            {summary}
          </p>
        )}
      </header>

      <form onSubmit={handleSave} noValidate className="mt-2 divide-y divide-gray-100">
        <Section title="The role" description="What you do and how senior you are.">
          <div>
            <Label
              htmlFor="pref-titles"
              icon={Briefcase}
              hint={`(${prefs.titles.length}/${MAX_TITLES})`}
            >
              Desired job titles
            </Label>
            <TagInput
              id="pref-titles"
              values={prefs.titles}
              onChange={(titles) => set({ titles })}
              max={MAX_TITLES}
              suggestions={TITLE_SUGGESTIONS}
              placeholder="e.g. Frontend Developer"
              invalid={!!errors.titles}
              describedBy="err-titles"
            />
            <ErrorText id="err-titles">{errors.titles}</ErrorText>
            <p className="mt-2 text-xs text-gray-500">
              Press Enter or comma after each title.
            </p>
          </div>
          <div>
            <Label>Experience level</Label>
            <Segmented
              label="Experience level"
              options={EXPERIENCE}
              value={prefs.experience}
              onChange={(experience) => set({ experience })}
              allowClear
            />
          </div>
          <div>
            <Label hint={prefs.categories.length ? `(${prefs.categories.length} selected)` : ""}>
              Job categories
            </Label>
            <div className="flex flex-wrap gap-2">
              {JOB_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={prefs.categories.includes(cat)}
                  onClick={() => toggle("categories", cat)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    prefs.categories.includes(cat)
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </Section>

        <Section title="Where and how" description="Pick every arrangement you would accept.">
          <div
            id="pref-workStyles"
            tabIndex={-1}
            role="group"
            aria-label="Work arrangement"
            className="outline-none"
          >
            <Label>Work arrangement</Label>
            <div className="flex flex-wrap gap-2">
              {WORK_STYLES.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  aria-pressed={prefs.workStyles.includes(w.id)}
                  onClick={() => toggle("workStyles", w.id)}
                  className={`${chipCls(prefs.workStyles.includes(w.id))} flex-1 min-w-[7rem]`}
                >
                  {w.label}
                </button>
              ))}
            </div>
            <ErrorText id="err-workStyles">{errors.workStyles}</ErrorText>
          </div>
          <div>
            <Label
              htmlFor="pref-locations"
              icon={MapPin}
              hint={needsPlace ? "(required)" : "(optional)"}
            >
              Preferred locations
            </Label>
            <TagInput
              id="pref-locations"
              values={prefs.locations}
              onChange={(locations) => set({ locations })}
              max={MAX_LOCATIONS}
              suggestions={LOCATION_SUGGESTIONS}
              placeholder="e.g. Berlin, Germany"
              invalid={!!errors.locations}
              describedBy="err-locations"
            />
            <ErrorText id="err-locations">{errors.locations}</ErrorText>
          </div>
          <Switch
            id="pref-relocate"
            checked={prefs.openToRelocation}
            onChange={(openToRelocation) => set({ openToRelocation })}
            label="Open to relocation"
            description="Show me roles in other cities if the offer is right."
          />
        </Section>

        <Section
          title="Pay and contract"
          description="Only used to filter roles. You decide who can see it."
        >
          <div>
            <Label htmlFor="pref-salary-min" icon={Banknote}>
              Expected salary
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Currency"
                value={prefs.currency}
                onChange={(e) => set({ currency: e.target.value })}
                className={inputCls}
              >
                {CURRENCIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} ({c.symbol})
                  </option>
                ))}
              </select>
              <input
                id="pref-salary-min"
                inputMode="numeric"
                autoComplete="off"
                placeholder={`Min ${symbol}500,000`}
                aria-label="Minimum salary"
                value={formatDigits(prefs.salaryMin)}
                onChange={(e) =>
                  set({ salaryMin: e.target.value.replace(/\D/g, "").slice(0, 12) })
                }
                aria-invalid={!!errors.salary || undefined}
                aria-describedby="err-salary"
                className={`${inputCls} w-36 ${errors.salary ? "border-red-400" : ""}`}
              />
              <span className="text-sm text-gray-400">to</span>
              <input
                inputMode="numeric"
                autoComplete="off"
                placeholder="Max (optional)"
                aria-label="Maximum salary"
                value={formatDigits(prefs.salaryMax)}
                onChange={(e) =>
                  set({ salaryMax: e.target.value.replace(/\D/g, "").slice(0, 12) })
                }
                aria-invalid={!!errors.salary || undefined}
                aria-describedby="err-salary"
                className={`${inputCls} w-36 ${errors.salary ? "border-red-400" : ""}`}
              />
              <select
                aria-label="Pay period"
                value={prefs.salaryPeriod}
                onChange={(e) => set({ salaryPeriod: e.target.value })}
                className={inputCls}
              >
                <option value="month">per month</option>
                <option value="year">per year</option>
              </select>
            </div>
            <ErrorText id="err-salary">{errors.salary}</ErrorText>
          </div>
          <Switch
            id="pref-hide-salary"
            checked={prefs.hideSalary}
            onChange={(hideSalary) => set({ hideSalary })}
            label="Keep my salary private"
            description="We still use it to match you. Employers never see it."
          />
          <div
            id="pref-jobTypes"
            tabIndex={-1}
            role="group"
            aria-label="Employment type"
            className="outline-none"
          >
            <Label icon={Clock}>Employment type</Label>
            <div className="flex flex-wrap gap-2">
              {EMPLOYMENT_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={prefs.jobTypes.includes(t.id)}
                  onClick={() => toggle("jobTypes", t.id)}
                  className={chipCls(prefs.jobTypes.includes(t.id))}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <ErrorText id="err-jobTypes">{errors.jobTypes}</ErrorText>
          </div>
        </Section>

        <Section title="Availability" description="How soon you could start a new job.">
          <Segmented
            label="Notice period"
            options={NOTICE}
            value={prefs.notice}
            onChange={(notice) => set({ notice })}
            allowClear
          />
        </Section>

        <Section title="Alerts and privacy" description="Control how we reach you and who finds you.">
          <div>
            <Label icon={Bell}>Email job alerts</Label>
            <Segmented
              label="Email job alerts"
              options={ALERTS}
              value={prefs.alerts}
              onChange={(alerts) => set({ alerts })}
              cols="grid-cols-3 max-w-sm"
            />
          </div>
          <Switch
            id="pref-discoverable"
            checked={prefs.discoverable}
            onChange={(discoverable) => set({ discoverable })}
            label="Let recruiters find me"
            description="Companies can see your profile and contact you about matching roles."
          />
        </Section>

        <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-gray-100 bg-white/90 px-4 py-4 backdrop-blur sm:-mx-8 sm:-mb-8 sm:px-8">
          <p className="flex items-center gap-2 text-sm text-gray-500" aria-live="polite">
            <Eye className="hidden h-4 w-4 sm:block" aria-hidden="true" />
            {dirty
              ? "You have unsaved changes"
              : saved.updatedAt
              ? `All changes saved · ${timeAgo(saved.updatedAt)}`
              : "Nothing saved yet"}
          </p>
          <div className="flex gap-2">
            {dirty && !saving && (
              <button
                type="button"
                onClick={discard}
                className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Discard
              </button>
            )}
            <button
              type="submit"
              disabled={!dirty || saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {saving ? "Saving…" : "Save preferences"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}