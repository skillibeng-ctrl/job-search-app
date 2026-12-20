import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Trash2, Briefcase, Loader2, ArrowRight, MapPin, Check, X } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_URL || "";
const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

const STATUSES = [
  { id: "applied", label: "Applied", pill: "border-[#D9D0FF] bg-[#F1EDFF] text-[#4A2FC4]" },
  { id: "interview", label: "Interviewing", pill: "border-[#FFE2A8] bg-[#FFF8E8] text-[#8A5A10]" },
  { id: "offer", label: "Offer", pill: "border-[#BDEBDA] bg-[#E3F7F0] text-[#0E7E5E]" },
  { id: "rejected", label: "Rejected", pill: "border-[#E8EAF3] bg-[#F1F2F7] text-[#777D91]" },
];
const statusOf = (id) => STATUSES.find((s) => s.id === id) || STATUSES[0];

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include", ...options });
  if (res.status === 401) {
    const err = new Error("unauthorized");
    err.code = 401;
    throw err;
  }
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

export default function Applications() {
  const navigate = useNavigate();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true); // first load only
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState("all");
  const [confirmId, setConfirmId] = useState(null);

  const signIn = useCallback(() => {
    toast.error("Please sign in to see your applications.");
    navigate(`/signin?next=${encodeURIComponent("/applications")}`);
  }, [navigate]);

  const load = useCallback(
    async ({ initial = false } = {}) => {
      if (initial) { setLoading(true); setError(false); }
      try {
        const data = await api("/api/applications");
        setApps(data.applications || []);
        setError(false);
      } catch (e) {
        if (e.code === 401) return signIn();
        if (initial) setError(true); // background refreshes fail quietly
      } finally {
        if (initial) setLoading(false);
      }
    },
    [signIn]
  );

  useEffect(() => {
    document.title = "My applications | JobFlow";
    if (!localStorage.getItem("jobflow_user")) return signIn();
    load({ initial: true });
    const refresh = () => load();
    window.addEventListener("jobsUpdated", refresh);
    return () => window.removeEventListener("jobsUpdated", refresh);
  }, [load, signIn]);

  const updateStatus = async (id, status) => {
    const before = apps;
    setApps((prev) => prev.map((a) => (a.application_id === id ? { ...a, status } : a)));
    try {
      await api(`/api/applications/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      toast.success(`Moved to ${statusOf(status).label}`);
    } catch {
      setApps(before);
      toast.error("Couldn’t update status. Please try again.");
    }
  };

  const remove = async (id) => {
    const before = apps;
    setConfirmId(null);
    setApps((prev) => prev.filter((a) => a.application_id !== id));
    try {
      await api(`/api/applications/${id}`, { method: "DELETE" });
      window.dispatchEvent(new Event("jobsUpdated"));
      toast("Application removed");
    } catch {
      setApps(before);
      toast.error("Couldn’t remove application. Please try again.");
    }
  };

  const counts = useMemo(() => {
    const c = { all: apps.length };
    STATUSES.forEach((s) => (c[s.id] = apps.filter((a) => (a.status || "applied") === s.id).length));
    return c;
  }, [apps]);

  const visible = filter === "all" ? apps : apps.filter((a) => (a.status || "applied") === filter);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FC]" style={FONT} role="status" aria-label="Loading applications">
        <Loader2 className="h-10 w-10 animate-spin text-[#6845F5]" aria-hidden />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FC] px-4 text-center" style={FONT}>
        <div>
          <p className="font-bold text-[#171A2E]">We couldn’t load your applications.</p>
          <p className="mt-1 text-sm text-[#777D91]">Check your connection and try again.</p>
          <button onClick={() => load({ initial: true })} className={`mt-5 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white hover:bg-[#5936E0] ${FOCUS}`}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const tiles = [{ id: "all", label: "All" }, ...STATUSES];

  return (
    <main id="main" className="min-h-screen bg-[#F7F8FC] pb-16 pt-10 text-[#171A2E]" style={FONT}>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#10152E] sm:text-4xl">My applications</h1>
          <p className="mt-2 text-[#777D91]">Track every role you’ve applied to and update its status as things move.</p>
        </header>

        <div role="radiogroup" aria-label="Filter by status" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {tiles.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setFilter(t.id)}
                className={`rounded-2xl border p-4 text-left transition ${FOCUS} ${active ? "border-[#6845F5] bg-[#6845F5] text-white shadow-[0_10px_24px_-12px_rgba(104,69,245,.7)]" : "border-[#E8EAF3] bg-white hover:border-[#D3C9FF]"}`}
              >
                <span className="block text-2xl font-extrabold">{counts[t.id]}</span>
                <span className={`text-sm font-semibold ${active ? "text-white/85" : "text-[#777D91]"}`}>{t.label}</span>
              </button>
            );
          })}
        </div>

        {apps.length === 0 ? (
          <div className="rounded-3xl border border-[#E8EAF3] bg-white p-12 text-center shadow-[0_1px_2px_rgba(16,21,46,.04)]">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#F1EDFF] text-[#6845F5]">
              <Briefcase className="h-8 w-8" aria-hidden />
            </div>
            <h2 className="text-xl font-extrabold">No applications yet</h2>
            <p className="mb-8 mt-2 text-[#777D91]">When you apply for a job, it shows up here so you can track it.</p>
            <Link to="/jobs" className={`inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] hover:bg-[#5936E0] ${FOCUS}`}>
              Find jobs <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D3C9FF] bg-white p-10 text-center">
            <p className="font-bold">No {statusOf(filter).label.toLowerCase()} applications</p>
            <button onClick={() => setFilter("all")} className={`mt-3 rounded text-sm font-semibold text-[#6845F5] hover:underline ${FOCUS}`}>Show all</button>
          </div>
        ) : (
          <ul className="space-y-4">
            {visible.map((app) => {
              const st = statusOf(app.status);
              const confirming = confirmId === app.application_id;
              return (
                <li key={app.application_id} className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E8EAF3] bg-white p-5 shadow-[0_1px_2px_rgba(16,21,46,.04)] transition hover:border-[#D3C9FF] sm:flex-row sm:items-center">
                  <div className="flex min-w-0 items-center gap-4">
                    <div aria-hidden className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#EFEAFF] text-lg font-extrabold text-[#4A2FC4]">
                      {app.company_name?.charAt(0)?.toUpperCase() || "?"}
                    </div>
                    <div className="min-w-0">
                      <Link to={`/jobs/${app.job_id}`} className={`block truncate rounded text-lg font-bold text-[#171A2E] transition-colors hover:text-[#6845F5] ${FOCUS}`}>
                        {app.title}
                      </Link>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-[#777D91]">
                        <span className="font-medium text-[#4B5068]">{app.company_name}</span>
                        {app.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{app.location}</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={app.status || "applied"}
                      onChange={(e) => updateStatus(app.application_id, e.target.value)}
                      aria-label={`Status for ${app.title} at ${app.company_name}`}
                      className={`cursor-pointer rounded-xl border px-3 py-2.5 text-sm font-bold ${FOCUS} ${st.pill}`}
                    >
                      {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>

                    {confirming ? (
                      <div className="flex items-center gap-1" role="group" aria-label="Confirm removal">
                        <button onClick={() => remove(app.application_id)} aria-label="Confirm remove application" className={`flex h-10 items-center gap-1 rounded-xl bg-[#E5484D] px-3 text-sm font-bold text-white hover:bg-[#CF3A3F] ${FOCUS}`}>
                          <Check className="h-4 w-4" aria-hidden />Remove
                        </button>
                        <button onClick={() => setConfirmId(null)} aria-label="Cancel" className={`flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8EAF3] text-[#777D91] hover:bg-[#F7F8FC] ${FOCUS}`}>
                          <X className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmId(app.application_id)}
                        aria-label={`Remove application for ${app.title}`}
                        className={`flex h-10 w-10 items-center justify-center rounded-xl text-[#9AA0B6] transition hover:bg-[#FDECEC] hover:text-[#E5484D] ${FOCUS}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </main>
  );
}