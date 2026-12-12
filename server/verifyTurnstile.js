const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export async function verifyTurnstile(req, res, next) {
  const { captchaToken } = req.body || {};

  if (!captchaToken) {
    return res.status(400).json({
      code: "CAPTCHA_MISSING",
      message: "Security check token is required.",
    });
  }

  if (!process.env.TURNSTILE_SECRET) {
    console.error("TURNSTILE_SECRET is not set in the backend environment.");
    return res.status(500).json({
      code: "CAPTCHA_MISCONFIGURED",
      message: "Security check is not configured.",
    });
  }

  try {
    const body = new URLSearchParams();
    body.append("secret", process.env.TURNSTILE_SECRET); // 🔑 secret stays server-side
    body.append("response", captchaToken);
    if (req.ip) body.append("remoteip", req.ip);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const verifyRes = await fetch(SITEVERIFY, {
      method: "POST",
      body,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const result = await verifyRes.json();

    if (!result.success) {
      const codes = result["error-codes"] || [];
      const isExpired = codes.some((c) =>
        c === "timeout-or-duplicate" || c === "invalid-input-response"
      );
      return res.status(403).json({
        code: isExpired ? "CAPTCHA_EXPIRED" : "CAPTCHA_FAILED",
        message: isExpired
          ? "Security check expired. Please try again."
          : "Security check failed. Please try again.",
      });
    }

    req.turnstile = result;
    next();
  } catch (err) {
    console.error("Turnstile verification error:", err);
    return res.status(503).json({
      code: "CAPTCHA_UNAVAILABLE",
      message: "Security check temporarily unavailable. Please try again.",
    });
  }
}