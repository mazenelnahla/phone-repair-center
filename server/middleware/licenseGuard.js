import { getLicenseStatus } from "../routes/license.js";

export function licenseGuardMiddleware(req, res, next) {
  try {
    const status = getLicenseStatus();
    if (status.status === "tampered") {
      return res.status(402).json({
        error: "Unauthorized license tampering was detected. Your license has been blocked. Contact the seller.",
        code: "LICENSE_TAMPERED",
      });
    }
    if (!status.licensed) {
      return res.status(402).json({
        error:
          status.status === "expired"
            ? "Subscription expired. Please renew your license."
            : "Application license required.",
        code: status.status === "expired" ? "LICENSE_EXPIRED" : "LICENSE_REQUIRED",
      });
    }
    return next();
  } catch (err) {
    console.error("License guard error:", err);
    return res.status(500).json({ error: "License verification failed" });
  }
}
