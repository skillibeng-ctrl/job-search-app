import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Briefcase, FileText, MessageSquare, Megaphone, Mail, Smartphone } from "lucide-react";
import { SectionHeading, Toggle, Notice, SaveBar } from "../settings/SettingsUI";

const STORAGE_KEY = "jobflow_notifications";

const SECTIONS = [
  { id: "jobs", title: "Job recommendations", icon: Briefcase, description: "Get alerted when new jobs match your preferences.",
    options: [
      { id: "newMatches", label: "New job matches", desc: "Instant alerts for highly matched roles." },
      { id: "weeklyDigest", label: "Weekly digest", desc: "A summary of the top jobs every Monday." },
    ] },
  { id: "applications", title: "Application updates", icon: FileText, description: "Stay updated on the status of your applications.",
    options: [
      { id: "statusChanges", label: "Status changes", desc: "When a company moves your application to the next stage." },
      { id: "interviews", label: "Interview invites", desc: "When a company schedules an interview with you." },
    ] },
  { id: "messages", title: "Messages", icon: MessageSquare, description: "Alerts for new messages from recruiters.",
    options: [{ id: "directMessages", label: "Direct messages", desc: "When a recruiter sends you a message." }] },
  { id: "marketing", title: "JobFlow updates", icon: Megaphone, description: "News, tips and product updates from the JobFlow team.",
    options: [
      { id: "newsletter", label: "Career advice and newsletter", desc: "Weekly tips on interviews, resumes and salary." },
      { id: "productUpdates", label: "Product updates", desc: "New features and improvements to JobFlow." },
    ] },
];

const DEFAULTS = {
  newMatches: true, weeklyDigest: true, statusChanges: true, interviews: true,
  directMessages: true, newsletter: false, productUpdates: false,
};

const safeParse = (key) => { try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch { return {}; } };

// The old version always started from DEFAULTS, so saved choices were lost on reload.
function load() {
  const saved = safeParse(STORAGE_KEY);
  const out = { ...DEFAULTS };
  Object.keys(DEFAULTS).forEach((k) => { if (typeof saved[k] === "boolean") out[k] = saved[k]; });
  return out;
}

export default function NotificationSettings() {
  const [initial] = useState(load);
  const [prefs, setPrefs] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [isSaving, setIsSaving] = useState(false);
  const email = safeParse("jobflow_user").email;

  const isDirty = JSON.stringify(prefs) !== JSON.stringify(saved);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const toggle = (id) => (value) => setPrefs((p) => ({ ...p, [id]: value }));

  const save = (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      // Stored in this browser only. Send `prefs` to your backend here once it has a notifications endpoint.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      setSaved(prefs);
      toast.success("Notification preferences saved");
    } catch {
      toast.error("Couldn’t save your preferences. Your browser storage may be full or blocked.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-10">
      <Notice tone="blue">Your choices are saved, but email and message alerts aren’t being sent yet. They’ll start working when notifications go live.</Notice>

      <section aria-labelledby="channels-title">
        <SectionHeading id="channels-title" title="Delivery channels" description="Where you receive notifications." />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#D9D0FF] bg-[#F1EDFF]/60 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#6845F5]"><Mail className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#171A2E]">Email</p>
                <p className="truncate text-xs text-[#777D91]">{email || "Add an email in your profile"}</p>
              </div>
            </div>
            <span className="rounded-md bg-[#E3F7F0] px-2 py-1 text-xs font-bold text-[#0E7E5E]">On</span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8EAF3] p-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F8FC] text-[#9AA0B6]"><Smartphone className="h-5 w-5" aria-hidden /></span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#171A2E]">SMS and WhatsApp</p>
                <p className="text-xs text-[#777D91]">Not available yet</p>
              </div>
            </div>
            <span className="rounded-md bg-[#F1F2F7] px-2 py-1 text-xs font-bold text-[#777D91]">Soon</span>
          </div>
        </div>
      </section>

      <div className="space-y-6">
        {SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={`notif-${section.id}`} className="rounded-2xl border border-[#E8EAF3]">
            <div className="flex items-start gap-3 border-b border-[#EEF0F7] p-5">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F1EDFF] text-[#6845F5]"><section.icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <h3 id={`notif-${section.id}`} className="font-extrabold text-[#171A2E]">{section.title}</h3>
                <p className="text-sm text-[#777D91]">{section.description}</p>
              </div>
            </div>
            <div className="px-5">
              {section.options.map((o) => (
                <Toggle key={o.id} id={`notif-${o.id}`} label={o.label} description={o.desc} checked={prefs[o.id]} onChange={toggle(o.id)} />
              ))}
            </div>
          </section>
        ))}
      </div>

      <SaveBar isDirty={isDirty} isSaving={isSaving} onDiscard={() => setPrefs(saved)} />
    </form>
  );
}