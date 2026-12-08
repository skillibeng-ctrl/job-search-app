import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  ArrowRight, BookOpen, Bookmark, BookmarkCheck, Briefcase, CheckCircle2, CheckSquare, Clock, Download,
  ExternalLink, Eye, FileText, Filter, GraduationCap, RotateCcw, Search, Share2, Sparkles, Star, ThumbsUp,
  TrendingUp, Users, Video, X,
} from "lucide-react";

/* =====================================================================
   BACKEND CONTRACT (what your API needs to return when you're ready)

   GET    /api/resources                -> { resources: Resource[] }
   PUT    /api/resources/:id/bookmark   (DELETE to remove)
   PUT    /api/resources/:id/like       (DELETE to remove)
   POST   /api/resources/:id/view

   Resource = {
     id, slug?, title, description, category, type, readTime, tags: string[],
     views, likes, featured, difficulty, lastUpdated (ISO date),
     downloadUrl?, externalUrl?, progress? (0-100, per user)
   }
   ===================================================================== */

/* ============================= api layer ============================= */

const USE_MOCK = true;   // flip to false when your endpoints exist
const API_BASE = "";     // e.g. "https://api.yoursite.com"

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, { credentials: "include", ...options });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.status === 204 ? null : res.json();
}

const api = {
  async list({ signal } = {}) {
    if (USE_MOCK) {
      await new Promise((r) => setTimeout(r, 500));
      return MOCK_RESOURCES;
    }
    const data = await request("/api/resources", { signal });
    return data.resources;
  },
  async setBookmark(id, on) {
    if (!USE_MOCK) await request(`/api/resources/${id}/bookmark`, { method: on ? "PUT" : "DELETE" });
  },
  async setLike(id, on) {
    if (!USE_MOCK) await request(`/api/resources/${id}/like`, { method: on ? "PUT" : "DELETE" });
  },
  async trackView(id) {
    if (!USE_MOCK) await request(`/api/resources/${id}/view`, { method: "POST" });
  },
};

/* ============================= mock data ============================= */

// SAMPLE DATA ONLY. Delete once USE_MOCK is false.
const MOCK_RESOURCES = [
  { id: 1, title: "Complete Guide to Writing a Winning Resume", description: "Learn how to craft a resume that gets you noticed by recruiters and hiring managers in 2026 with ATS optimization tips.", category: "Resume Tips", type: "guide", readTime: "10 min", tags: ["ATS", "Formatting", "Keywords"], views: 1243, likes: 89, featured: true, difficulty: "Beginner", lastUpdated: "2026-02-15", downloadUrl: "/templates/resume-template.pdf", progress: 75 },
  { id: 2, title: "Mastering the Technical Interview", description: "Comprehensive guide covering algorithms, system design, and behavioural questions for tech interviews.", category: "Interview Prep", type: "course", readTime: "2 hours", tags: ["Algorithms", "System Design", "Behavioural"], views: 2876, likes: 156, featured: true, difficulty: "Advanced", lastUpdated: "2026-03-20", externalUrl: "https://example.com/masterclass", progress: 30 },
  { id: 3, title: "2026 Salary Negotiation Tactics", description: "Expert strategies to negotiate better compensation packages and understand your market value.", category: "Salary Insights", type: "guide", readTime: "8 min", tags: ["Negotiation", "Compensation", "Market Research"], views: 1987, likes: 102, featured: false, difficulty: "Intermediate", lastUpdated: "2026-04-10" },
  { id: 4, title: "Career Change Roadmap", description: "Step-by-step guide for successfully transitioning to a new career path with confidence.", category: "Career Guides", type: "guide", readTime: "15 min", tags: ["Transition", "Planning", "Networking"], views: 1543, likes: 78, featured: false, difficulty: "Intermediate", lastUpdated: "2026-04-05" },
  { id: 5, title: "LinkedIn Profile Optimisation Checklist", description: "Transform your LinkedIn profile to attract recruiters and expand your professional network.", category: "Career Guides", type: "checklist", readTime: "6 min", tags: ["LinkedIn", "Networking", "Profile"], views: 3245, likes: 201, featured: true, difficulty: "Beginner", lastUpdated: "2026-04-18", downloadUrl: "/templates/linkedin-checklist.pdf" },
  { id: 6, title: "Top In-Demand Skills for 2026", description: "Discover the most valuable skills employers are looking for and how to develop them.", category: "Skills Development", type: "report", readTime: "12 min", tags: ["Skills", "Trends", "Learning"], views: 2765, likes: 145, featured: false, difficulty: "Beginner", lastUpdated: "2026-01-12", downloadUrl: "/reports/skills-2026.pdf" },
  { id: 7, title: "Behavioural Interview Question Bank", description: "Comprehensive list of 50+ behavioural questions with model answers and STAR method examples.", category: "Interview Prep", type: "template", readTime: "20 min", tags: ["STAR Method", "Examples", "Preparation"], views: 1876, likes: 94, featured: false, difficulty: "Intermediate", lastUpdated: "2026-05-08", downloadUrl: "/templates/behavioural-questions.pdf" },
  { id: 8, title: "Remote Work Success Guide", description: "Best practices for thriving in remote roles and building visibility in virtual teams.", category: "Career Guides", type: "guide", readTime: "14 min", tags: ["Remote Work", "Productivity", "Communication"], views: 2134, likes: 112, featured: false, difficulty: "Beginner", lastUpdated: "2026-05-14" },
];

/* ============================= presentation maps ============================= */

const TYPE_ICON = { guide: FileText, course: Video, video: Video, checklist: CheckSquare, report: TrendingUp, template: FileText };
const TYPE_LABEL = { guide: "Guide", course: "Course", video: "Video", checklist: "Checklist", report: "Report", template: "Template" };

const CATEGORY_STYLE = {
  "Resume Tips": { icon: FileText, gradient: "from-violet-600 to-indigo-600" },
  "Interview Prep": { icon: Users, gradient: "from-indigo-600 to-blue-600" },
  "Salary Insights": { icon: TrendingUp, gradient: "from-fuchsia-600 to-purple-600" },
  "Career Guides": { icon: Briefcase, gradient: "from-sky-500 to-indigo-600" },
  "Skills Development": { icon: GraduationCap, gradient: "from-pink-500 to-violet-600" },
};
const DEFAULT_STYLE = { icon: BookOpen, gradient: "from-slate-600 to-slate-800" };

const DIFFICULTY_STYLE = {
  Beginner: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Intermediate: "bg-amber-50 text-amber-800 border-amber-200",
  Advanced: "bg-rose-50 text-rose-700 border-rose-200",
};

// Old links such as /resources?tab=resume-templates still land somewhere sensible.
const TAB_ALIASES = { "resume-templates": "Resume Tips" };

const ALL = "All Resources";
const PAGE_SIZE = 9;
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600";
const PROGRESS_BAR = "bg-violet-100 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-indigo-600";

/* ============================= helpers & hooks ============================= */

const formatDate = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const compact = (n) => new Intl.NumberFormat("en", { notation: "compact" }).format(n);

function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

// A list kept in localStorage. Swap for server state once users can sign in.
function useStoredList(key) {
  const [list, setList] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  const update = useCallback(
    (updater) => {
      setList((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked */ }
        return next;
      });
    },
    [key]
  );
  return [list, update];
}

/* ============================= card ============================= */

function ResourceCard({ res, viewed, bookmarked, liked, onOpen, onBookmark, onLike, onShare }) {
  const style = CATEGORY_STYLE[res.category] ?? DEFAULT_STYLE;
  const Icon = TYPE_ICON[res.type] ?? style.icon;
  const detailHref = `/resources/${res.slug ?? res.id}`;
  const likeCount = res.likes + (liked ? 1 : 0); // replace with the server's count + likedByMe when ready

  const ctaClass = cn(
    buttonVariants(),
    "flex-1 border-0 bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25 transition hover:from-violet-700 hover:to-indigo-700 hover:shadow-lg hover:shadow-violet-500/40",
    FOCUS
  );

  return (
    <Card
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border-violet-100 bg-white text-slate-900 shadow-[0_10px_40px_-18px_rgba(91,33,182,0.25)] transition-all duration-300 hover:-translate-y-1.5 hover:border-violet-300 hover:shadow-[0_30px_70px_-20px_rgba(91,33,182,0.4)]",
        res.featured && "ring-1 ring-violet-200"
      )}
    >
      {/* banner */}
      <div className={cn("relative h-28 bg-gradient-to-br", style.gradient)}>
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(#ffffff30_1px,transparent_1px)] [background-size:16px_16px]" />
        <Icon aria-hidden className="absolute -bottom-4 right-5 h-24 w-24 -rotate-12 text-white/15 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-110" />

        <div className="relative flex items-start justify-between p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white ring-1 ring-white/30 backdrop-blur">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            {res.featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-violet-700 shadow-sm">
                <Star className="h-3 w-3 fill-violet-600 text-violet-600" aria-hidden /> Featured
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onBookmark(res)}
            aria-pressed={bookmarked}
            aria-label={`${bookmarked ? "Remove bookmark for" : "Bookmark"} ${res.title}`}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white ring-1 ring-white/30 backdrop-blur transition hover:bg-white hover:text-violet-700",
              bookmarked && "bg-white text-violet-700",
              FOCUS
            )}
          >
            {bookmarked ? <BookmarkCheck className="h-[18px] w-[18px]" aria-hidden /> : <Bookmark className="h-[18px] w-[18px]" aria-hidden />}
          </button>
        </div>
      </div>

      <CardHeader className="pb-3 pt-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">{TYPE_LABEL[res.type] ?? res.type}</span>
          <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-semibold", DIFFICULTY_STYLE[res.difficulty] ?? "border-slate-200 bg-slate-50 text-slate-700")}>{res.difficulty}</span>
          <span className="ml-auto flex items-center gap-1 text-xs font-medium text-slate-500"><Clock className="h-3 w-3" aria-hidden />{res.readTime}</span>
        </div>

        <CardTitle className="text-xl font-bold leading-snug tracking-tight">
          <Link to={detailHref} onClick={() => onOpen(res)} className={cn("rounded transition-colors hover:text-violet-700", FOCUS)}>
            {res.title}
          </Link>
        </CardTitle>
        <CardDescription className="mt-2 line-clamp-2 text-slate-600">{res.description}</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pb-4">
        <ul className="mb-4 flex flex-wrap gap-2">
          {res.tags.slice(0, 3).map((t) => (
            <li key={t} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{t}</li>
          ))}
        </ul>

        {res.progress != null && (
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span className="text-slate-500">Your progress</span>
              <span className="text-violet-700">{res.progress}%</span>
            </div>
            <Progress value={res.progress} className={cn("h-1.5", PROGRESS_BAR)} aria-label={`Your progress on ${res.title}`} />
          </div>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t border-violet-50 pt-4 text-xs font-medium text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1"><Eye className="h-4 w-4" aria-hidden /><span className="sr-only">Views: </span>{compact(res.views)}</span>
          <button
            type="button"
            onClick={() => onLike(res)}
            aria-pressed={liked}
            aria-label={`${liked ? "Unlike" : "Like"} ${res.title}, ${likeCount} likes`}
            className={cn("flex items-center gap-1 rounded transition-colors hover:text-violet-700", liked && "text-violet-700", FOCUS)}
          >
            <ThumbsUp className={cn("h-4 w-4", liked && "fill-violet-200")} aria-hidden />{likeCount}
          </button>
        </div>
        {viewed ? (
          <span className="inline-flex items-center gap-1 text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />Opened</span>
        ) : (
          <span>{formatDate(res.lastUpdated)}</span>
        )}
      </CardFooter>

      <div className="flex gap-2 p-4 pt-0">
        {res.externalUrl ? (
          <a href={res.externalUrl} target="_blank" rel="noopener noreferrer" onClick={() => onOpen(res)} className={ctaClass}>
            <ExternalLink className="mr-2 h-4 w-4" aria-hidden />View<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : res.downloadUrl ? (
          <a href={res.downloadUrl} download onClick={() => onOpen(res)} className={ctaClass}>
            <Download className="mr-2 h-4 w-4" aria-hidden />Download
          </a>
        ) : (
          <Link to={detailHref} onClick={() => onOpen(res)} className={ctaClass}>
            <BookOpen className="mr-2 h-4 w-4" aria-hidden />Read
          </Link>
        )}
        <Button
          variant="outline"
          size="icon"
          className="border-violet-100 text-slate-500 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
          onClick={() => onShare(res)}
          aria-label={`Share ${res.title}`}
        >
          <Share2 className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </Card>
  );
}

/* ============================= page ============================= */

export default function Resources() {
  const [params, setParams] = useSearchParams();

  // filters live in the URL, so they can be shared and the back button works
  const category = params.get("category") ?? TAB_ALIASES[params.get("tab")] ?? ALL;
  const type = params.get("type") ?? "all";
  const sort = params.get("sort") ?? "recent";

  const [query, setQuery] = useState(params.get("q") ?? "");
  const debouncedQuery = useDebounced(query);

  const [resources, setResources] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [visible, setVisible] = useState(PAGE_SIZE);

  const [bookmarked, setBookmarked] = useStoredList("jobflow:resources:bookmarked");
  const [liked, setLiked] = useStoredList("jobflow:resources:liked");
  const [viewed, setViewed] = useStoredList("jobflow:resources:viewed");

  const setParam = useCallback(
    (key, value, def) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (!value || value === def) next.delete(key);
          else next.set(key, value);
          if (key === "category") next.delete("tab");
          return next;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  useEffect(() => { setParam("q", debouncedQuery.trim(), ""); }, [debouncedQuery, setParam]);

  /* ---- load ---- */
  const load = useCallback(() => {
    const controller = new AbortController();
    setStatus("loading");
    api.list({ signal: controller.signal })
      .then((data) => { setResources(data); setStatus("ready"); })
      .catch((err) => { if (err?.name !== "AbortError") setStatus("error"); });
    return () => controller.abort();
  }, []);
  useEffect(() => load(), [load]);

  /* ---- derived data ---- */
  const categories = useMemo(() => [ALL, ...new Set(resources.map((r) => r.category))], [resources]);
  const types = useMemo(() => [...new Set(resources.map((r) => r.type))], [resources]);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return resources
      .filter((r) => {
        const matchesSearch = !q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q) || r.tags.some((t) => t.toLowerCase().includes(q));
        return matchesSearch && (category === ALL || r.category === category) && (type === "all" || r.type === type);
      })
      .sort((a, b) => {
        if (sort === "popular") return b.views - a.views;
        if (sort === "liked") return b.likes - a.likes;
        return new Date(b.lastUpdated) - new Date(a.lastUpdated);
      });
  }, [resources, debouncedQuery, category, type, sort]);

  useEffect(() => { setVisible(PAGE_SIZE); }, [debouncedQuery, category, type, sort]);

  // progress counts only featured resources the reader actually opened
  const featuredIds = useMemo(() => new Set(resources.filter((r) => r.featured).map((r) => r.id)), [resources]);
  const featuredViewed = viewed.filter((id) => featuredIds.has(id)).length;
  const progress = featuredIds.size ? Math.round((featuredViewed / featuredIds.size) * 100) : 0;

  const filtersActive = Boolean(query || category !== ALL || type !== "all" || sort !== "recent");
  const clearFilters = () => { setQuery(""); setParams({}, { replace: true }); };

  /* ---- actions (optimistic, with rollback) ---- */
  const openResource = (res) => {
    setViewed((prev) => (prev.includes(res.id) ? prev : [...prev, res.id]));
    api.trackView(res.id).catch(() => {});
  };

  const toggleBookmark = async (res) => {
    const on = !bookmarked.includes(res.id);
    setBookmarked((prev) => (on ? [...prev, res.id] : prev.filter((i) => i !== res.id)));
    try {
      await api.setBookmark(res.id, on);
      toast.success(on ? "Saved to bookmarks" : "Removed from bookmarks");
    } catch {
      setBookmarked((prev) => (on ? prev.filter((i) => i !== res.id) : [...prev, res.id]));
      toast.error("Couldn't update your bookmark. Please try again.");
    }
  };

  const toggleLike = async (res) => {
    const on = !liked.includes(res.id);
    setLiked((prev) => (on ? [...prev, res.id] : prev.filter((i) => i !== res.id)));
    try {
      await api.setLike(res.id, on);
    } catch {
      setLiked((prev) => (on ? prev.filter((i) => i !== res.id) : [...prev, res.id]));
      toast.error("Couldn't update your like. Please try again.");
    }
  };

  const shareResource = async (res) => {
    const url = `${window.location.origin}/resources/${res.slug ?? res.id}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: res.title, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
      }
    } catch (err) {
      if (err?.name !== "AbortError") toast.error("Couldn't share this link.");
    }
  };

  const shown = filtered.slice(0, visible);

  return (
    <main id="main" className="min-h-screen bg-[#F7F5FF] font-sans text-slate-900">
      {/* ============ hero ============ */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-white to-[#F7F5FF] px-4 pb-16 pt-20 sm:px-6">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-gradient-to-br from-violet-600/35 via-indigo-500/20 to-transparent blur-3xl" />
          <div className="absolute -left-32 top-40 h-80 w-80 rounded-full bg-violet-200/50 blur-[100px]" />
          <div className="absolute inset-0 bg-[radial-gradient(#7c3aed22_1px,transparent_1px)] [background-size:26px_26px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        </div>

        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-xs font-semibold text-violet-800 shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> Free career resources
            </div>
            <h1 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.045em] text-[#0B0720] md:text-6xl">
              Level up your{" "}
              <span className="bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 bg-clip-text text-transparent">career</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Guides, templates and insights to help you land the right role. Read at your own pace and pick up where you left off.
            </p>

            {status === "ready" && (
              <dl className="mt-8 flex gap-8">
                {[
                  [resources.length, "Resources"],
                  [Math.max(categories.length - 1, 0), "Categories"],
                  [compact(resources.reduce((s, r) => s + r.views, 0)), "Total reads"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="text-2xl font-extrabold tracking-tight text-[#0B0720]">{value}</dt>
                    <dd className="text-xs font-medium text-slate-500">{label}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <Card className="rounded-3xl border-white bg-white/90 text-slate-900 shadow-[0_30px_80px_-20px_rgba(76,29,149,0.35)] ring-1 ring-violet-100 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl font-bold">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <TrendingUp className="h-5 w-5" aria-hidden />
                </span>
                Your progress
              </CardTitle>
              <CardDescription className="text-slate-600">{featuredViewed} of {featuredIds.size} featured resources opened</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <Progress value={progress} className={cn("h-2.5", PROGRESS_BAR)} aria-label="Featured resources opened" />
              <dl className="grid grid-cols-3 gap-3 text-center">
                {[
                  ["Opened", viewed.length],
                  ["Bookmarked", bookmarked.length],
                  ["Featured done", `${progress}%`],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-2xl bg-violet-50/70 px-2 py-3">
                    <dt className="text-xs font-medium text-slate-500">{label}</dt>
                    <dd className="mt-0.5 text-2xl font-extrabold text-violet-700">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
            {viewed.length > 0 && (
              <CardFooter>
                <Button variant="outline" className="w-full border-violet-200 text-violet-700 hover:bg-violet-50" onClick={() => setViewed([])}>
                  <RotateCcw className="mr-2 h-4 w-4" aria-hidden /> Reset progress
                </Button>
              </CardFooter>
            )}
          </Card>
        </div>
      </section>

      {/* ============ filters (sits under the 4rem navbar) ============ */}
      <section aria-label="Search and filter" className="sticky top-16 z-20 border-y border-violet-100 bg-white/85 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-2xl flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-violet-600" aria-hidden />
            <label htmlFor="resource-search" className="sr-only">Search resources</label>
            <Input
              id="resource-search"
              type="search"
              placeholder="Search by title, description or tag"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-11 rounded-xl border-violet-100 bg-white pl-11 text-slate-900 shadow-sm placeholder:text-slate-400 focus-visible:border-violet-300 focus-visible:ring-4 focus-visible:ring-violet-500/10"
            />
          </div>
          <div className="flex items-center gap-3">
            <Select value={type} onValueChange={(v) => setParam("type", v, "all")}>
              <SelectTrigger aria-label="Filter by type" className="h-11 w-[160px] rounded-xl border-violet-100 bg-white text-slate-900 shadow-sm">
                <Filter className="mr-2 h-4 w-4 text-violet-600" aria-hidden /><SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                {types.map((t) => <SelectItem key={t} value={t}>{TYPE_LABEL[t] ?? t}s</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setParam("sort", v, "recent")}>
              <SelectTrigger aria-label="Sort resources" className="h-11 w-[160px] rounded-xl border-violet-100 bg-white text-slate-900 shadow-sm"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Most recent</SelectItem>
                <SelectItem value="popular">Most viewed</SelectItem>
                <SelectItem value="liked">Most liked</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* ============ categories ============ */}
      <section aria-label="Categories" className="px-4 pb-2 pt-8 sm:px-6">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto pb-2 md:flex-wrap md:justify-center md:overflow-visible">
          {categories.map((name) => {
            const Icon = (CATEGORY_STYLE[name] ?? DEFAULT_STYLE).icon;
            const active = category === name;
            const count = name === ALL ? resources.length : resources.filter((r) => r.category === name).length;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setParam("category", name, ALL)}
                aria-pressed={active}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-all", FOCUS,
                  active
                    ? "border-transparent bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30"
                    : "border-violet-100 bg-white text-slate-700 shadow-sm hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {name}
                <span className={cn("rounded-full px-2 py-0.5 text-xs", active ? "bg-white/20 text-white" : "bg-violet-50 text-violet-700")}>{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ============ results ============ */}
      <section className="px-4 pb-20 pt-6 sm:px-6">
        <div className="mx-auto max-w-7xl">
          {status === "loading" && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading resources">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="overflow-hidden rounded-3xl border border-violet-100 bg-white motion-safe:animate-pulse">
                  <div className="h-28 bg-violet-100/70" />
                  <div className="space-y-3 p-6">
                    <div className="h-4 w-1/3 rounded bg-slate-100" />
                    <div className="h-6 w-3/4 rounded bg-slate-200" />
                    <div className="h-4 w-full rounded bg-slate-100" />
                    <div className="h-4 w-5/6 rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {status === "error" && (
            <div className="mx-auto max-w-md rounded-3xl border border-rose-100 bg-white px-8 py-14 text-center shadow-sm" role="alert">
              <p className="text-lg font-bold text-[#0B0720]">We couldn't load the resources.</p>
              <p className="mt-2 text-sm text-slate-500">Check your connection and try again.</p>
              <Button className="mt-6 bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 hover:from-violet-700 hover:to-indigo-700" onClick={load}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden /> Try again
              </Button>
            </div>
          )}

          {status === "ready" && (
            <>
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-extrabold tracking-tight text-[#0B0720]">
                  {category}
                  <span className="ml-2 text-lg font-semibold text-slate-400" aria-live="polite">({filtered.length})</span>
                </h2>
                {filtersActive && (
                  <button type="button" onClick={clearFilters} className={cn("inline-flex items-center gap-1 rounded text-sm font-semibold text-violet-700 hover:text-violet-900", FOCUS)}>
                    <X className="h-4 w-4" aria-hidden /> Clear filters
                  </button>
                )}
              </div>

              {filtered.length === 0 ? (
                <div className="mx-auto max-w-md rounded-3xl border border-violet-100 bg-white px-8 py-14 text-center shadow-sm">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                    <Search className="h-7 w-7" aria-hidden />
                  </div>
                  <p className="text-lg font-bold text-[#0B0720]">No resources match your filters.</p>
                  <p className="mt-2 text-sm text-slate-500">Try a different search or remove a filter.</p>
                  <Button className="mt-6 bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/30 hover:from-violet-700 hover:to-indigo-700" onClick={clearFilters}>
                    Clear filters
                  </Button>
                </div>
              ) : (
                <>
                  <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {shown.map((res) => (
                      <li key={res.id}>
                        <ResourceCard
                          res={res}
                          viewed={viewed.includes(res.id)}
                          bookmarked={bookmarked.includes(res.id)}
                          liked={liked.includes(res.id)}
                          onOpen={openResource}
                          onBookmark={toggleBookmark}
                          onLike={toggleLike}
                          onShare={shareResource}
                        />
                      </li>
                    ))}
                  </ul>
                  {visible < filtered.length && (
                    <div className="mt-12 text-center">
                      <Button variant="outline" className="rounded-xl border-violet-200 bg-white px-8 text-violet-700 shadow-sm hover:bg-violet-50" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                        Show more ({filtered.length - visible} left)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* ============ next steps ============ */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[#0B0720] px-6 py-14 text-center shadow-[0_40px_100px_-30px_rgba(76,29,149,0.8)] ring-1 ring-white/10 sm:px-12">
          <div aria-hidden className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-violet-600/40 blur-[100px]" />
          <div aria-hidden className="absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-indigo-500/30 blur-[100px]" />
          <div className="relative mx-auto max-w-xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Ready for the next step?</h2>
            <p className="mt-3 text-slate-300">Put what you've learned to work. Find a role that fits, or check what it should pay.</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/jobs" className={cn("group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#0B0720] shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 sm:w-auto", FOCUS)}>
                Browse jobs
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
              <Link to="/salaries" className={cn("inline-flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10 sm:w-auto", FOCUS)}>
                See salary ranges
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}