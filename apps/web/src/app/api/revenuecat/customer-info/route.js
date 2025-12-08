/**
 * RevenueCat Customer Info API
 * Fetches customer subscription information from RevenueCat
 */

export async function GET(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const apiKey = process.env.REVENUECAT_SECRET_API_KEY;

    if (!apiKey) {
      return Response.json(
        { success: false, error: "RevenueCat API key not configured" },
        { status: 500 }
      );
    }

    // Fetch customer info from RevenueCat REST API
    const response = await fetch(
      `https://api.revenuecat.com/v1/subscribers/${userId}`,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return Response.json(
        {
          success: false,
          error: errorData.message || "Failed to fetch customer info",
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    return Response.json({
      success: true,
      data: data.subscriber || data,
    });
  } catch (error) {
    console.error("RevenueCat customer info error:", error);
    return Response.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

