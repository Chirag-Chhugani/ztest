import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

// ============ TYPE DEFINITIONS ============

interface RouteContext {
  params: Promise<{
    region: string;
    bucketName: string;
  }>;
}

// ============ CONSTANTS ============

const ERROR_SERVER_BASE_URL_NOT_CONFIGURED =
  "SERVER_BASE_URL not configured";

const buildUpstreamUrl = (
  baseUrl: string,
  userId: string,
  region: string,
  bucketName: string
): URL => {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  return new URL(
    `${normalizedBase}/api/users/${encodeURIComponent(
      userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
      bucketName
    )}/objects`
  );
};

// ============ ROUTE HANDLER ============

export const runtime = "nodejs";

export async function DELETE(
  _req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Bucket Objects DELETE] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn(
        "[Bucket Objects DELETE] Invalid session"
      );
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await context.params;

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Bucket Objects DELETE] SERVER_BASE_URL is not configured"
      );
      return NextResponse.json(
        { error: ERROR_SERVER_BASE_URL_NOT_CONFIGURED },
        { status: 500 }
      );
    }

    const upstream = buildUpstreamUrl(
      baseUrl,
      session.userId,
      region,
      bucketName
    );

    const upstreamRes = await fetch(upstream, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!upstreamRes.ok) {
      const text = await upstreamRes.text();
      console.error(
        "[Bucket Objects DELETE] Upstream delete failed:",
        text
      );
      return NextResponse.json(
        { error: text || "Failed to delete object" },
        { status: upstreamRes.status }
      );
    }

    return NextResponse.json(
      { message: "Object deleted successfully" },
      { status: 200 }
    );
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error(
      "[Bucket Objects DELETE] Route error:",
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
      "Access-Control-Allow-Methods": "DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
