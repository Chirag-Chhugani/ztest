import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

// ============ TYPE DEFINITIONS ============
interface RouteParams {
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
    )}/objects/share/${keyPath}`
  );

  // ✅ Preserve all query parameters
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

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Share Object API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Share Object API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName, objectKey } = await params;
    const keyPath = objectKey.map(encodeURIComponent).join("/");

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Share Object API] SERVER_BASE_URL is not configured"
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

    const upstreamRes = await fetch(upstream.toString(), {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    // ✅ Stream response directly
    const responseHeaders = new Headers();
    upstreamRes.headers.forEach((value, key) => {
      responseHeaders.set(key, value);
    });

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error("[Share Object API] Route error:", message);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
