import React from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";

const DreamJobSection = () => {
  return (
    <section className="relative overflow-hidden bg-emerald-50 py-20 px-4 sm:px-6 lg:px-8 border-t border-emerald-100">
      
      {/* Subtle background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-64 bg-emerald-200/30 blur-[100px] pointer-events-none" />

      <div className="relative max-w-4xl mx-auto text-center space-y-6 z-10">
        
        <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-gray-900">
          Ready to find your <br className="hidden sm:block" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600">
            dream job?
          </span>
        </h2>
        
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Join 50,000+ professionals who have transformed their careers with JobFlow. 
          Your next opportunity is just a click away.
        </p>

        {/* Trust Avatars */}
        <div className="flex items-center justify-center -space-x-3 mb-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-10 w-10 rounded-full border-2 border-emerald-50 overflow-hidden shadow-sm">
              <img 
                src={`https://i.pravatar.cc/100?img=${i + 10}`} 
                alt="Happy JobFlow user" 
                className="w-full h-full object-cover" 
              />
            </div>
          ))}
          <div className="h-10 w-10 rounded-full border-2 border-emerald-50 bg-white flex items-center justify-center text-[10px] font-bold text-emerald-700 shadow-sm z-10">
            +50k
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Link
            to="/register"
            className="group flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-4 text-base font-bold text-white shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-700 hover:-translate-y-0.5"
          >
            Create Free Profile
            <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
          </Link>
          <Link
            to="/jobs"
            className="flex w-full sm:w-auto items-center justify-center rounded-xl border-2 border-gray-200 bg-white px-8 py-4 text-base font-bold text-gray-700 transition-all hover:border-gray-300 hover:bg-gray-50"
          >
            Browse Jobs
          </Link>
        </div>

        {/* Trust Markers */}
        <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 pt-6 text-sm font-medium text-gray-600">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Free forever
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Verified jobs only
          </span>
        </div>

      </div>
    </section>
  );
};

export default DreamJobSection;