/**
 * Demo mode / mocked data toggles (server-side)
 *
 * Production goal: NO simulated/demo data unless explicitly enabled.
 * - In non-production: allow demo data by default
 * - In production: only allow if ENABLE_DEMO_DATA === "true"
 */
export function isDemoDataEnabledServer() {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.ENABLE_DEMO_DATA === "true";
}


