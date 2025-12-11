/**
 * Stripe Webhook Handler
 * Updates subscription plan in database when Stripe events occur
 * 
 * Events handled:
 * - checkout.session.completed: User completed checkout
 * - customer.subscription.created: Subscription created
 * - customer.subscription.updated: Subscription updated
 * - customer.subscription.deleted: Subscription cancelled
 */

import sql from "@/app/api/utils/sql";

// Lazy-load Stripe to avoid SSR issues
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

// Map Stripe price IDs to our plan names
const PRICE_TO_PLAN = {
  "price_1ScgJ2PHSQunmUpnMO8E6baS": "pro", // TrukIQ Pro
  "price_1ScgJWPHSQunmUpnJ1UYlwMV": "fleet", // TrukIQ Fleet
};

/**
 * Update user's subscription plan in database
 */
async function updateUserPlan(userId, plan) {
  try {
    await sql`
      UPDATE users
      SET subscription_plan = ${plan}, updated_at = NOW()
      WHERE auth_user_id = ${userId}
    `;
    console.log(`✅ Updated user ${userId} to plan: ${plan}`);
  } catch (error) {
    console.error(`❌ Failed to update user ${userId} plan:`, error);
    throw error;
  }
}

/**
 * Get plan from subscription
 */
function getPlanFromSubscription(subscription) {
  if (!subscription?.items?.data?.[0]?.price?.id) {
    return null;
  }
  
  const priceId = subscription.items.data[0].price.id;
  return PRICE_TO_PLAN[priceId] || null;
}

export async function POST(request) {
  try {
    const stripe = await getStripe();
    if (!stripe) {
      console.error("Stripe not configured");
      return Response.json(
        { error: "Stripe not configured" },
        { status: 500 }
      );
    }

    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      return Response.json(
        { error: "Missing stripe-signature header" },
        { status: 400 }
      );
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET not configured");
      return Response.json(
        { error: "Webhook secret not configured" },
        { status: 500 }
      );
    }

    // Verify webhook signature
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err.message);
      return Response.json(
        { error: `Webhook Error: ${err.message}` },
        { status: 400 }
      );
    }

    // Handle different event types
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.metadata?.user_id;
        
        if (!userId) {
          console.warn("No user_id in checkout session metadata");
          break;
        }

        // Get subscription to determine plan
        if (session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(session.subscription);
          const plan = getPlanFromSubscription(subscription);
          
          if (plan) {
            await updateUserPlan(userId, plan);
          } else {
            console.warn(`Could not determine plan for subscription ${session.subscription}`);
          }
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object;
        const userId = subscription.metadata?.user_id;
        
        if (!userId) {
          // Try to get from customer metadata
          const customer = await stripe.customers.retrieve(subscription.customer);
          if (customer.metadata?.user_id) {
            const plan = getPlanFromSubscription(subscription);
            if (plan) {
              await updateUserPlan(customer.metadata.user_id, plan);
            }
          } else {
            console.warn("No user_id in subscription or customer metadata");
          }
          break;
        }

        const plan = getPlanFromSubscription(subscription);
        if (plan) {
          await updateUserPlan(userId, plan);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const userId = subscription.metadata?.user_id;
        
        if (!userId) {
          const customer = await stripe.customers.retrieve(subscription.customer);
          if (customer.metadata?.user_id) {
            await updateUserPlan(customer.metadata.user_id, "free");
          }
          break;
        }

        // Set plan to free when subscription is cancelled
        await updateUserPlan(userId, "free");
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error);
    return Response.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

