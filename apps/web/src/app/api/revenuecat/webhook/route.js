/**
 * RevenueCat Webhook Handler
 * Handles events from RevenueCat (subscription updates, cancellations, etc.)
 */

export async function POST(request) {
  try {
    const body = await request.json();
    const event = body.event;

    // Verify webhook signature if configured
    const webhookSecret = process.env.REVENUECAT_WEBHOOK_SECRET;
    if (webhookSecret) {
      // Add signature verification logic here if needed
    }

    console.log("RevenueCat webhook event:", event.type, event.app_user_id);

    // Handle different event types
    switch (event.type) {
      case "INITIAL_PURCHASE":
      case "RENEWAL":
      case "CANCELLATION":
      case "UNCANCELLATION":
      case "BILLING_ISSUE":
      case "SUBSCRIPTION_PAUSED":
      case "EXPIRATION":
        // Update user subscription status in your database
        // You can add database update logic here
        break;
      default:
        console.log("Unhandled event type:", event.type);
    }

    // Always return 200 to acknowledge receipt
    return Response.json({ received: true });
  } catch (error) {
    console.error("RevenueCat webhook error:", error);
    return Response.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}

