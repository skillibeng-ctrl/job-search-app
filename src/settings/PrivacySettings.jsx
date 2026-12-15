import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Shield, Eye, EyeOff, ShieldAlert, Trash2, Loader2, Lock } from "lucide-react";

const STORAGE_KEY = "jobflow_privacy";

const DEFAULT_SETTINGS = {
  profileVisibility: "employers", // public | employers | hidden
  resumeVisibility: "applied",    // all | applied | hidden
  shareData: true,
  blockedCompanies: [],
};

const VISIBILITY_OPTIONS = [
  { id: "public",    label: "Public",         desc: "Anyone can view your profile",   icon: Eye },
  { id: "employers", label: "Employers Only", desc: "Only verified employers",        icon: Shield },
  { id: "hidden",    label: "Hidden",         desc: "No one can see your profile",    icon: EyeOff },
];

const RESUME_OPTIONS = [
  { value: "all",     label: "Visible to all verified employers" },
  { value: "applied", label: "Only visible when I apply for a job" },
  { value: "hidden",  label: "Hidden completely" },
];

const FOCUS =
  "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

function parseCompanies(input) {
  return Array.from(
    new Set(
      input
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
}

export default function PrivacySettings() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(DEFAULT_SETTINGS);
  const [companiesInput, setCompaniesInput] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteInputRef = useRef(null);

  /* ---- hydrate from localStorage once ---- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = { ...DEFAULT_SETTINGS, ...parsed };
        // migrate old shape (blockedCompanies was a string)
        const blockedCompanies = Array.isArray(merged.blockedCompanies)
          ? merged.blockedCompanies
          : parseCompanies(String(merged.blockedCompanies || ""));
        setSettings({ ...merged, blockedCompanies });
        setSaved({ ...merged, blockedCompanies });
        setCompaniesInput(blockedCompanies.join(", "));
      }
    } catch {
      /* corrupted storage — keep defaults */
    }
    setHydrated(true);
  }, []);

  /* ---- focus the delete input when the confirm dialog opens ---- */
  useEffect(() => {
    if (showDeleteConfirm) deleteInputRef.current?.focus();
  }, [showDeleteConfirm]);

  const dirty =
    JSON.stringify({ ...settings, blockedCompanies: [...settings.blockedCompanies] }) !==
    JSON.stringify({ ...saved, blockedCompanies: [...saved.blockedCompanies] });

  const update = (patch) => setSettings((s) => ({ ...s, ...patch }));

  const handleToggle = (field) =>
    setSettings((s) => ({ ...s, [field]: !s[field] }));

  const handleSave = async () => {
    const blockedCompanies = parseCompanies(companiesInput);
    const next = { ...settings, blockedCompanies };

    setSaving(true);
    try {
      // TODO: replace with POST /api/users/me/privacy when backend is ready
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSettings(next);
      setSaved(next);
      toast.success("Privacy settings saved.");
    } catch {
      toast.error("Could not save settings. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = () => {
    if (confirmDelete.trim().toUpperCase() !== "DELETE") {
      toast.error('Type DELETE to confirm.');
      return;
    }
    setDeleting(true);
    // TODO: replace with DELETE /api/users/me
    setTimeout(() => {
      setDeleting(false);
      setShowDeleteConfirm(false);
      setConfirmDelete("");
      toast.error("Account deletion is not wired to the backend yet.");
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* ================= Privacy ================= */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-8">
        <h1 className="mb-1 flex items-center gap-2 text-2xl font-bold text-gray-900">
          <Shield className="h-6 w-6 text-blue-600" aria-hidden />
          Privacy Settings
        </h1>
        <p className="mb-8 text-gray-500">
          Control who can see your profile, resume, and personal data.
        </p>

        {/* Profile Visibility */}
        <fieldset className="mb-8">
          <legend className="mb-1 text-lg font-bold text-gray-900">
            Profile Visibility
          </legend>
          <p className="mb-4 text-sm text-gray-500">
            Choose who can view your profile and contact you.
          </p>

          <div
            role="radiogroup"
            aria-label="Profile visibility"
            className="grid gap-4 md:grid-cols-3"
          >
            {VISIBILITY_OPTIONS.map((option) => {
              const active = settings.profileVisibility === option.id;
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => update({ profileVisibility: option.id })}
                  className={`rounded-xl border p-4 text-left transition-all ${FOCUS} ${
                    active
                      ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
                      : "border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/40"
                  }`}
                >
                  <Icon
                    className={`mb-2 h-5 w-5 ${active ? "text-blue-600" : "text-gray-400"}`}
                    aria-hidden
                  />
                  <p className={`font-semibold ${active ? "text-blue-900" : "text-gray-900"}`}>
                    {option.label}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">{option.desc}</p>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Resume Visibility */}
        <div className="mb-8 border-t border-gray-100 pt-8">
          <label
            htmlFor="resume-visibility"
            className="mb-1 block text-lg font-bold text-gray-900"
          >
            Resume Visibility
          </label>
          <p className="mb-4 text-sm text-gray-500">
            Control who can search and download your uploaded resume.
          </p>

          <select
            id="resume-visibility"
            value={settings.resumeVisibility}
            onChange={(e) => update({ resumeVisibility: e.target.value })}
            className={`w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm ${FOCUS}`}
          >
            {RESUME_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {/* Blocked Companies */}
        <div className="mb-8 border-t border-gray-100 pt-8">
          <label
            htmlFor="blocked-companies"
            className="mb-1 block text-lg font-bold text-gray-900"
          >
            Blocked Companies
          </label>
          <p className="mb-4 text-sm text-gray-500">
            Hide your profile from specific companies (e.g. your current employer).
          </p>

          <input
            id="blocked-companies"
            type="text"
            placeholder="e.g. Acme Inc, Google"
            value={companiesInput}
            onChange={(e) => setCompaniesInput(e.target.value)}
            className={`w-full rounded-xl border border-gray-300 px-4 py-3 text-sm ${FOCUS}`}
          />
          {parseCompanies(companiesInput).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {parseCompanies(companiesInput).map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Separate names with commas. Saved as a list, not free text.
          </p>
        </div>

        {/* Data Sharing */}
        <div className="flex items-start justify-between gap-4 border-t border-gray-100 pt-8">
          <div>
            <label
              htmlFor="share-data"
              className="mb-1 block text-lg font-bold text-gray-900"
            >
              Data Sharing
            </label>
            <p className="text-sm text-gray-500">
              Allow JobFlow to share anonymous usage data to improve recommendations.
            </p>
          </div>
          <button
            id="share-data"
            type="button"
            role="switch"
            aria-checked={settings.shareData}
            aria-label="Toggle data sharing"
            onClick={() => handleToggle("shareData")}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
              settings.shareData ? "bg-blue-600" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                settings.shareData ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-8">
          <p className="text-sm text-gray-500" aria-live="polite">
            {dirty ? "You have unsaved changes" : hydrated ? "All changes saved" : ""}
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-8 py-3.5 font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>

      {/* ================= Danger Zone ================= */}
      <div className="rounded-2xl border border-rose-200 bg-white p-4 shadow-sm sm:p-8">
        <h2 className="mb-2 flex items-center gap-2 text-xl font-bold text-rose-600">
          <ShieldAlert className="h-6 w-6" aria-hidden />
          Danger Zone
        </h2>
        <p className="mb-6 text-gray-500">
          Once you delete your account, there is no going back. All your saved
          jobs, applications, and resume data will be permanently deleted.
        </p>

        {!showDeleteConfirm ? (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-6 py-3 font-bold text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <Trash2 className="h-5 w-5" aria-hidden />
            Delete Account
          </button>
        ) : (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="rounded-xl border border-rose-200 bg-rose-50 p-5"
          >
            <h3 id="delete-title" className="mb-2 flex items-center gap-2 font-bold text-rose-800">
              <Lock className="h-4 w-4" aria-hidden />
              This cannot be undone
            </h3>
            <p className="mb-4 text-sm text-rose-700">
              Type <strong>DELETE</strong> below to confirm. Your account, saved
              jobs, applications, and resume will be permanently removed.
            </p>
            <label htmlFor="delete-confirm" className="sr-only">
              Type DELETE to confirm
            </label>
            <input
              ref={deleteInputRef}
              id="delete-confirm"
              type="text"
              autoComplete="off"
              value={confirmDelete}
              onChange={(e) => setConfirmDelete(e.target.value)}
              placeholder="Type DELETE"
              className="mb-4 w-full rounded-xl border border-rose-300 bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || confirmDelete.trim().toUpperCase() !== "DELETE"}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {deleting ? "Deleting…" : "Permanently delete"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setConfirmDelete("");
                }}
                disabled={deleting}
                className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}