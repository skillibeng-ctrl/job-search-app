import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MOCK_JOBS } from "../data/Jobs.js";
import JobCard from "../component/JobCard";
import { JobCardSkeleton } from "../component/states.jsx";
import { toast } from "sonner";
import { Bookmark, ArrowRight, Trash2 } from "lucide-react";

const FOCUS =
  "focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";

function readSavedIds() {
  const savedIds = JSON.parse(localStorage.getItem("savedJobs") || "[]");
  if (!Array.isArray(savedIds)) throw new Error("Saved jobs data must be a list.");
  return [...new Set(savedIds
    .filter((id) => typeof id === "string" || typeof id === "number")
    .map(String))];
}

// 🔥 BACKEND READY:
// Replace this with: const res = await fetch('/api/saved-jobs', { credentials: 'include' });
async function fetchSavedJobs() {
  await new Promise((resolve) => setTimeout(resolve, 400));
  const jobsById = new Map(MOCK_JOBS.map((job) => [String(job.id), job]));
  return readSavedIds()
    .reverse()
    .map((id) => jobsById.get(id))
    .filter(Boolean);
}

export default function SavedJobs() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState("recent"); // recent | salary
  const [error, setError] = useState("");

  const loadSavedJobs = useCallback(() => {
    fetchSavedJobs().then((data) => {
      setJobs(data);
      setError("");
      setLoading(false);
    }).catch((loadError) => {
      console.error("Could not load saved jobs.", loadError);
      setError("Saved jobs couldn't be loaded. Check your browser storage and try again.");
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadSavedJobs();
    const handleUpdate = () => loadSavedJobs();
    window.addEventListener("jobsUpdated", handleUpdate);
    return () => window.removeEventListener("jobsUpdated", handleUpdate);
  }, [loadSavedJobs]);

  const sortedJobs = useMemo(() => {
    return [...jobs].sort((a, b) => {
      if (sortBy === "salary") {
        return (b.salary_max ?? 0) - (a.salary_max ?? 0);
      }
      return 0; // Default: order they were saved
    });
  }, [jobs, sortBy]);

  const removeSave = (id) => {
    try {
      const next = readSavedIds().filter((savedId) => savedId !== String(id));
      localStorage.setItem("savedJobs", JSON.stringify(next));
      setJobs((prev) => prev.filter((job) => String(job.id) !== String(id)));
      window.dispatchEvent(new Event("jobsUpdated"));
      toast("Job removed from saved");
    } catch (error) {
      console.error("Could not remove saved job.", error);
      toast.error("Couldn't remove this job. Please check your browser storage.");
    }
  };

  const clearAll = () => {
    try {
      localStorage.setItem("savedJobs", JSON.stringify([]));
      setJobs([]);
      window.dispatchEvent(new Event("jobsUpdated"));
      toast.success("All saved jobs cleared");
    } catch (error) {
      console.error("Could not clear saved jobs.", error);
      toast.error("Couldn't clear saved jobs. Please check your browser storage.");
    }
  };

  return (
    <div className="mx-auto mt-16 min-h-[70vh] max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-gray-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Saved Jobs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Keep track of roles you want to apply for later.
          </p>
        </div>

        {!loading && jobs.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-gray-500">
              {jobs.length} {jobs.length === 1 ? "job" : "jobs"}
            </span>

            {/* Sort dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort saved jobs"
              className={`rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 ${FOCUS}`}
            >
              <option value="recent">Recently Saved</option>
              <option value="salary">Highest Salary</option>
            </select>

            <button
              type="button"
              onClick={clearAll}
              className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 ${FOCUS}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Clear all
            </button>
          </div>
        )}
      </div>

      {/* Loading State */}
      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={loadSavedJobs} className="font-semibold underline">Try again</button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && jobs.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/50 p-12 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
            <Bookmark className="h-8 w-8 text-blue-600" aria-hidden />
          </div>
          <h3 className="text-xl font-bold text-gray-900">No saved jobs yet</h3>
          <p className="mt-2 max-w-sm text-sm text-gray-600">
            When you see a job you like, click the bookmark icon to save it for
            later. It will show up right here.
          </p>
          <Link
            to="/jobs"
            className={`mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 ${FOCUS}`}
          >
            Browse jobs <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      )}

      {/* Saved list */}
      {!loading && !error && jobs.length > 0 && (
        <div className="space-y-3">
          {sortedJobs.map((job) => (
            <JobCard key={job.id} job={job} saved={true} onSave={removeSave} />
          ))}
        </div>
      )}
    </div>
  );
}