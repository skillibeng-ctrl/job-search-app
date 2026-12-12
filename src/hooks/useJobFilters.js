// src/hooks/useJobFilters.js
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { useMemo, useCallback } from "react";

export function useJobFilters() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const filters = useMemo(() => {
    const r = params.get("remote");
    return {
      q: params.get("q") || "",
      loc: params.get("loc") || "",
      // true | false | undefined (was always a boolean, so "on-site only" could never be expressed)
      remote: r === "true" ? true : r === "false" ? false : undefined,
      arrangement: params.get("arrangement") || "", // remote | hybrid | on-site
      jobType: params.get("jobType") || "",         // full-time | part-time | contract | internship
      seniority: params.get("seniority") || "",
      minSalary: params.get("minSalary") || "",
      postedWithin: params.get("postedWithin") || "",
      page: parseInt(params.get("page") || "1", 10),
      sort: params.get("sort") || "relevance",
    };
  }, [params]);

  const setFilters = useCallback((updates) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === "" || value == null) next.delete(key); // false is now a real value
      else next.set(key, String(value));
    });
    if (!("page" in updates)) next.set("page", "1");
    navigate(`${location.pathname}?${next.toString()}`, { replace: true });
  }, [params, navigate, location.pathname]);

  return { filters, setFilters };
}