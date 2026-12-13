import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Search, Mail, Copy, Briefcase, Send, FileText, Settings as SettingsIcon, ArrowRight, SearchX, ShieldAlert } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// ---- EDIT THESE ------------------------------------------------------------
const SUPPORT_EMAIL = "support@jobflow.com"; // use an address you actually monitor
const SUPPORT_HOURS = "";                    // e.g. "Monday to Friday, 9am to 5pm WAT"; leave empty to hide
// -----------------------------------------------------------------------------

const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

const CATEGORIES = ["All", "Applying", "Saved jobs", "Resume", "Account", "Safety"];

// Every answer below describes something JobFlow does today. Add password reset and
// account deletion here once those features exist, so the help page never promises more than the app does.
const FAQS = [
  { id: "apply", cat: "Applying", q: "How do I apply for a job?",
    a: "Open a job and select Apply now. You need to be signed in. JobFlow records the application in My Applications and then opens the employer’s own application page in a new tab, where you complete it.",
    link: { to: "/jobs", label: "Browse jobs" } },
  { id: "track", cat: "Applying", q: "How do I track my applications?",
    a: "Go to My Applications from your account menu. Each application has a status you can update (Applied, Interviewing, Offer or Rejected), and you can remove ones you no longer want to follow.",
    link: { to: "/applications", label: "Open My Applications" } },
  { id: "contact-employer", cat: "Applying", q: "Can I contact an employer directly?",
    a: "JobFlow doesn’t share employer contact details, to help prevent spam. Use the Apply now button, which takes you to the employer’s own application page." },
  { id: "save", cat: "Saved jobs", q: "How do I save a job for later?",
    a: "Select the bookmark icon on any job card or job page. Your saved jobs are listed under Saved Jobs, and you can select the bookmark again to remove one.",
    link: { to: "/saved", label: "View saved jobs" } },
  { id: "filters", cat: "Saved jobs", q: "How do I narrow down the jobs I see?",
    a: "Use the search bar for a title, skill or company, then add filters for work arrangement, date posted, experience level, employment type and minimum salary. Applied filters appear as chips above the results, and you can remove them one at a time." },
  { id: "resume", cat: "Resume", q: "How do I build a resume?",
    a: "Open the Resume Builder, fill in your details and watch the preview update as you type. Your changes save automatically on this device.",
    link: { to: "/resume-builder", label: "Open Resume Builder" } },
  { id: "pdf", cat: "Resume", q: "How do I download my resume as a PDF?",
    a: "Select Download PDF in the Resume Builder. In the print window that opens, choose “Save as PDF” as the destination." },
  { id: "resume-device", cat: "Resume", q: "Why is my resume missing on another device?",
    a: "Resumes are saved in the browser you built them in, so they don’t follow you to another device yet. Download a PDF to keep a copy." },
  { id: "profile", cat: "Account", q: "How do I update my profile?",
    a: "Go to Settings and open the Profile tab to change your name, photo, headline, location, website and bio. Your email address can’t be changed there yet because it’s your sign-in.",
    link: { to: "/settings?tab=profile", label: "Edit profile" } },
  { id: "notifications", cat: "Account", q: "How do I change what I’m notified about?",
    a: "Open Settings, then Notifications, and switch each type on or off. Remember to select Save changes.",
    link: { to: "/settings?tab=notifications", label: "Notification settings" } },
  { id: "scams", cat: "Safety", q: "How do I spot a job scam?",
    a: "A genuine employer will never ask you to pay a fee, send money or share bank details to get a job. If a listing or message asks for any of these, don’t continue, and contact us with the details." },
  { id: "demo", cat: "Safety", q: "Why do some listings say “Demo”?",
    a: "Demo listings are sample data used for testing and previews. They aren’t real vacancies and can’t be applied to." },
];

const QUICK = [
  { to: "/jobs", label: "Find jobs", icon: Briefcase },
  { to: "/applications", label: "My applications", icon: Send },
  { to: "/resume-builder", label: "Resume builder", icon: FileText },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

export default function Help() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState("");

  useEffect(() => { document.title = "Help center | JobFlow"; }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((f) => (cat === "All" || f.cat === cat) && (!q || `${f.q} ${f.a}`.toLowerCase().includes(q)));
  }, [query, cat]);

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(SUPPORT_EMAIL); toast.success("Email address copied"); }
    catch { toast.error(`Couldn’t copy. Our address is ${SUPPORT_EMAIL}`); }
  };

  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("JobFlow support request")}`;

  return (
    <main id="main" className="min-h-screen bg-[#F7F8FC] pb-20 text-[#171A2E]" style={FONT}>
      {/* hero + search */}
      <header className="bg-gradient-to-b from-[#E9E3FF] via-[#F1EDFF] to-[#F7F8FC] px-4 pb-14 pt-14 text-center sm:px-6">
        <h1 className="text-4xl font-extrabold tracking-tight text-[#10152E] sm:text-5xl">How can we help?</h1>
        <p className="mx-auto mt-3 max-w-xl text-base text-[#4B5068] sm:text-lg">Search our answers or get in touch with the team.</p>

        <form role="search" onSubmit={(e) => e.preventDefault()} className="mx-auto mt-8 flex max-w-2xl items-center gap-3 rounded-2xl border border-white bg-white px-4 shadow-[0_24px_48px_-24px_rgba(104,69,245,.4)] focus-within:ring-4 focus-within:ring-[#6845F5]/15">
          <Search className="h-5 w-5 shrink-0 text-[#6845F5]" aria-hidden />
          <label htmlFor="help-search" className="sr-only">Search help articles</label>
          <input id="help-search" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setOpen(""); }} placeholder="Search, e.g. “resume” or “apply”" autoComplete="off" className="w-full bg-transparent py-4 text-base outline-none placeholder:text-[#9AA0B6]" />
        </form>

        <ul className="mx-auto mt-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Quick links">
          {QUICK.map((l) => (
            <li key={l.to}>
              <Link to={l.to} className={`flex items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/70 px-3 py-3 text-sm font-bold text-[#4A2FC4] transition hover:bg-white hover:shadow-sm ${FOCUS}`}>
                <l.icon className="h-4 w-4" aria-hidden />{l.label}
              </Link>
            </li>
          ))}
        </ul>
      </header>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* FAQ */}
        <section aria-labelledby="faq-title" className="rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-[0_1px_2px_rgba(16,21,46,.04)] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="faq-title" className="text-xl font-extrabold">Frequently asked questions</h2>
            <p className="text-sm text-[#777D91]" aria-live="polite">{results.length} {results.length === 1 ? "answer" : "answers"}</p>
          </div>

          <div role="group" aria-label="Filter by topic" className="mt-5 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" onClick={() => { setCat(c); setOpen(""); }} aria-pressed={cat === c} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${FOCUS} ${cat === c ? "border-[#6845F5] bg-[#6845F5] text-white" : "border-[#E8EAF3] bg-white text-[#4B5068] hover:border-[#D3C9FF] hover:bg-[#F1EDFF]"}`}>{c}</button>
            ))}
          </div>

          {results.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#D3C9FF] px-6 py-10 text-center">
              <SearchX className="mx-auto h-8 w-8 text-[#9AA0B6]" aria-hidden />
              <p className="mt-3 font-bold">No answers for “{query}”</p>
              <p className="mt-1 text-sm text-[#777D91]">Try a different word, or ask us directly below.</p>
              <button type="button" onClick={() => { setQuery(""); setCat("All"); }} className={`mt-4 rounded text-sm font-bold text-[#6845F5] hover:underline ${FOCUS}`}>Clear search</button>
            </div>
          ) : (
            <Accordion type="single" collapsible value={open} onValueChange={setOpen} className="mt-4 w-full">
              {results.map((f) => (
                <AccordionItem key={f.id} value={f.id} className="border-[#EEF0F7]">
                  <AccordionTrigger className="gap-4 py-5 text-left text-base font-bold text-[#171A2E] hover:text-[#6845F5] hover:no-underline">{f.q}</AccordionTrigger>
                  <AccordionContent className="text-sm leading-7 text-[#4B5068]">
                    <p>{f.a}</p>
                    {f.link && (
                      <Link to={f.link.to} className={`mt-3 inline-flex items-center gap-1.5 rounded font-bold text-[#6845F5] hover:underline ${FOCUS}`}>{f.link.label}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </section>

        {/* scam notice */}
        <aside className="mt-6 flex items-start gap-3 rounded-2xl border border-[#FFE2A8] bg-[#FFF8E8] p-5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#9A5B00]" aria-hidden />
          <p className="text-sm leading-6 text-[#6B4100]"><strong>Never pay to get a job.</strong> Employers on JobFlow should never ask for fees, money or bank details.</p>
        </aside>

        {/* contact */}
        <section aria-labelledby="contact-title" className="mt-6 overflow-hidden rounded-2xl bg-[#10152E] p-8 text-center text-white sm:p-10">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10"><Mail className="h-6 w-6 text-[#B7A4FF]" aria-hidden /></span>
          <h2 id="contact-title" className="mt-4 text-2xl font-extrabold">Still need help?</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/70">Send us a message and we’ll get back to you by email.{SUPPORT_HOURS ? ` Our team is available ${SUPPORT_HOURS}.` : ""}</p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href={mailto} className={`inline-flex items-center gap-2 rounded-xl bg-[#6845F5] px-6 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.9)] transition hover:bg-[#7B5BFF] ${FOCUS}`}><Mail className="h-4 w-4" aria-hidden />Email support</a>
            <button type="button" onClick={copyEmail} className={`inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10 ${FOCUS}`}><Copy className="h-4 w-4" aria-hidden />{SUPPORT_EMAIL}</button>
          </div>
        </section>
      </div>
    </main>
  );
}