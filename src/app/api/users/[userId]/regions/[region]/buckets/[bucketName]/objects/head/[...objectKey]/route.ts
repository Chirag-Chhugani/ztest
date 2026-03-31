import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";

// ============ TYPE DEFINITIONS ============

interface RouteParams {
  userId: string;
  region: string;
  bucketName: string;
  objectKey: string[];
}

interface RouteContext {
  params: Promise<RouteParams>;
}

// ============ CONSTANTS ============

const ERROR_SERVER_BASE_URL_NOT_CONFIGURED =
  "SERVER_BASE_URL not configured";

// ============ HELPER FUNCTIONS ============

const buildUpstreamUrl = (
  baseUrl: string,
  userId: string,
  region: string,
  bucketName: string,
  keyPath: string,
  searchParams: URLSearchParams
): URL => {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  const upstream = new URL(
    `${normalizedBase}/api/users/${encodeURIComponent(
      userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/head/${keyPath}`
  );

  searchParams.forEach((value, key) => {
    upstream.searchParams.set(key, value);
  });

  return upstream;
};

// ============ ROUTE HANDLER ============

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: RouteContext
): Promise<Response> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Head Object API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Head Object API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { userId, region, bucketName, objectKey } = await params;

    // ✅ Enforce path user === session user
    if (session.userId !== userId) {
      console.warn(
        "[Head Object API] Forbidden: user mismatch",
        { pathUser: userId, sessionUser: session.userId }
      );
      return NextResponse.json(
        { error: "Forbidden" },
        { status: 403 }
      );
    }

    const keyPath = objectKey.map(encodeURIComponent).join("/");

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Head Object API] SERVER_BASE_URL is not configured"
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
      bucketName,
      keyPath,
      req.nextUrl.searchParams
    );

    const upstreamRes = await fetch(upstream, {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();
    const responseBody = text || "{}";

    return new Response(responseBody, {
      status: upstreamRes.ok ? 200 : upstreamRes.status,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error(
      "[Head Object API] Route error:",
      errorMessage
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
