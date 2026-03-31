import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

// ============ TYPE DEFINITIONS ============

interface RouteParams {
  region: string;
  bucketName: string;
}

interface RouteContext {
  params: Promise<RouteParams>;
}

interface CorsRule {
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders?: string[];
  exposedHeaders?: string[];
  maxAgeSeconds?: number;
}

interface CorsPayload {
  corsRules: CorsRule[];
}

// ============ CONSTANTS ============

export const runtime = "nodejs";

// ============ HELPER FUNCTIONS ============

function buildUpstreamCorsURL(
  userId: string,
  region: string,
  bucketName: string
): string {
  const base = env.SERVER_BASE_URL;
  if (!base) {
    throw new Error("SERVER_BASE_URL is not configured");
  }

  const normalized = base.replace(/\/$/, "");
  return `${normalized}/api/users/${encodeURIComponent(
    userId
  )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
    bucketName
  )}/cors`;
}

// ============ ROUTE HANDLERS ============

export async function GET(
  req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[CORS API][GET] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[CORS API][GET] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await context.params;

    const upstreamUrl = buildUpstreamCorsURL(
      session.userId,
      region,
      bucketName
    );

    const upstreamRes = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();
    return new NextResponse(text || "{}", { status: upstreamRes.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unable to fetch CORS config";

    console.error("[CORS API][GET] Error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PUT(
  req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[CORS API][PUT] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    if (!isValidSession(session)) {
      console.warn("[CORS API][PUT] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await context.params;

    let body: CorsPayload;
    try {
      const rawBody = (await req.json()) as Partial<CorsPayload>;

      if (!rawBody || !Array.isArray(rawBody.corsRules)) {
        return NextResponse.json(
          { error: "Invalid payload: { corsRules: CorsRule[] } expected" },
          { status: 400 }
        );
      }

      body = rawBody as CorsPayload;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const upstreamUrl = buildUpstreamCorsURL(
      session.userId,
      region,
      bucketName
    );

    const upstreamRes = await fetch(upstreamUrl, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await upstreamRes.text();
    return new NextResponse(text || "{}", { status: upstreamRes.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to update CORS";

    console.error("[CORS API][PUT] Error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[CORS API][DELETE] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    if (!isValidSession(session)) {
      console.warn("[CORS API][DELETE] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await context.params;

    const upstreamUrl = buildUpstreamCorsURL(
      session.userId,
      region,
      bucketName
    );

    const upstreamRes = await fetch(upstreamUrl, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();
    return new NextResponse(text || "{}", { status: upstreamRes.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to delete CORS";

    console.error("[CORS API][DELETE] Error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
