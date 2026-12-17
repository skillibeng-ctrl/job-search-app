import { NavLink } from "react-router-dom";
import {
  User, Settings as SettingsIcon, Bell, Briefcase,
  Shield, Lock, CreditCard,
} from "lucide-react";

const TABS = [
  { path: "/settings/profile", label: "Profile", icon: User },
  { path: "/settings/account", label: "Account", icon: SettingsIcon },
  { path: "/settings/notifications", label: "Notifications", icon: Bell },
  { path: "/settings/preferences", label: "Job preferences", icon: Briefcase },
  { path: "/settings/privacy", label: "Privacy", icon: Shield },
  { path: "/settings/security", label: "Security", icon: Lock },
  { path: "/settings/billing", label: "Billing", icon: CreditCard },
];

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

export default function SettingsSidebar() {
  return (
    <aside className="h-fit rounded-2xl border border-[#E8EAF3] bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:p-6">
      <h2 className="mb-4 hidden px-3 text-xl font-extrabold tracking-tight text-[#10152E] lg:mb-6 lg:block">
        Settings
      </h2>

      <nav
        aria-label="Settings navigation"
        className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1 lg:space-y-1 lg:overflow-visible lg:pb-0"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              className={({ isActive }) =>
                `group flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all lg:w-full lg:gap-3 ${FOCUS} ${
                  isActive
                    ? "bg-[#F1EDFF] text-[#4A2FC4] shadow-sm ring-1 ring-[#E6DFFF]"
                    : "text-[#4B5068] hover:bg-[#F7F5FF] hover:text-[#10152E]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 transition-colors lg:h-5 lg:w-5 ${
                      isActive
                        ? "text-[#6845F5]"
                        : "text-[#9AA0B6] group-hover:text-[#6845F5]"
                    }`}
                    aria-hidden
                  />
                  <span>{tab.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}