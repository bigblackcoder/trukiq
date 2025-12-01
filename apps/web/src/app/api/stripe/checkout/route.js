// Price IDs for each plan (create these in Stripe Dashboard)
const PRICE_IDS = {
  price_pro_monthly: process.env.STRIPE_PRO_PRICE_ID || "price_pro_monthly",
  price_fleet_monthly: process.env.STRIPE_FLEET_PRICE_ID || "price_fleet_monthly",
};

// Lazy-load Stripe to avoid SSR issues with crypto-browserify
let stripeInstance = null;
async function getStripe() {
  if (!stripeInstance && process.env.STRIPE_SECRET_KEY) {
    const { default: Stripe } = await import("stripe");
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16",
    });
  }
  return stripeInstance;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { priceId, email } = body;

    // Validate required fields
    if (!priceId) {
      return Response.json(
        { error: "Price ID is required" },
        { status: 400 }
      );
    }

    // Check if Stripe is configured
    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("STRIPE_SECRET_KEY is not configured");
      return Response.json(
        {
          error: "Payment system is not configured. Please contact support.",
          debug: "Missing STRIPE_SECRET_KEY"
        },
        { status: 500 }
      );
    }

    // Get Stripe instance
    const stripe = await getStripe();
    if (!stripe) {
      return Response.json(
        { error: "Failed to initialize payment system" },
        { status: 500 }
      );
    }

    // Get the actual Stripe price ID
    const stripePriceId = PRICE_IDS[priceId] || priceId;

    // Determine success/cancel URLs
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
                    process.env.AUTH_URL?.replace("/api/auth", "") ||
                    "http://localhost:3001";

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: stripePriceId,
          quantity: 1,
        },
      ],
      customer_email: email || undefined,
      success_url: `${baseUrl}/dashboard?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/pricing?canceled=true`,
      subscription_data: {
        trial_period_days: 7, // 7-day free trial
        metadata: {
          source: "trukiq_web",
        },
      },
      metadata: {
        source: "trukiq_pricing_page",
      },
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);

    // Handle Stripe-specific errors
    if (error.type === "StripeInvalidRequestError") {
      return Response.json(
        { error: error.message },
        { status: 400 }
      );
    }

    return Response.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
