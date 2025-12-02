/**
 * Goals API
 * Story 6.7: Goal Setting Component
 *
 * GET /api/ai/insights/goals - Get user goals
 * PUT /api/ai/insights/goals - Update a goal
 */

import sql from "@/app/api/utils/sql";

const DEFAULT_GOALS = [
  {
    id: "monthly_profit",
    name: "Monthly Profit",
    target: 5000,
    current: 0,
    unit: "$",
    period: "month",
  },
  {
    id: "trips_per_week",
    name: "Trips Per Week",
    target: 5,
    current: 0,
    unit: "trips",
    period: "week",
  },
  {
    id: "avg_rpm",
    name: "Average $/Mile",
    target: 2.50,
    current: 0,
    unit: "$/mi",
    period: "month",
  },
];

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

    // Get stored goals
    const result = await sql`
      SELECT goals
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    let goals = DEFAULT_GOALS;

    if (result.length > 0 && result[0].goals) {
      const storedGoals = typeof result[0].goals === "string"
        ? JSON.parse(result[0].goals)
        : result[0].goals;

      // Merge stored with defaults
      goals = DEFAULT_GOALS.map((defaultGoal) => {
        const stored = storedGoals.find((g) => g.id === defaultGoal.id);
        return stored ? { ...defaultGoal, ...stored } : defaultGoal;
      });
    }

    // Calculate current progress
    goals = await calculateGoalProgress(userId, goals);

    return Response.json({
      success: true,
      data: goals,
    });

  } catch (error) {
    console.error("Goals fetch error:", error);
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
    const { goal_id, target } = body;

    if (!goal_id || target === undefined) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "goal_id and target required" } },
        { status: 400 }
      );
    }

    // Validate goal ID
    const validIds = DEFAULT_GOALS.map((g) => g.id);
    if (!validIds.includes(goal_id)) {
      return Response.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid goal_id" } },
        { status: 400 }
      );
    }

    // Get existing goals
    const existing = await sql`
      SELECT goals
      FROM ai_user_settings
      WHERE user_id = ${userId}
    `;

    let goals = DEFAULT_GOALS;

    if (existing.length > 0 && existing[0].goals) {
      goals = typeof existing[0].goals === "string"
        ? JSON.parse(existing[0].goals)
        : existing[0].goals;
    }

    // Update the specific goal
    const goalIndex = goals.findIndex((g) => g.id === goal_id);
    if (goalIndex >= 0) {
      goals[goalIndex].target = target;
    } else {
      const defaultGoal = DEFAULT_GOALS.find((g) => g.id === goal_id);
      goals.push({ ...defaultGoal, target });
    }

    const goalsJson = JSON.stringify(goals);

    // Upsert goals
    await sql`
      INSERT INTO ai_user_settings (user_id, goals, updated_at)
      VALUES (${userId}, ${goalsJson}::jsonb, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET
        goals = ${goalsJson}::jsonb,
        updated_at = NOW()
    `;

    // Calculate current progress
    const updatedGoals = await calculateGoalProgress(userId, goals);

    return Response.json({
      success: true,
      data: updatedGoals,
    });

  } catch (error) {
    console.error("Goals update error:", error);
    return Response.json(
      { success: false, error: { code: "SERVER_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

/**
 * Calculate current progress for each goal
 */
async function calculateGoalProgress(userId, goals) {
  const now = new Date();

  // Monthly stats
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthlyStats = await sql`
    SELECT
      COALESCE(SUM(tc.actual_profit), 0) as total_profit,
      COALESCE(AVG(tc.actual_rate_per_mile), 0) as avg_rpm
    FROM trip_completions tc
    JOIN load_predictions lp ON tc.prediction_id = lp.id
    WHERE lp.user_id = ${userId}
      AND tc.created_at >= ${monthStart.toISOString()}::timestamp
  `;

  // Weekly stats
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const weeklyStats = await sql`
    SELECT COUNT(*) as trip_count
    FROM trip_completions tc
    JOIN load_predictions lp ON tc.prediction_id = lp.id
    WHERE lp.user_id = ${userId}
      AND tc.created_at >= ${weekStart.toISOString()}::timestamp
  `;

  return goals.map((goal) => {
    let current = 0;

    switch (goal.id) {
      case "monthly_profit":
        current = parseFloat(monthlyStats[0]?.total_profit) || 0;
        break;
      case "trips_per_week":
        current = parseInt(weeklyStats[0]?.trip_count) || 0;
        break;
      case "avg_rpm":
        current = parseFloat(monthlyStats[0]?.avg_rpm) || 0;
        break;
    }

    return { ...goal, current };
  });
}
