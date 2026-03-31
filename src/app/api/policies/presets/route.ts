import { NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Get permission presets from backend
 * GET /api/policies/presets
 */
export async function GET() {
  try {
    const session = await getSession();

    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Presets API] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }
    // ... rest of the file ...

    if (!isValidSession(session)) {
      console.warn("[Presets API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Presets API] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/access/permissions`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Presets API] GET failed:", data);
      return NextResponse.json(
        { error: data.message || "Failed to fetch presets" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    console.error("[Presets API] GET error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
