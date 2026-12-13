import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { UserRound, Settings as SettingsIcon, Bell, BriefcaseBusiness, ShieldCheck, Lock, CreditCard, Save, RotateCcw, ChevronRight, CheckCircle2, Hourglass } from "lucide-react";
import { toast } from "sonner";
import { useSettings } from "../hooks/useSettings";

import ProfileSettings from "../settings/ProfileSettings";
import NotificationSettings from "../settings/NotificationSettings";
import PrivacySettings from "../settings/PrivacySettings";
import JobPreferences from "../settings/JobPreferences";
import BillingSettings from "../settings/BillingSettings";
import { SectionHeading, Notice } from "../settings/SettingsUI";

const FONT = { fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" };
const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

// Honest placeholder instead of a bare <div>Account Page</div>
const ComingSoon = ({ title }) => () => (
  <div>
    <SectionHeading title={title} description="This section isn’t available yet." />
    <Notice tone="blue">We’re still building {title.toLowerCase()} settings. Nothing here can be changed right now.</Notice>
  </div>
);

const TABS = [
  { id: "profile", label: "Profile", icon: UserRound, component: ProfileSettings, selfSaving: true }, // has its own save bar
  { id: "account", label: "Account", icon: SettingsIcon, component: ComingSoon({ title: "Account" }) },
  { id: "notifications", label: "Notifications", icon: Bell, component: NotificationSettings, selfSaving: true },
  { id: "preferences", label: "Job preferences", icon: BriefcaseBusiness, component: JobPreferences },
  { id: "privacy", label: "Privacy", icon: ShieldCheck, component: PrivacySettings },
  { id: "security", label: "Security", icon: Lock, component: ComingSoon({ title: "Security" }) },
  { id: "billing", label: "Billing", icon: CreditCard, component: BillingSettings },
];

export default function Settings() {
  const [params, setParams] = useSearchParams();
  const { settings, isDirty, saveSettings, resetSettings } = useSettings();

  // active tab lives in the URL (?tab=privacy): back button and shared links work
  const activeId = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "profile";
  const active = TABS.find((t) => t.id === activeId);
  const ActiveComponent = active.component;
  const headingRef = useRef(null);
  const firstRender = useRef(true);

  useEffect(() => { document.title = `${active.label} settings | JobFlow`; }, [active.label]);

  // move focus to the section heading when the tab changes (not on first load)
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus();
  }, [activeId]);

  // warn before closing the tab with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const save = () => {
    if (!isDirty) return;
    let ok = false;
    try { ok = saveSettings(); } catch { ok = false; }
    if (ok) toast.success("Settings saved");
    else toast.error("Couldn’t save your settings. Please try again.");
  };

  // Ctrl/Cmd + S
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); saveRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const reset = () => {
    if (!window.confirm("Discard your unsaved changes?")) return;
    // uses the hook's reset if it has one; otherwise reloads the saved values
    if (typeof resetSettings === "function") resetSettings();
    else window.location.reload();
  };

  const selectTab = (id) => setParams({ tab: id }, { replace: true });

  return (
    <main id="main" className="min-h-screen bg-[#F7F8FC] px-4 pb-24 pt-10 text-[#171A2E] sm:px-6 lg:px-8" style={FONT}>
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight text-[#10152E]">Settings</h1>

        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          {/* ---------- Sidebar (horizontal scroller on mobile) ---------- */}
          <aside className="rounded-2xl border border-[#E8EAF3] bg-white p-3 shadow-[0_1px_2px_rgba(16,21,46,.04)] lg:sticky lg:top-24 lg:p-4">
            <div className="mb-4 hidden items-center gap-3 border-b border-[#EEF0F7] px-2 pb-5 pt-2 lg:flex">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#F1EDFF]">
                {settings.profile.avatar
                  ? <img src={settings.profile.avatar} alt="" className="h-full w-full object-cover" />
                  : <UserRound className="text-[#6845F5]" size={23} aria-hidden />}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{settings.profile.name || "Your profile"}</p>
                <p className="truncate text-xs text-[#777D91]">{settings.profile.email || "Add your email"}</p>
              </div>
            </div>

            <nav aria-label="Settings sections" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0 lg:pb-0">
              {TABS.map((tab) => {
                const on = tab.id === activeId;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    aria-current={on ? "page" : undefined}
                    className={`flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-semibold transition lg:w-full lg:py-3 ${FOCUS} ${on ? "bg-[#F1EDFF] text-[#4A2FC4]" : "text-[#4B5068] hover:bg-[#F7F8FC] hover:text-[#171A2E]"}`}
                  >
                    <span className="flex items-center gap-3"><tab.icon size={18} aria-hidden className={on ? "text-[#6845F5]" : "text-[#9AA0B6]"} />{tab.label}</span>
                    {on && <ChevronRight size={16} aria-hidden className="hidden lg:block" />}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* ---------- Content ---------- */}
          <section aria-labelledby="settings-section-title" className="overflow-clip rounded-2xl border border-[#E8EAF3] bg-white shadow-[0_1px_2px_rgba(16,21,46,.04)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF0F7] px-6 py-5 sm:px-8">
              <h2 id="settings-section-title" ref={headingRef} tabIndex={-1} className="text-xl font-extrabold outline-none">{active.label}</h2>
              <div aria-live="polite" className={active.selfSaving ? "hidden" : ""}>
                {isDirty ? (
                  <span className="flex items-center gap-1.5 rounded-full bg-[#FFF8E8] px-3 py-1 text-xs font-bold text-[#8A5A10]"><Hourglass size={13} aria-hidden />Unsaved changes</span>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#0E7E5E]"><CheckCircle2 size={15} aria-hidden />Saved</span>
                )}
              </div>
            </div>

            <div className="p-6 sm:p-8"><ActiveComponent /></div>

            {/* sticky so Save is always reachable on long forms and on phones */}
            {!active.selfSaving && <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t border-[#EEF0F7] bg-white/90 px-6 py-4 backdrop-blur sm:px-8">
              <button type="button" onClick={reset} disabled={!isDirty} className={`flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-semibold text-[#777D91] transition hover:text-[#E5484D] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-[#777D91] ${FOCUS}`}>
                <RotateCcw size={16} aria-hidden />Discard changes
              </button>
              <button type="button" onClick={save} disabled={!isDirty} className={`flex items-center gap-2 rounded-xl bg-[#6845F5] px-7 py-3 text-sm font-bold text-white shadow-[0_8px_20px_-8px_rgba(104,69,245,.7)] transition hover:bg-[#5936E0] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${FOCUS}`}>
                <Save size={17} aria-hidden />Save changes
              </button>
            </div>}
          </section>
        </div>
      </div>
    </main>
  );
}