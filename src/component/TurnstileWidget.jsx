import { forwardRef } from "react";
import { Turnstile } from "@marsidev/react-turnstile";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY; // 🔑 read from .env

export default forwardRef(function TurnstileWidget(
  { onVerify, onError, onExpire },
  ref
) {
  if (!SITE_KEY) {
    console.error("VITE_TURNSTILE_SITE_KEY is missing from .env");
    return (
      <p className="text-xs text-rose-600">
        Security check is not configured. Please contact support.
      </p>
    );
  }

  return (
    <div className="flex justify-center">
      <Turnstile
        ref={ref}
        siteKey={SITE_KEY}
        options={{ theme: "light", size: "flexible", appearance: "always" }}
        onSuccess={(token) => onVerify?.(token)}
        onError={() => onError?.("Security check failed. Please try again.")}
        onExpire={() => onExpire?.()}
      />
    </div>
  );
});