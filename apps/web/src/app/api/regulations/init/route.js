/**
 * Regulations Initialization API
 * 
 * POST /api/regulations/init - Initialize regulations database
 * Runs the SQL migration to create tables and seed default data
 */

import sql from "@/app/api/utils/sql";
import { readFileSync } from "fs";
import { join } from "path";

export async function POST(request) {
  try {
    const { auth } = await import("@/auth");
    const session = await auth();

    if (!session?.user?.id) {
      return Response.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    // Check if user is admin (you may want to add proper admin check)
    // For now, allow any authenticated user to initialize

    // Read and execute the SQL migration
    // Try multiple possible paths
    const possiblePaths = [
      join(process.cwd(), "apps/web/scripts/create-regulations-tables.sql"),
      join(process.cwd(), "scripts/create-regulations-tables.sql"),
      join(__dirname, "../../../../scripts/create-regulations-tables.sql"),
    ];

    let sqlScript = null;
    for (const sqlPath of possiblePaths) {
      try {
        sqlScript = readFileSync(sqlPath, "utf-8");
        break;
      } catch (error) {
        // Try next path
        continue;
      }
    }

    if (!sqlScript) {
      return Response.json(
        { success: false, error: "Could not find SQL migration file" },
        { status: 500 }
      );
    }

    // Split by semicolons and execute each statement
    const statements = sqlScript
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith("--"));

    const results = [];
    for (const statement of statements) {
      try {
        // Skip CREATE OR REPLACE FUNCTION statements as they need special handling
        if (statement.includes("CREATE OR REPLACE FUNCTION")) {
          // Execute function creation separately
          await sql.unsafe(statement);
          results.push({ statement: "function", success: true });
        } else if (statement.trim().length > 0) {
          await sql.unsafe(statement);
          results.push({ statement: statement.substring(0, 50) + "...", success: true });
        }
      } catch (error) {
        // Some statements may fail if tables already exist - that's okay
        if (error.message.includes("already exists")) {
          results.push({ statement: statement.substring(0, 50) + "...", success: true, note: "already exists" });
        } else {
          results.push({ statement: statement.substring(0, 50) + "...", success: false, error: error.message });
        }
      }
    }

    return Response.json({
      success: true,
      message: "Regulations database initialized",
      results,
    });
  } catch (error) {
    console.error("Error initializing regulations:", error);
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

