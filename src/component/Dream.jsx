import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function DreamJobSection() {
  return (
    <section className="bg-white px-4 py-16 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[#0B0720] px-6 py-16 text-center shadow-[0_40px_100px_-30px_rgba(76,29,149,0.8)] ring-1 ring-white/10 sm:px-14 sm:py-20">
        <div aria-hidden className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-violet-600/40 blur-[100px]" />
        <div aria-hidden className="absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-indigo-500/30 blur-[110px]" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(#ffffff14_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

        <div className="relative mx-auto max-w-3xl space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1.5 text-sm font-medium text-violet-200">
            <Sparkles className="h-4 w-4" aria-hidden />
            Your next chapter starts here
          </div>

          <h2 className="text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
            Find your{" "}
            <span className="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-indigo-300 bg-clip-text text-transparent">
              dream job today
            </span>
          </h2>

          <p className="mx-auto max-w-xl text-lg text-slate-300">
            Join 50,000+ professionals who have transformed their careers with JobFlow. Your next
            opportunity is just a click away.
          </p>

          <div className="flex items-center justify-center -space-x-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <img
                key={i}
                src={`https://i.pravatar.cc/100?img=${i + 10}`}
                alt=""
                className="h-11 w-11 rounded-full border-2 border-[#0B0720] object-cover transition-transform hover:z-10 hover:scale-110"
              />
            ))}
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#0B0720] bg-violet-600 text-xs font-bold text-white">
              +50k
            </span>
          </div>

          <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row">
            <Link
              to="/register"
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-[#0B0720] shadow-lg shadow-black/20 transition-all hover:-translate-y-0.5 hover:shadow-xl sm:w-auto"
            >
              Create Free Account
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
            <Link
              to="/jobs"
              className="flex w-full items-center justify-center rounded-xl border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-bold text-white backdrop-blur transition-all hover:bg-white/10 sm:w-auto"
            >
              Browse Jobs
            </Link>
          </div>

          <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 pt-4 text-sm font-medium text-slate-400">
            {["Free forever", "No credit card required", "Verified jobs only"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-400" aria-hidden /> {t}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}