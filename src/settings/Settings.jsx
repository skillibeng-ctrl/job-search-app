import { useState } from "react";
import { UserRound, Settings as SettingsIcon, Bell, BriefcaseBusiness, ShieldCheck, Lock, CreditCard, Save, RotateCcw, ChevronRight, CheckCircle2 } from "lucide-react";
import { useSettings } from "../hooks/useSettings";
import { toast } from "sonner";

import ProfileSettings from "../settings/ProfileSettings";
import NotificationSettings from "../settings/NotificationSettings";
import PrivacySettings from "../settings/PrivacySettings";
import JobPreferences from "../settings/JobPreferences";
import BillingSettings from "../settings/BillingSettings";
// Import the rest (Account, Security, Billing)

const TABS = [
  { id: "profile", label: "Profile", icon: UserRound, component: ProfileSettings },
  { id: "account", label: "Account", icon: SettingsIcon, component: () => <div>Account Page</div> }, // Replace with actual component
  { id: "notifications", label: "Notifications", icon: Bell, component: NotificationSettings },
  { id: "preferences", label: "Job preferences", icon: BriefcaseBusiness, component: JobPreferences },
  { id: "privacy", label: "Privacy", icon: ShieldCheck, component: PrivacySettings },
  { id: "security", label: "Security", icon: Lock, component: () => <div>Security Page</div> },
  { id: "billing", label: "Billing", icon: CreditCard, component: () => <div>Billing Page</div> },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState("profile");
  const { settings, isDirty, saveSettings } = useSettings();
  const ActiveComponent = TABS.find((t) => t.id === activeTab)?.component || ProfileSettings;

  return (
    <div className="min-h-screen bg-gray-50 px-4 pb-16 pt-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
        
        {/* Sidebar */}
        <aside className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-3 border-b border-gray-100 px-2 pb-5 pt-2">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 overflow-hidden">
               {settings.profile.avatar ? <img src={settings.profile.avatar} /> : <UserRound className="text-emerald-700" size={23} />}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">{settings.profile.name || "Your profile"}</p>
              <p className="text-xs text-gray-500">{settings.profile.email || "Add your email"}</p>
            </div>
          </div>
          <nav className="space-y-1">
            {TABS.map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium ${activeTab === tab.id ? "bg-emerald-50 text-emerald-800" : "text-gray-600 hover:bg-gray-50"}`}>
                <span className="flex items-center gap-3"><tab.icon size={18} /> {tab.label}</span>
                {activeTab === tab.id && <ChevronRight size={16} />}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="border-b border-gray-100 px-6 py-6 sm:px-8 flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-950">{TABS.find((t) => t.id === activeTab)?.label}</h2>
            {isDirty ? <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-3 py-1 rounded-full">Unsaved changes</span> : <span className="text-xs font-medium text-emerald-700 flex gap-1 items-center"><CheckCircle2 size={15}/> Saved</span>}
          </div>
          
          <div className="p-6 sm:p-8">
            <ActiveComponent />
          </div>

          <div className="flex justify-between items-center border-t border-gray-100 px-6 py-5 bg-gray-50">
            <button onClick={() => window.location.reload()} className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600"><RotateCcw size={16} /> Reset</button>
            <button onClick={() => { if(saveSettings()) toast.success("Saved!"); }} disabled={!isDirty} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-sm font-bold text-white disabled:opacity-50"><Save size={17} /> Save changes</button>
          </div>
        </main>
      </div>
    </div>
  );
}