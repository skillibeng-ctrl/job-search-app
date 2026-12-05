import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, MapPin, Briefcase, Clock, ExternalLink, ShieldAlert, Loader2
} from "lucide-react";
import { toast } from "sonner";

const API_BASE = "http://localhost:4000";

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = Math.floor(diff / 3.6e6);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// 🔥 GLOBAL CURRENCY FORMATTER
function formatSalary(job) {
  if (!job.salary_disclosed || job.salary_min == null) {
    return "Salary not disclosed";
  }
  const symbols = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", CAD: "CA$", AUD: "A$" };
  const symbol = symbols[job.salary_currency] || job.salary_currency;

  const fmt = (n) => {
    if (job.salary_currency === "NGN") return `${symbol}${(n / 1e6).toFixed(1)}M`;
    if (n >= 1000) return `${symbol}${(n / 1000).toFixed(0)}k`;
    return `${symbol}${n}`;
  };
  return `${fmt(job.salary_min)} – ${fmt(job.salary_max)}`;
}

export default function JobDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
    fetch(`${API_BASE}/api/jobs/${id}`)
      .then((res) => {
        if (!res.ok) throw new Error("Job not found");
        return res.json();
      })
      .then((data) => {
        setJob(data.job);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [id]);

  const handleApply = () => {
    const storedUser = localStorage.getItem("jobflow_user");
    if (!storedUser) {
      toast.error("Please sign in to apply for this job.");
      navigate(`/signin?next=${encodeURIComponent(`/jobs/${id}`)}`);
      return;
    }

    try {
      const applied = JSON.parse(localStorage.getItem("appliedJobs") || "[]");
      const alreadyApplied = applied.some((a) => a.jobId === job.id);

      if (!alreadyApplied) {
        const next = [...applied, { jobId: job.id, status: "applied", date: new Date().toISOString() }];
        localStorage.setItem("appliedJobs", JSON.stringify(next));
        window.dispatchEvent(new Event("jobsUpdated"));
      }

      if (job.apply_url) {
        window.open(job.apply_url, "_blank", "noopener,noreferrer");
        toast.success(alreadyApplied ? "Opening link..." : "Application tracked!");
      } else {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(job.company_name + " careers")}`, "_blank");
        toast.success("Redirecting to company careers page.");
      }
    } catch (err) {
      toast.error("Something went wrong.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-600 mx-auto mb-4" />
          <p className="text-gray-500 font-medium">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center mt-16">
        <h1 className="text-2xl font-bold text-gray-900">Job not found</h1>
        <p className="mt-2 text-gray-500">This job may have been filled or removed.</p>
        <button onClick={() => navigate("/jobs")} className="mt-6 rounded-lg bg-gray-900 px-4 py-2 text-white hover:bg-black transition">
          Back to jobs
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Top Bar */}
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition">
            <ArrowLeft className="h-4 w-4" /> Back to search
          </button>
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        {/* Header Card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gray-900 text-2xl font-bold text-white">
                {job.company_name?.slice(0, 1) || "?"}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{job.title}</h1>
                <p className="mt-1 text-lg text-gray-600">{job.company_name}</p>
              </div>
            </div>

            <button onClick={handleApply} className="hidden items-center justify-center gap-2 rounded-xl bg-emerald-500 px-8 py-3 font-semibold text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-600 transition sm:flex">
              Apply now <ExternalLink className="h-4 w-4" />
            </button>
          </div>

          {/* Job Information */}
          <div className="mt-6 flex flex-wrap gap-4 border-t border-gray-100 pt-6 text-sm text-gray-600">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-gray-400" /> {job.location || "Remote"}
            </span>
            <span className="flex items-center gap-1.5 capitalize">
              <Briefcase className="h-4 w-4 text-gray-400" /> {job.job_type || "Full-time"}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-gray-400" /> Posted {timeAgo(job.posted_at)}
            </span>
          </div>

          {/* Salary and Tags */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
              {formatSalary(job)}
            </span>
            <span className="rounded-lg bg-gray-100 px-3 py-1 text-sm font-medium capitalize text-gray-700">
              {job.experience_level} level
            </span>
            {job.remote && (
              <span className="rounded-lg bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">Remote</span>
            )}
          </div>
        </div>

        {/* Job Description */}
        <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">About the role</h2>
          
          {/* 🔥 SMART DESCRIPTION RENDERER */}
          <div className="prose prose-sm sm:prose max-w-none text-gray-700 leading-relaxed">
            {(job.description || "No detailed description provided for this role.")
              .split(/(?=Responsibilities|Requirements|Qualifications|Benefits|About you|What you'll do|Who you are)/gi)
              .map((section, index) => {
                const titleMatch = section.match(/^(Responsibilities|Requirements|Qualifications|Benefits|About you|What you'll do|Who you are)/i);
                if (titleMatch) {
                  const title = titleMatch[0];
                  const content = section.replace(title, "").trim();
                  return (
                    <div key={index} className="mb-6">
                      <h3 className="text-md font-bold text-gray-900 mb-2 capitalize">{title}</h3>
                      <p className="whitespace-pre-wrap">{content}</p>
                    </div>
                  );
                }
                return <p key={index} className="whitespace-pre-wrap mb-4">{section}</p>;
              })}
          </div>
        </div>

        {/* Scam Warning */}
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-900">Protect yourself from scams</p>
            <p className="mt-1 text-xs text-amber-700">Never send money, pay a fee, or share bank details to get a job.</p>
          </div>
        </div>
      </main>

      {/* Mobile Sticky Apply Button */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] sm:hidden z-50">
        <button onClick={handleApply} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 font-semibold text-white hover:bg-emerald-600 transition">
          Apply for this job <ExternalLink className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}