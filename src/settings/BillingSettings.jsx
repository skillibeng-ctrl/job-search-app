import { useState } from "react";
import { toast } from "sonner";
import { CreditCard, CheckCircle2, Zap, ShieldCheck, Download } from "lucide-react";
import { SectionHeading, Notice } from "../settings/SettingsUI";

const PLANS = [
  {
    id: "free",
    name: "Basic",
    price: "$0",
    period: "/mo",
    description: "Perfect for getting started with your job search.",
    features: [
      "1 active job application tracker",
      "Basic AI resume matching",
      "Standard job alerts",
    ],
    cta: "Current Plan",
    disabled: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: "$9",
    period: "/mo",
    description: "For serious job seekers who want an unfair advantage.",
    features: [
      "Unlimited application tracking",
      "Advanced AI resume scoring & feedback",
      "Priority job alerts (instant delivery)",
      "Profile highlighted to top recruiters",
    ],
    cta: "Upgrade to Premium",
    popular: true,
  }
];

export default function BillingSettings() {
  // In a real app, you would fetch the user's actual plan from your database
  const [currentPlan, setCurrentPlan] = useState("free");
  const [isProcessing, setIsProcessing] = useState(false);

  const handleUpgrade = (planId) => {
    setIsProcessing(true);
    toast.loading("Redirecting to secure checkout...", { id: "checkout" });
    
    // Simulate API call to Stripe/Paystack
    setTimeout(() => {
      setIsProcessing(false);
      toast.success("Successfully upgraded! (Simulated)", { id: "checkout" });
      setCurrentPlan(planId);
    }, 2000);
  };

  const handleCancel = () => {
    if (window.confirm("Are you sure you want to cancel your subscription? You will lose access to premium features at the end of your billing cycle.")) {
      setCurrentPlan("free");
      toast.success("Subscription cancelled. You are now on the Free plan.");
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <SectionHeading 
          title="Plan and Billing" 
          description="Manage your subscription and payment methods." 
        />

        {/* Current Plan Banner */}
        <div className="rounded-2xl bg-gradient-to-br from-gray-900 to-black p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute top-0 right-0 p-12 opacity-10">
            <ShieldCheck size={120} />
          </div>
          <div className="relative z-10">
            <p className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-1">Current Plan</p>
            <div className="flex items-baseline gap-3">
              <h2 className="text-4xl font-extrabold">{currentPlan === "free" ? "Basic" : "Premium"}</h2>
              {currentPlan === "free" && (
                <span className="bg-white/10 text-white text-xs font-bold px-3 py-1 rounded-full border border-white/20">
                  Active
                </span>
              )}
            </div>
            <p className="mt-2 text-gray-300 text-sm max-w-md">
              {currentPlan === "free" 
                ? "You are currently on the free plan. Upgrade to unlock AI resume scoring and priority applications."
                : "You have full access to all JobFlow features. Thanks for being a premium member!"}
            </p>
            
            {currentPlan === "free" ? (
              <div className="mt-6 flex flex-wrap gap-3">
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-300">
                  <CheckCircle2 size={14} className="text-emerald-400" /> 1 Active Application
                </div>
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-300">
                  <CheckCircle2 size={14} className="text-emerald-400" /> Basic AI Matching
                </div>
              </div>
            ) : (
              <div className="mt-6 flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/30 rounded-lg px-3 py-1.5 text-xs font-bold text-emerald-300 w-fit">
                <Zap size={14} /> Premium Active
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="grid md:grid-cols-2 gap-6 pt-4">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id;
          
          return (
            <div 
              key={plan.id} 
              className={`relative rounded-2xl border-2 p-8 flex flex-col transition-all ${
                plan.popular && !isCurrent
                  ? "border-emerald-500 shadow-lg shadow-emerald-500/10"
                  : isCurrent
                    ? "border-gray-200 bg-gray-50"
                    : "border-gray-100 bg-white"
              }`}
            >
              {plan.popular && !isCurrent && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Most Popular
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                <div className="mt-4 flex items-baseline">
                  <span className="text-4xl font-extrabold text-gray-900">{plan.price}</span>
                  <span className="text-gray-500 font-medium ml-1">{plan.period}</span>
                </div>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-gray-600">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => !isCurrent && handleUpgrade(plan.id)}
                disabled={isCurrent || isProcessing}
                className={`w-full py-3 rounded-xl font-bold transition-all ${
                  isCurrent
                    ? "bg-gray-200 text-gray-500 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md hover:shadow-lg"
                }`}
              >
                {isProcessing && !isCurrent ? "Processing..." : plan.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Payment Methods & History */}
      <div className="pt-8 border-t border-gray-100 space-y-6">
        <div className="rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-gray-400" /> Payment Method
            </h3>
            <button className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">Update</button>
          </div>
          {currentPlan === "free" ? (
            <p className="text-sm text-gray-500">No payment method connected.</p>
          ) : (
            <div className="flex items-center gap-4">
              <div className="h-10 w-16 bg-gray-100 rounded flex items-center justify-center font-bold text-gray-800 italic">VISA</div>
              <div>
                <p className="text-sm font-medium text-gray-900">Visa ending in 4242</p>
                <p className="text-xs text-gray-500">Expires 12/2028</p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Billing History</h3>
          {currentPlan === "free" ? (
            <p className="text-sm text-gray-500">No invoices yet. Upgrade to Premium to see your billing history.</p>
          ) : (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <p className="text-sm font-medium text-gray-900">Premium Subscription</p>
                    <p className="text-xs text-gray-500">Oct {i}, 2026</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold text-gray-900">$9.00</span>
                    <button className="text-gray-400 hover:text-emerald-600"><Download size={16} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Danger Zone */}
      {currentPlan !== "free" && (
        <div className="pt-6">
          <Notice tone="amber">
            <strong>Cancelling your subscription</strong> will keep your premium features active until the end of your current billing period. After that, you will be moved to the Free plan and lose access to premium features.
            <button 
              onClick={handleCancel}
              className="mt-3 block text-sm font-bold text-rose-600 hover:underline"
            >
              Cancel Subscription
            </button>
          </Notice>
        </div>
      )}
    </div>
  );
}