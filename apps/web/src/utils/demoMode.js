/**
 * Demo mode / mocked data toggles (client-side)
 *
 * Production goal: NO mocked data unless explicitly enabled.
 * - In dev: allow mocked data by default
 * - In prod: only allow if NEXT_PUBLIC_ENABLE_DEMO_DATA === "true"
 */

export function isDemoDataEnabled() {
  // Vite exposes DEV/PROD booleans
  if (import.meta.env?.DEV) return true;
  return import.meta.env?.NEXT_PUBLIC_ENABLE_DEMO_DATA === "true";
}


