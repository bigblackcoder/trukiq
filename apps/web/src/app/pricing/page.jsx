"use client";

import { useState, useEffect } from "react";
import { useSession } from "@auth/create/react";
import { Check, Zap, Building2, Rocket, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  initializeRevenueCat, 
  identifyUser, 
  getOfferings, 
  purchasePackage,
  hasActiveSubscription 
} from "@/utils/revenuecat";
import { 
  createCheckoutSession, 
  getSubscriptionPlan,
  STRIPE_PRICE_IDS 
} from "@/utils/stripe-subscriptions";

const PLANS = [
  {
    id: "free",
    name: "Free",
    description: "Try TrukIQ with limited features",
    price: 0,
    interval: "forever",
    features: [
      "1 truck",
      "3 load analyses per month",
      "Basic dashboard",
      "Community support",
    ],
    limitations: [
      "No AI recommendations",
      "No fuel optimization",
      "No route planning",
    ],
    cta: "Current Plan",
    popular: false,
  },
  {
    id: "pro",
    name: "Pro",
    description: "For owner-operators who want to maximize profits",
    price: 29,
    interval: "month",
    priceId: "price_pro_monthly", // Replace with actual Stripe Price ID
    features: [
      "Unlimited trucks",
      "Unlimited load analyses",
      "AI profit recommendations",
      "Fuel price optimization",
      "Route planning with grade intelligence",
      "Real-time telemetry",
      "Email support",
      "Mobile access",
    ],
    cta: "Start Pro Trial",
    popular: true,
  },
  {
    id: "fleet",
    name: "Fleet",
    description: "For fleet managers with multiple drivers",
    price: 99,
    interval: "month",
    priceId: "price_fleet_monthly", // Replace with actual Stripe Price ID
    features: [
      "Everything in Pro",
      "Up to 25 trucks",
      "Multi-user access",
      "Driver performance tracking",
      "Fleet analytics dashboard",
      "API access",
      "Priority support",
      "Custom integrations",
    ],
    cta: "Contact Sales",
    popular: false,
  },
];

export default function PricingPage() {
  const { data: session } = useSession();
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [offerings, setOfferings] = useState(null);
  const [hasPro, setHasPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const [useStripeFallback, setUseStripeFallback] = useState(false);

  useEffect(() => {
    async function setupSubscriptions() {
      try {
        // Try RevenueCat first
        const revenueCatInstance = await initializeRevenueCat();
        
        if (revenueCatInstance && session?.user?.id) {
          const identified = await identifyUser(session.user.id);
          if (identified) {
            const hasActive = await hasActiveSubscription("pro");
            setHasPro(hasActive);
            
            // Load offerings
            const offeringsData = await getOfferings();
            if (offeringsData?.current) {
              setOfferings(offeringsData.current);
              
              // Debug: Log available packages to help verify RevenueCat setup
              console.log("📦 RevenueCat Offerings:", offeringsData.current);
              console.log("📦 Available Packages:", offeringsData.current.availablePackages?.map(pkg => ({
                identifier: pkg.identifier,
                packageType: pkg.packageType,
                productId: pkg.storeProduct?.identifier,
                title: pkg.storeProduct?.title,
                price: pkg.storeProduct?.priceString
              })));
            } else {
              console.warn("⚠️ No RevenueCat offerings found. Falling back to Stripe.");
              setUseStripeFallback(true);
            }
          } else {
            console.warn("⚠️ Failed to identify user with RevenueCat. Falling back to Stripe.");
            setUseStripeFallback(true);
          }
        } else {
          console.warn("⚠️ RevenueCat not available. Using Stripe fallback.");
          setUseStripeFallback(true);
        }

        // Always check subscription plan from database (updated via Stripe webhooks)
        if (session?.user?.id) {
          const { plan } = await getSubscriptionPlan();
          if (plan === "pro" || plan === "fleet") {
            setHasPro(true);
          }
        }
      } catch (error) {
        console.error("Failed to setup subscriptions:", error);
        console.warn("⚠️ Falling back to Stripe checkout.");
        setUseStripeFallback(true);
      } finally {
        setLoading(false);
      }
    }

    setupSubscriptions();
  }, [session]);

  const handleSubscribe = async (plan) => {
    if (plan.id === "free") return;
    if (plan.id === "fleet") {
      window.location.href = "mailto:sales@trukiq.com?subject=Fleet Plan Inquiry";
      return;
    }

    if (!session?.user?.id) {
      alert("Please sign in to subscribe");
      return;
    }

    setLoadingPlan(plan.id);

    try {
      // If RevenueCat is not available or failed, use Stripe directly
      if (useStripeFallback || !offerings) {
        console.log("💳 Using Stripe checkout (RevenueCat fallback)");
        const priceId = STRIPE_PRICE_IDS[plan.id];
        
        if (!priceId) {
          throw new Error(`Price ID not found for plan: ${plan.id}`);
        }

        const result = await createCheckoutSession(
          priceId,
          session.user.id,
          session.user.email
        );

        if (result.success && result.url) {
          // Redirect to Stripe Checkout
          window.location.href = result.url;
        } else {
          throw new Error(result.error || "Failed to create checkout session");
        }
        return;
      }

      // Try RevenueCat first
      // Find the package in offerings
      if (!offerings) {
        const offeringsData = await getOfferings();
        if (!offeringsData?.current) {
          // Fallback to Stripe
          const priceId = STRIPE_PRICE_IDS[plan.id];
          if (priceId) {
            const result = await createCheckoutSession(
              priceId,
              session.user.id,
              session.user.email
            );
            if (result.success && result.url) {
              window.location.href = result.url;
            }
          }
          return;
        }
        setOfferings(offeringsData.current);
      }

      // Find package by identifier - using exact identifiers from RevenueCat
      const packageId = plan.id === "pro" ? "pro_monthly" : plan.id === "fleet" ? "fleet_monthly" : plan.id;
      
      const packageToPurchase = offerings?.availablePackages?.find(
        (pkg) => {
          const pkgId = pkg.identifier || "";
          const productId = pkg.storeProduct?.identifier || "";
          // Match by package identifier or product identifier
          return pkgId === packageId || productId === packageId;
        }
      );
      
      // Debug: Log what we're looking for and what we found
      console.log(`🔍 Looking for ${plan.id} plan...`, {
        lookingFor: packageId,
        availablePackages: offerings?.availablePackages?.map(pkg => ({
          identifier: pkg.identifier,
          productId: pkg.storeProduct?.identifier,
          packageType: pkg.packageType
        })),
        found: packageToPurchase ? {
          identifier: packageToPurchase.identifier,
          productId: packageToPurchase.storeProduct?.identifier
        } : null
      });

      if (!packageToPurchase) {
        // Fallback to Stripe if package not found
        console.log("💳 Package not found in RevenueCat, using Stripe fallback");
        const priceId = STRIPE_PRICE_IDS[plan.id];
        if (priceId) {
          const result = await createCheckoutSession(
            priceId,
            session.user.id,
            session.user.email
          );
          if (result.success && result.url) {
            window.location.href = result.url;
          } else {
            throw new Error(result.error || "Failed to create checkout session");
          }
        } else {
          throw new Error("Subscription plan not found. Please contact support.");
        }
      } else {
        const result = await purchasePackage(packageToPurchase);
        if (result.success) {
          alert("Subscription successful! Welcome to Pro.");
          setHasPro(true);
          window.location.reload();
        } else {
          // If RevenueCat purchase fails, try Stripe
          console.log("💳 RevenueCat purchase failed, trying Stripe fallback");
          const priceId = STRIPE_PRICE_IDS[plan.id];
          if (priceId) {
            const stripeResult = await createCheckoutSession(
              priceId,
              session.user.id,
              session.user.email
            );
            if (stripeResult.success && stripeResult.url) {
              window.location.href = stripeResult.url;
            } else {
              throw new Error(stripeResult.error || "Purchase failed");
            }
          } else {
            throw new Error(result.error || "Purchase failed");
          }
        }
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <div className="container mx-auto px-4 py-16 text-center">
        <Badge variant="secondary" className="mb-4">
          <Zap className="w-3 h-3 mr-1" />
          Launch Special
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          Simple, Transparent Pricing
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Start free, upgrade when you're ready. No hidden fees, cancel anytime.
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="container mx-auto px-4 pb-16">
        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {PLANS.map((plan) => (
            <Card
              key={plan.id}
              className={cn(
                "relative flex flex-col",
                plan.popular && "border-primary shadow-lg scale-105"
              )}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground">
                    Most Popular
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center pb-2">
                <div className="mx-auto mb-2 p-3 rounded-full bg-primary/10 w-fit">
                  {plan.id === "free" && <Rocket className="w-6 h-6 text-primary" />}
                  {plan.id === "pro" && <Zap className="w-6 h-6 text-primary" />}
                  {plan.id === "fleet" && <Building2 className="w-6 h-6 text-primary" />}
                </div>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col">
                {/* Price */}
                <div className="text-center mb-6">
                  <span className="text-4xl font-bold">${plan.price}</span>
                  {plan.price > 0 && (
                    <span className="text-muted-foreground">/{plan.interval}</span>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-3 mb-6 flex-1">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                  {plan.limitations?.map((limitation, i) => (
                    <li key={i} className="flex items-start gap-2 text-muted-foreground">
                      <span className="w-5 h-5 shrink-0 mt-0.5 text-center">-</span>
                      <span className="text-sm line-through">{limitation}</span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <Button
                  onClick={() => handleSubscribe(plan)}
                  disabled={
                    plan.id === "free" || 
                    loadingPlan === plan.id || 
                    loading ||
                    (plan.id === "pro" && hasPro)
                  }
                  variant={plan.popular ? "default" : "outline"}
                  className="w-full"
                  size="lg"
                >
                  {loadingPlan === plan.id ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : plan.id === "pro" && hasPro ? (
                    "Current Plan"
                  ) : (
                    plan.cta
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* FAQ / Trust Section */}
      <div className="container mx-auto px-4 pb-16">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4">Frequently Asked Questions</h2>
          <div className="text-left space-y-4">
            <div className="p-4 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">Can I cancel anytime?</h3>
              <p className="text-muted-foreground text-sm">
                Yes! Cancel your subscription anytime from your account settings.
                You'll keep access until the end of your billing period.
              </p>
            </div>
            <div className="p-4 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">Do you offer a free trial?</h3>
              <p className="text-muted-foreground text-sm">
                The Pro plan includes a 7-day free trial. Cancel before the trial
                ends and you won't be charged.
              </p>
            </div>
            <div className="p-4 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">What payment methods do you accept?</h3>
              <p className="text-muted-foreground text-sm">
                We accept all major credit cards (Visa, Mastercard, Amex) via secure
                payment processing powered by RevenueCat.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
