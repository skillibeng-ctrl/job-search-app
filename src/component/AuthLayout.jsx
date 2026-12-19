import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-2">
        {/* Left: the form */}
        <div className="flex items-center justify-center px-4 py-12 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </div>

        {/* Right: brand panel */}
        <aside className="relative hidden overflow-hidden bg-[#0B0720] lg:block">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#6845F5]/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#8F72FF]/20 blur-3xl" />

          <div className="relative flex h-full flex-col justify-between p-12 text-white">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#8F72FF]">JobFlow</p>
              <h2 className="mt-4 text-4xl font-bold leading-tight">
                Real jobs.<br />Real employers.<br />No spam.
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-300">
                Every listing is hand-checked before it goes live — salary shown,
                company verified, direct application link.
              </p>
            </div>

            <ul className="space-y-4">
              {[
                "Company identity confirmed",
                "Salary range disclosed",
                "Direct application link checked",
                "Expired listings removed",
              ].map((text) => (
                <li key={text} className="flex items-center gap-3 text-sm font-medium text-gray-200">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-[#8F72FF]" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>

            <p className="text-xs text-gray-400">
              © {new Date().getFullYear()} JobFlow. All rights reserved.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}