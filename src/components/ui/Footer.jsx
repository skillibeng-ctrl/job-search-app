import { Link } from "react-router-dom";
import { ArrowUp, Github, Linkedin, Mail, Twitter, Youtube } from "lucide-react";

const SEEKERS = [
  { label: "Browse Jobs", to: "/jobs" },
  { label: "Browse Companies", to: "/companies" },
  { label: "Career Resources", to: "/resources" },
  { label: "Resume Templates", to: "/resume-templates" },
  { label: "Salary Guide", to: "/salaries" },
];

const EMPLOYERS = [
  { label: "Post a Job", to: "/employers" },
  { label: "Pricing", to: "/employers#pricing" },
  { label: "Employer Branding", to: "#" },
  { label: "Recruiting Solutions", to: "#" },
];

const SOCIALS = [
  { icon: Twitter, href: "https://twitter.com", label: "Twitter" },
  { icon: Linkedin, href: "https://linkedin.com", label: "LinkedIn" },
  { icon: Youtube, href: "https://youtube.com", label: "YouTube" },
  { icon: Github, href: "https://github.com", label: "GitHub" },
];

const LINK =
  "text-sm text-slate-400 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400";

function Column({ title, links }) {
  return (
    <div>
      <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-slate-300">{title}</h4>
      <ul className="space-y-4">
        {links.map(({ label, to }) => (
          <li key={label}>
            {to.startsWith("#") ? (
              <a href={to} className={LINK}>{label}</a>
            ) : (
              <Link to={to} className={LINK}>{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Footer() {
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <footer className="relative isolate overflow-hidden bg-[#0B0720] pb-10 pt-20 text-white">
      {/* glow + top hairline */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-0 h-px w-full max-w-4xl -translate-x-1/2 bg-gradient-to-r from-transparent via-violet-500/60 to-transparent" />
        <div className="absolute -left-32 top-0 h-72 w-72 rounded-full bg-violet-700/25 blur-[110px]" />
        <div className="absolute -right-32 bottom-0 h-72 w-72 rounded-full bg-indigo-600/20 blur-[110px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand */}
          <div className="lg:col-span-4">
            <Link to="/" className="group mb-6 flex w-fit items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white shadow-lg shadow-violet-500/30 transition-transform group-hover:scale-105">
                J
              </span>
              <span className="text-xl font-bold tracking-tight">JobFlow</span>
            </Link>

            <p className="mb-7 max-w-sm leading-relaxed text-slate-400">
              Connecting great talent with innovative companies with just a click. Find your next
              role, grow your career, and reach further.
            </p>

            <div className="flex gap-3">
              {SOCIALS.map(({ icon: Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition-all hover:-translate-y-1 hover:border-violet-500 hover:bg-violet-600 hover:text-white hover:shadow-lg hover:shadow-violet-600/30"
                >
                  <Icon className="h-4 w-4" aria-hidden />
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 lg:col-start-6">
            <Column title="For Job Seekers" links={SEEKERS} />
          </div>

          <div className="lg:col-span-2">
            <Column title="For Employers" links={EMPLOYERS} />
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3">
            <h4 className="mb-6 text-xs font-bold uppercase tracking-[0.18em] text-slate-300">Stay Updated</h4>
            <p className="mb-4 text-sm text-slate-400">Get the latest jobs, alerts &amp; career tips.</p>

            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex items-center rounded-xl border border-white/10 bg-white/5 p-1 transition focus-within:border-violet-500 focus-within:bg-white/10 focus-within:ring-4 focus-within:ring-violet-500/10"
            >
              <label htmlFor="footer-email" className="sr-only">Email address</label>
              <Mail className="ml-3 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
              <input
                id="footer-email"
                type="email"
                required
                placeholder="Your email address"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-slate-500"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-violet-600/30 transition hover:from-violet-500 hover:to-indigo-500"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 md:flex-row">
          <p className="text-sm text-slate-500">© 2026 JobFlow. All rights reserved.</p>

          <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
            <Link to="/privacy" className="transition-colors hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="transition-colors hover:text-white">Terms of Service</Link>
            <Link to="/cookies" className="transition-colors hover:text-white">Cookie Policy</Link>
          </div>

          <button
            onClick={scrollToTop}
            aria-label="Back to top"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition hover:border-violet-500 hover:bg-violet-600 hover:text-white"
          >
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}