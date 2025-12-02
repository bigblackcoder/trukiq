/**
 * AI Settings API
 * Story 6.9: Personalization Settings
 *
 * GET /api/ai/settings - Get all AI settings
 * PUT /api/ai/settings - Update settings by section
 */

import sql from "@/app/api/utils/sql";

const DEFAULT_SETTINGS = {
  equipment: {
    truck_class: "Class 8",
    equipment_type: "Dry Van",
    engine_size: "",
    year: "",
    avg_mpg: "",
  },
  costs: {
    fuel_price_per_gallon: "",
    cost_per_mile: "",
    driver_pay_per_mile: "",
    insurance_per_mile: "",
    maintenance_per_mile: "",
  },
  routes: {
    home_base: "",
    preferred_corridors: [],
    max_deadhead_miles: "",
    avoid_regions: [],
  },
  onboarding_completed: false,
};

export async function GET(request) {
  try {
    // Auth check
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get user settings
    const result = await sql`
      SELECT
        equipment_settings,
        cost_settings,
        route_settings,
        onboarding_completed
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    if (result.length === 0) {
      return Response.json({
        success: true,
        data: DEFAULT_SETTINGS,
      });
    }

    const row = result[0];

    const parseJson = (val) => {
      if (!val) return {};
      return typeof val === "string" ? JSON.parse(val) : val;
    };

    return Response.json({
      success: true,
      data: {
        equipment: { ...DEFAULT_SETTINGS.equipment, ...parseJson(row.equipment_settings) },
        costs: { ...DEFAULT_SETTINGS.costs, ...parseJson(row.cost_settings) },
        routes: { ...DEFAULT_SETTINGS.routes, ...parseJson(row.route_settings) },
        onboarding_completed: row.onboarding_completed || false,
      },
    });

  } catch (error) {
    console.error("Settings fetch error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    // Auth check
    const { auth } = await import("@/auth");
    const session = await auth(request);

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: { code: "UNAUTHORIZED", message: "Authentication required" } },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();
    const { section, ...values } = body;

    if (!section || !["equipment", "costs", "routes", "onboarding"].includes(section)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid section" } },
        { status: 400 }
      );
    }

    // Get existing settings
    const existing = await sql`
      SELECT
        equipment_settings,
        cost_settings,
        route_settings,
        onboarding_completed
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    const parseJson = (val) => {
      if (!val) return {};
      return typeof val === "string" ? JSON.parse(val) : val;
    };

    let currentSettings = {
      equipment: DEFAULT_SETTINGS.equipment,
      costs: DEFAULT_SETTINGS.costs,
      routes: DEFAULT_SETTINGS.routes,
      onboarding_completed: false,
    };

    if (existing.length > 0) {
      currentSettings = {
        equipment: { ...DEFAULT_SETTINGS.equipment, ...parseJson(existing[0].equipment_settings) },
        costs: { ...DEFAULT_SETTINGS.costs, ...parseJson(existing[0].cost_settings) },
        routes: { ...DEFAULT_SETTINGS.routes, ...parseJson(existing[0].route_settings) },
        onboarding_completed: existing[0].onboarding_completed || false,
      };
    }

    // Update the specific section
    if (section === "equipment") {
      currentSettings.equipment = { ...currentSettings.equipment, ...values };
    } else if (section === "costs") {
      currentSettings.costs = { ...currentSettings.costs, ...values };
    } else if (section === "routes") {
      currentSettings.routes = { ...currentSettings.routes, ...values };
    } else if (section === "onboarding") {
      currentSettings.onboarding_completed = values.completed || false;
    }

    // Upsert settings
    await sql`
      INSERT INTO ai_user_settings (
        user_id,
        equipment_settings,
        cost_settings,
        route_settings,
        onboarding_completed,
        updated_at
      ) VALUES (
        ${userId},
        ${JSON.stringify(currentSettings.equipment)}::jsonb,
        ${JSON.stringify(currentSettings.costs)}::jsonb,
        ${JSON.stringify(currentSettings.routes)}::jsonb,
        ${currentSettings.onboarding_completed},
        NOW()
      )
      ON CONFLICT (user_id)
      DO UPDATE SET
        equipment_settings = ${JSON.stringify(currentSettings.equipment)}::jsonb,
        cost_settings = ${JSON.stringify(currentSettings.costs)}::jsonb,
        route_settings = ${JSON.stringify(currentSettings.routes)}::jsonb,
        onboarding_completed = ${currentSettings.onboarding_completed},
        updated_at = NOW()
    `;

    return Response.json({
      success: true,
      data: currentSettings,
    });

  } catch (error) {
    console.error("Settings update error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
