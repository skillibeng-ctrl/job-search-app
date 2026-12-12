import { SearchX, AlertCircle, RefreshCw, Sparkles } from "lucide-react";

/* ========================================================= */
/* 1. LOADING SKELETON                                       */
/* ========================================================= */
export function JobCardSkeleton() {
  return (
    <div className="animate-pulse border-b border-violet-50 bg-white p-5" role="status" aria-label="Loading job...">
      <div className="flex gap-4">
        {/* Company Logo Placeholder */}
        <div className="h-12 w-12 shrink-0 rounded-xl bg-violet-50" />
        
        {/* Text Content Placeholder */}
        <div className="flex-1 space-y-3 py-1">
          <div className="flex justify-between">
            <div className="h-5 w-1/2 rounded-md bg-violet-100/80" />
            <div className="h-4 w-12 rounded-md bg-violet-50" />
          </div>
          <div className="h-4 w-1/3 rounded-md bg-violet-50" />
          
          {/* Tag Placeholders */}
          <div className="flex gap-2 pt-2">
            <div className="h-6 w-16 rounded-full bg-violet-50" />
            <div className="h-6 w-20 rounded-full bg-violet-50" />
            <div className="ml-auto h-6 w-24 rounded-md bg-violet-50" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========================================================= */
/* 2. EMPTY STATE                                            */
/* ========================================================= */
export function EmptyState({ filters, setFilters }) {
  const hint = filters.minSalary
    ? "Try removing the salary floor — it may be excluding roles that pay slightly less."
    : filters.postedWithin
    ? "Try widening the date range. New jobs are added every day."
    : "Try a broader keyword, a different location, or clearing all filters.";

  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-violet-100 bg-white px-6 py-16 text-center shadow-sm">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50 text-violet-600 shadow-inner">
        <SearchX className="h-10 w-10" />
      </div>
      
      <h3 className="text-2xl font-extrabold tracking-tight text-[#11112B]">No jobs match your search</h3>
      <p className="mt-3 max-w-md text-base text-slate-500 leading-relaxed">
        {hint}
      </p>
      
      {hasActiveFilters ? (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {filters.minSalary && (
            <button 
              onClick={() => setFilters({ minSalary: "" })} 
              className="rounded-xl bg-[#11112B] px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-black"
            >
              Remove salary filter
            </button>
          )}
          <button
            onClick={() => setFilters({ q: "", loc: "", remote: "", seniority: "", minSalary: "", postedWithin: "" })}
            className="rounded-xl border border-violet-200 bg-white px-6 py-3 text-sm font-semibold text-violet-700 transition hover:-translate-y-0.5 hover:bg-violet-50"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="mt-8 flex items-center gap-2 rounded-full border border-violet-100 bg-violet-50/50 px-4 py-2 text-sm font-medium text-violet-700">
          <Sparkles className="h-4 w-4" />
          Check back later, we add new roles every day!
        </div>
      )}
    </div>
  );
}

/* ========================================================= */
/* 3. ERROR STATE                                            */
/* ========================================================= */
export function ErrorState({ onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-100 bg-white px-6 py-16 text-center shadow-sm">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-50 text-rose-500 shadow-inner">
        <AlertCircle className="h-10 w-10" />
      </div>
      
      <h3 className="text-2xl font-extrabold tracking-tight text-[#11112B]">Couldn't load jobs</h3>
      <p className="mt-3 max-w-md text-base text-slate-500 leading-relaxed">
        This is usually temporary. Check your internet connection and try again. Your filters are still saved.
      </p>
      
      <button 
        onClick={onRetry} 
        className="mt-8 flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-500/25 transition hover:-translate-y-0.5 hover:shadow-xl"
      >
        <RefreshCw className="h-4 w-4" />
        Try again
      </button>
    </div>
  );
}