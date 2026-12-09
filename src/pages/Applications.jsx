import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Trash2, Briefcase, Loader2, ArrowRight } from "lucide-react";

const API_BASE = "http://localhost:4000";

export default function Applications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  // 🔥 Fetch applications from the backend
  const loadApplications = () => {
    setLoading(true);
    fetch(`${API_BASE}/api/applications`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => {
        setApps(data.applications || []);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadApplications();
    // Listen for global updates (e.g. if user applies from JobDetail)
    window.addEventListener("jobsUpdated", loadApplications);
    return () => window.removeEventListener("jobsUpdated", loadApplications);
  }, []);

  // 🔥 Update status via PATCH
  const updateStatus = async (applicationId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/applications/${applicationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) throw new Error("Failed to update");
      
      // Update local state instantly
      setApps((prev) =>
        prev.map((app) =>
          app.application_id === applicationId ? { ...app, status: newStatus } : app
        )
      );
      toast.success("Status updated");
    } catch {
      toast.error("Couldn't update status");
    }
  };

  // 🔥 Delete application
  const removeApplication = async (applicationId) => {
    try {
      const res = await fetch(`${API_BASE}/api/applications/${applicationId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete");

      setApps((prev) => prev.filter((app) => app.application_id !== applicationId));
      window.dispatchEvent(new Event("jobsUpdated")); // Update NavBar badge
      toast("Application removed");
    } catch {
      toast.error("Couldn't remove application");
    }
  };

  // --- RENDER STATES ---
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9FF] flex items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-violet-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAF9FF] flex items-center justify-center text-center">
        <div>
          <p className="text-rose-600 font-medium mb-4">Failed to load applications. Please refresh.</p>
          <button onClick={loadApplications} className="text-violet-700 font-semibold hover:underline">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9FF] py-12 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        
        {/* Header */}
        <div className="mb-8 flex items-end justify-between border-b border-violet-100 pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-[#11112B]">My Applications</h1>
            <p className="mt-1 text-slate-500">Track your pipeline and never lose an opportunity.</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-full bg-violet-100 px-4 py-2 text-sm font-bold text-violet-800">
            <Briefcase className="h-4 w-4" />
            {apps.length} Total
          </div>
        </div>

        {/* Empty State */}
        {apps.length === 0 ? (
          <div className="rounded-3xl border border-violet-100 bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-violet-50 text-violet-600">
              <Briefcase className="h-8 w-8" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">No applications yet</h3>
            <p className="mt-2 text-slate-500 mb-8">When you apply for a job, it will show up here so you can track it.</p>
            <Link to="/jobs" className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-violet-700">
              Find a job <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {apps.map((app) => (
              <div key={app.application_id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm transition hover:shadow-md">
                
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-lg font-bold text-violet-700">
                    {app.company_name?.charAt(0) || "?"}
                  </div>
                  <div>
                    <Link to={`/jobs/${app.job_id}`} className="text-lg font-bold text-[#11112B] hover:text-violet-700 transition-colors">
                      {app.title}
                    </Link>
                    <p className="text-sm text-slate-500">{app.company_name} · {app.location}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app.application_id, e.target.value)}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold outline-none cursor-pointer ${
                      app.status === 'applied' ? 'border-blue-200 bg-blue-50 text-blue-700' :
                      app.status === 'interview' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                      app.status === 'offer' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' :
                      'border-gray-200 bg-gray-100 text-gray-600'
                    }`}
                  >
                    <option value="applied">Applied</option>
                    <option value="interview">Interviewing</option>
                    <option value="offer">Offer</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <button
                    onClick={() => removeApplication(app.application_id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Remove application"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}