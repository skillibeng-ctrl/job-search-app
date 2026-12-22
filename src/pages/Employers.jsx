import { Link } from "react-router-dom";
import {
  ArrowRight, CheckCircle2, Clock, FileCheck2, Globe, ShieldCheck,
  Sparkles, Target, Zap,
} from "lucide-react";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6845F5]";

const STEPS = [
  {
    step: "1",
    title: "Post your role in 3 minutes",
    desc: "Add the title, location, work style, and salary range up front. Clear listings attract better candidates.",
  },
  {
    step: "2",
    title: "Candidates check their fit",
    desc: "Job seekers compare their resume against your listing with Resume Match—so applicants already know why they fit.",
  },
  {
    step: "3",
    title: "Get direct, real applications",
    desc: "Every apply button goes straight to your ATS or inbox. No middlemen, no reposted spam, no fake profiles.",
  },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Hand-checked listings",
    desc: "We verify company domains and application links before a role goes live.",
  },
  {
    icon: Target,
    title: "Transparent salary expectations",
    desc: "Candidates see the salary range before applying, so you don't waste time on mismatched expectations.",
  },
  {
    icon: FileCheck2,
    title: "Pre-qualified applicants",
    desc: "Resume Match shows candidates what skills they already match and what's missing—filtering out blind applications.",
  },
  {
    icon: Globe,
    title: "Global reach, remote-friendly",
    desc: "Reach active talent across major tech hubs and remote candidates worldwide.",
  },
];

export default function Employers() {
  return (
    <div className="min-h-screen bg-white">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden border-b border-[#E8EAF3] bg-gradient-to-b from-[#F7F5FF] via-white to-white px-4 py-20 sm:px-6 lg:px-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#6845F5]/15 blur-3xl"
        />
        <div className="relative mx-auto max-w-4xl text-center" data-aos="fade-up">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E6DFFF] bg-[#F1EDFF] px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#6845F5]">
            <Zap className="h-3.5 w-3.5" aria-hidden /> Hire smarter with JobFlow
          </div>
          <h1 className="mb-6 text-4xl font-extrabold tracking-tight text-[#10152E] sm:text-6xl">
            Find candidates who{" "}
            <span className="bg-gradient-to-r from-[#6845F5] to-[#8F72FF] bg-clip-text text-transparent">
              actually fit the role.
            </span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-[#4B5068] sm:text-xl">
            Post your job to a verified global board. Candidates see the salary
            up front and can check their resume match before applying—so you
            get fewer, higher-signal applications.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/employers/post"
              className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#6845F5] px-8 py-4 text-base font-bold text-white shadow-[0_10px_25px_-8px_rgba(104,69,245,0.6)] transition hover:-translate-y-0.5 hover:bg-[#5936E0] ${FOCUS}`}
            >
              Post a Job — Free <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              to="/jobs"
              className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#E8EAF3] bg-white px-6 py-4 text-sm font-semibold text-[#171A2E] transition hover:bg-[#F1EDFF] ${FOCUS}`}
            >
              Browse current jobs
            </Link>
          </div>
          <p className="mt-4 text-xs font-medium text-[#777D91]">
            Free while we launch · Every listing hand-reviewed within 1 business day
          </p>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center" data-aos="fade-up">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6845F5]">
              How it works
            </p>
            <h2 className="text-3xl font-bold text-[#10152E] sm:text-4xl">
              From job post to great hire
            </h2>
          </div>
          <ol className="grid gap-8 md:grid-cols-3">
            {STEPS.map((item, i) => (
              <li
                key={item.step}
                className="text-center"
                data-aos="fade-up"
                data-aos-delay={i * 100}
              >
                <div
                  aria-hidden
                  className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1EDFF] text-xl font-extrabold text-[#6845F5] shadow-sm ring-1 ring-[#E6DFFF]"
                >
                  {item.step}
                </div>
                <h3 className="mb-2 text-lg font-bold text-[#10152E]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4B5068]">
                  {item.desc}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ================= WHY JOBFLOW / FEATURES ================= */}
      <section className="border-y border-[#E8EAF3] bg-[#F7F5FF]/60 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          <div className="mb-12 text-center" data-aos="fade-up">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6845F5]">
              Why employers use JobFlow
            </p>
            <h2 className="text-3xl font-bold text-[#10152E] sm:text-4xl">
              Less noise. More signal.
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-[#E8EAF3] bg-white p-6 shadow-sm"
                  data-aos="fade-up"
                  data-aos-delay={i * 80}
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1EDFF] text-[#6845F5]">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <h3 className="mb-1.5 font-bold text-[#10152E]">{f.title}</h3>
                  <p className="text-sm leading-relaxed text-[#4B5068]">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= WHAT HAPPENS AFTER YOU POST ================= */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div
          className="rounded-2xl border border-[#E6DFFF] bg-[#F7F5FF]/70 p-6 sm:p-8"
          data-aos="fade-up"
        >
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#6845F5] shadow-sm ring-1 ring-[#E6DFFF]">
              <Clock className="h-5 w-5" aria-hidden />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#10152E]">
                What happens after you click “Post a Job”
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5068]">
                Your listing is saved as <strong>pending review</strong> so nobody
                can publish spam or scam roles. We check the company domain and
                the application link, then publish it—usually within one business
                day. You’ll see it live on the board as soon as it passes.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= PRICING ================= */}
      <section
        id="pricing"
        className="mx-auto max-w-5xl px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="mb-12 text-center" data-aos="fade-up">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#6845F5]">
            Pricing
          </p>
          <h2 className="text-3xl font-bold text-[#10152E] sm:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#4B5068]">
            Start free while we grow the board. Upgrade when you need featured
            placement and priority review.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Free Plan */}
          <div
            className="flex flex-col rounded-2xl border border-[#E8EAF3] bg-white p-8 shadow-sm"
            data-aos="fade-up"
            data-aos-delay="50"
          >
            <h3 className="mb-1 text-xl font-bold text-[#10152E]">Launch</h3>
            <p className="mb-6 text-sm text-[#4B5068]">For teams hiring right now.</p>
            <p className="mb-6 text-4xl font-extrabold text-[#10152E]">
              $0
              <span className="text-base font-medium text-[#777D91]">/mo</span>
            </p>
            <ul className="mb-8 flex-1 space-y-3">
              {[
                "3 active job posts",
                "Manual review within 1 business day",
                "Salary range shown up front",
                "Direct application link",
                "Resume Match compatibility",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-[#4B5068]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6845F5]" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to="/employers/post"
              className={`w-full rounded-xl border-2 border-[#E8EAF3] py-3 text-center text-sm font-bold text-[#171A2E] transition hover:border-[#D3C9FF] hover:bg-[#F1EDFF] ${FOCUS}`}
            >
              Post for Free
            </Link>
          </div>

          {/* Pro Plan */}
          <div
            className="relative flex flex-col rounded-2xl border-2 border-[#6845F5] bg-white p-8 shadow-[0_20px_50px_-20px_rgba(104,69,245,0.35)]"
            data-aos="fade-up"
            data-aos-delay="150"
          >
            <div className="absolute right-6 top-0 -translate-y-1/2 rounded-full bg-[#6845F5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
              Coming Soon
            </div>
            <h3 className="mb-1 flex items-center gap-2 text-xl font-bold text-[#10152E]">
              Scale <Sparkles className="h-4 w-4 text-[#6845F5]" aria-hidden />
            </h3>
            <p className="mb-6 text-sm text-[#4B5068]">For high-volume hiring teams.</p>
            <p className="mb-6 text-4xl font-extrabold text-[#10152E]">
              $49
              <span className="text-base font-medium text-[#777D91]">/mo</span>
            </p>
            <ul className="mb-8 flex-1 space-y-3">
              {[
                "15 active job posts",
                "Featured employer badge",
                "Priority listing placement",
                "Advanced candidate matching filters",
                "Dedicated hiring support",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-[#4B5068]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6845F5]" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <Link
              to="/employers/post"
              className={`w-full rounded-xl bg-[#6845F5] py-3 text-center text-sm font-bold text-white shadow-md shadow-[#6845F5]/25 transition hover:bg-[#5936E0] ${FOCUS}`}
            >
              Post a Job
            </Link>
          </div>
        </div>
      </section>

      {/* ================= CLOSING CTA ================= */}
      <section className="border-t border-[#E8EAF3] bg-[#F7F5FF]/70 px-4 py-16 sm:px-6 lg:px-8">
        <div
          className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-6 rounded-3xl bg-[#10152E] px-8 py-10 text-center text-white shadow-xl sm:flex-row sm:text-left"
          data-aos="fade-up"
        >
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready to post your first role?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Takes 3 minutes. Hand-reviewed before going live.
            </p>
          </div>
          <Link
            to="/employers/post"
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#10152E] transition hover:-translate-y-0.5 hover:bg-[#F1EDFF] ${FOCUS}`}
          >
            Post a Job <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}