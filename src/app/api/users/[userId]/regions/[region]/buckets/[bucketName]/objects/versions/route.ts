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

// ============ CONSTANTS ============

const ERROR_SERVER_BASE_URL_NOT_CONFIGURED =
  "SERVER_BASE_URL not configured";

// ============ ROUTE HANDLER ============

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Bucket Object Versions API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn(
        "[Bucket Object Versions API] Invalid session"
      );
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await params;

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Bucket Object Versions API] SERVER_BASE_URL is not configured"
      );
      return NextResponse.json(
        { error: ERROR_SERVER_BASE_URL_NOT_CONFIGURED },
        { status: 500 }
      );
    }

    const url = new URL(req.url);
    const prefix = url.searchParams.get("prefix") || "";
    const keyMarker = url.searchParams.get("keyMarker") || "";
    const versionIdMarker =
      url.searchParams.get("versionIdMarker") || "";
    const maxKeys = url.searchParams.get("maxKeys") || "1000";

    const upstream = `${baseUrl.replace(
      /\/$/,
      ""
    )}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/versions?prefix=${encodeURIComponent(
      prefix
    )}&keyMarker=${encodeURIComponent(
      keyMarker
    )}&versionIdMarker=${encodeURIComponent(
      versionIdMarker
    )}&maxKeys=${encodeURIComponent(maxKeys)}`;

    const upstreamRes = await fetch(upstream, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const data = await upstreamRes.json();
    return NextResponse.json(data, { status: upstreamRes.status });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error(
      "[Bucket Object Versions API] Route error:",
      errorMessage
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ============ OPTIONS HANDLER (CORS preflight) ============

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
