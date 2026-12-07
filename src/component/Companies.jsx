import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { 
  Search, Building2, Briefcase, MapPin, ArrowRight, Loader2 
} from "lucide-react";

const API_BASE = "http://localhost:4000";
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";

// Helper to get real logos using Clearbit
function getCompanyLogo(name, website) {
  if (website) {
    try {
      const url = new URL(website);
      const domain = url.hostname.replace("www.", "");
      return `https://logo.clearbit.com/${domain}`;
    } catch { /* fall through */ }
  }
  const safeName = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `https://logo.clearbit.com/${safeName}.com`;
}

function Avatar({ name, website }) {
  const [broken, setBroken] = useState(false);
  const logoUrl = getCompanyLogo(name, website);

  if (logoUrl && !broken) {
    return (
      <img 
        src={logoUrl} 
        alt={`${name} logo`} 
        onError={() => setBroken(true)} 
        className="h-14 w-14 shrink-0 rounded-xl border border-violet-100 bg-white object-contain p-2 shadow-sm" 
      />
    );
  }
  
  const initials = name.split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join("");
  return (
    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 font-bold text-lg shadow-sm">
      {initials || "?"}
    </div>
  );
}

export default function Companies() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api/companies`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => {
        setCompanies(data.companies || []);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, []);

  // Filter by search query
  const filteredCompanies = useMemo(() => {
    if (!searchQuery) return companies;
    const q = searchQuery.toLowerCase();
    return companies.filter(c => c.name.toLowerCase().includes(q));
  }, [companies, searchQuery]);

  return (
    <div className="min-h-screen bg-[#FAF9FF] font-sans">
      
      {/* 🟣 HERO SECTION */}
      <section className="relative overflow-hidden border-b border-violet-100 bg-white pt-24 pb-16">
        {/* Background Blob */}
        <div className="absolute -top-40 -right-20 h-[400px] w-[400px] rounded-full bg-violet-200/40 blur-[100px] -z-10" />
        
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800 mb-6">
            <Building2 className="h-4 w-4" />
            Discover great places to work
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#11112B] mb-6">
            Find your next <br />
            <span className="bg-gradient-to-r from-violet-700 via-purple-600 to-fuchsia-500 bg-clip-text text-transparent">
              dream company
            </span>
          </h1>
          
          <p className="text-lg text-slate-600 max-w-2xl mx-auto mb-8">
            Browse verified companies hiring right now. See who they are, and find the role that fits you.
          </p>

          {/* Search */}
          <div className="max-w-xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-violet-500" />
            <input
              type="text"
              placeholder="Search companies (e.g., Stripe, GitLab, Paystack)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full rounded-2xl border border-violet-100 bg-white py-4 pl-12 pr-4 text-sm text-gray-900 shadow-lg shadow-violet-500/10 transition-all outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 ${FOCUS}`}
            />
          </div>
        </div>
      </section>

      {/* 🟣 COMPANIES GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-[#11112B]">
            {loading ? "Loading..." : `${filteredCompanies.length} Companies hiring`}
          </h2>
          <Link 
            to="/jobs" 
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 hover:text-violet-900 transition"
          >
            Browse all jobs <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <Loader2 className="h-10 w-10 animate-spin text-violet-600" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-center py-20 text-rose-600">
            Failed to load companies. Please try again.
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredCompanies.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-500">No companies found matching "{searchQuery}".</p>
          </div>
        )}

        {/* Real Results */}
        {!loading && !error && filteredCompanies.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((company) => (
              <Link
                key={company.id}
                to={`/jobs?company=${encodeURIComponent(company.name)}`}
                className="group flex flex-col rounded-2xl border border-violet-100 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-violet-300 hover:shadow-xl hover:shadow-violet-500/10"
              >
                <div className="flex items-start gap-4 mb-4">
                  <Avatar name={company.name} website={company.website} />
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-gray-900 group-hover:text-violet-700 transition-colors">
                      {company.name}
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Verified Company
                    </p>
                  </div>
                </div>

                <div className="mt-auto pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
                    <Briefcase className="h-4 w-4" />
                    {company.openPositions} open {company.openPositions === 1 ? "role" : "roles"}
                  </div>
                  <ArrowRight className="h-4 w-4 text-violet-400 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}