import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext"; // adjust path to match where AuthContext lives
import { Loader2 } from "lucide-react";

export default function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // 1. Wait for AuthContext to finish checking /api/me before redirecting
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2 text-sm font-medium text-[#4B5068]">
          <Loader2 className="h-5 w-5 animate-spin text-[#6845F5]" aria-hidden />
          Checking your session…
        </div>
      </div>
    );
  }

  // 2. Not logged in -> go to signin and remember where they wanted to go
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/signin?next=${next}`} state={{ from: location }} replace />;
  }

  // 3. Logged in, but wrong role
  if (allowedRole && user.role !== allowedRole) {
    const fallback = user.role === "employer" ? "/employer" : "/jobs";
    return <Navigate to={fallback} replace />;
  }

  // 4. Passed checks
  return <Outlet />;
}