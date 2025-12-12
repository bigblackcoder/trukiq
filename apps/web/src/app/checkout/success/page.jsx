"use client";

import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2 } from "lucide-react";

export default function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = useMemo(() => searchParams.get("session_id"), [searchParams]);
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (countdown === 0) {
      window.location.href = "/";
    }
  }, [countdown]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      <div className="container mx-auto px-4 py-16 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-6 h-6 text-green-600" />
              Payment successful
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Thanks — your subscription is being activated. You can go back to the app now.
            </p>

            {sessionId ? (
              <p className="text-sm text-muted-foreground break-all">
                <span className="font-medium">Checkout session:</span> {sessionId}
              </p>
            ) : null}

            <div className="flex items-center gap-3">
              <Button asChild>
                <Link to="/">Go to Dashboard</Link>
              </Button>
              <span className="text-sm text-muted-foreground">
                Redirecting in {countdown}s…
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}


