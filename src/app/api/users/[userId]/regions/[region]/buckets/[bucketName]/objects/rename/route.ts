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

interface RenameRequestBody {
  sourceKey: string;
  destinationKey: string;
  sourceVersionId?: string;
}

// ============ CONSTANTS ============
const ERROR_SERVER_BASE_URL_NOT_CONFIGURED =
  "SERVER_BASE_URL not configured";

// ============ HELPERS ============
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
    )}/objects/rename`
  );
};

// ============ ROUTE HANDLER ============
export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: RouteContext
): Promise<Response | NextResponse> {
  try {
    const session = await getSession();

    // ✅ Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Rename Object API] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Rename Object API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await params;

    // ✅ Parse & validate body
    const body = (await req.json()) as RenameRequestBody;

    if (!body?.sourceKey || !body?.destinationKey) {
      return NextResponse.json(
        {
          error: "sourceKey and destinationKey are required",
        },
        { status: 400 }
      );
    }

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Rename Object API] SERVER_BASE_URL is not configured"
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
      method: "POST",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!upstreamRes.ok) {
      const errorText = await upstreamRes.text();
      console.error(
        "[Rename Object API] Upstream error:",
        errorText
      );

      return NextResponse.json(
        { error: "Rename failed", details: errorText },
        { status: upstreamRes.status }
      );
    }

    // ✅ Success passthrough
    return NextResponse.json({ ok: true });
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    console.error(
      "[Rename Object API] Route error:",
      errorMessage
    );

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
