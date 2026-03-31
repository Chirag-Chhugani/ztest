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
  "SERVER_BASE_URL is not configured on the server";
const ERROR_UPLOAD_PLAN_FAILED = "Failed to create upload plan";
const ERROR_UPSTREAM_UPLOAD_PLAN = "Upstream upload-plan error";

// ============ HELPER FUNCTIONS ============

const buildUpstreamUrl = (
  baseUrl: string,
  userId: string,
  region: string,
  bucketName: string
): string => {
  const normalizedBase = baseUrl.replace(/\/$/, "");
  return `${normalizedBase}/api/users/${encodeURIComponent(
    userId
  )}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(
    bucketName
  )}/objects/upload-plan`;
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return ERROR_UPSTREAM_UPLOAD_PLAN;
};

// ============ ROUTE HANDLER ============

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Upload Plan API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Upload Plan API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await params;

    // Validate environment configuration
    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Upload Plan API] SERVER_BASE_URL is not configured"
      );
      return NextResponse.json(
        { error: ERROR_SERVER_BASE_URL_NOT_CONFIGURED },
        { status: 500 }
      );
    }

    const upstreamUrl = buildUpstreamUrl(
      baseUrl,
      session.userId,
      region,
      bucketName
    );

    const body = await req.text();

    const upstreamRes = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body,
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error(
        `[Upload Plan API] Upstream failed (${upstreamRes.status}):`,
        text
      );
      return new NextResponse(text || ERROR_UPLOAD_PLAN_FAILED, {
        status: upstreamRes.status,
        headers: {
          "content-type": "application/json",
        },
      });
    }

    return new NextResponse(text || "{}", {
      status: 200,
      headers: {
        "content-type": "application/json",
      },
    });
  } catch (error: unknown) {
    const message = getErrorMessage(error);

    console.error("[Upload Plan API] Route error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
