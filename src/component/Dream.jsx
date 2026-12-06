import React from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const DreamJobSection = () => {
  return (
    <section className="relative overflow-hidden bg-slate-50 py-24 px-4 sm:px-6 lg:px-8 border-t border-gray-200">
      
      {/* Premium Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-indigo-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-2xl h-64 bg-violet-500/10 blur-[100px] pointer-events-none" />

      <div className="relative max-w-4xl mx-auto text-center space-y-8 z-10">
        
        {/* Small Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <Sparkles className="h-4 w-4" />
          <span>Your next chapter starts here</span>
        </div>

        <h2 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-gray-900 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
          Ready to find your <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
            dream job?
          </span>
        </h2>
        
        <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
          Join 50,000+ professionals who have transformed their careers with JobFlow. 
          Your next opportunity is just a click away.
        </p>

        {/* Trust Avatars */}
        <div className="flex items-center justify-center -space-x-3 mb-6 animate-in fade-in zoom-in duration-700 delay-300">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 w-12 rounded-full border-4 border-white overflow-hidden shadow-md transition-transform hover:scale-110 hover:z-20 relative">
              <img 
                src={`https://i.pravatar.cc/100?img=${i + 10}`} 
                alt="Happy JobFlow user" 
                className="w-full h-full object-cover" 
              />
            </div>
          ))}
          <div className="h-12 w-12 rounded-full border-4 border-white bg-indigo-600 flex items-center justify-center text-xs font-bold text-white shadow-md z-10">
            +50k
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-400">
          <Link
            to="/register"
            className="group flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-700 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-600/30"
          >
            Create Free Profile
            <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/jobs"
            className="flex w-full sm:w-auto items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-8 py-4 text-base font-bold text-gray-700 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
          >
            Browse Jobs
          </Link>
        </div>

        {/* Trust Markers */}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 pt-8 text-sm font-medium text-gray-500 animate-in fade-in duration-1000 delay-500">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" /> Free forever
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" /> No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-indigo-500" /> Verified jobs only
          </span>
        </div>

      </div>
    </section>
  );
};

export default DreamJobSection;