"use client";

import { Navigate } from "react-router";

// Legacy/alias route:
// Stripe checkout used to redirect to `/dashboard?...` but this app's dashboard is `/`.
export default function DashboardAliasRoute() {
  return <Navigate to="/" replace />;
}


