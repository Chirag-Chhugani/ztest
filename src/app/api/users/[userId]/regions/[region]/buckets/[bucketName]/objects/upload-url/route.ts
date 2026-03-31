// app/api/users/[userId]/regions/[region]/buckets/[bucketName]/objects/upload-url/route.ts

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

interface UploadUrlRequest {
  key: string;
  contentType: string;
  expiresIn?: number;
}

// ============ ROUTE HANDLER ============

export async function POST(
  request: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: Handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Upload URL API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn(
        "[Upload URL API] Invalid session"
      );
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName } = await context.params;

    const body = (await request.json()) as Partial<UploadUrlRequest>;
    const { key, contentType, expiresIn = 900 } = body;

    if (!key || !contentType) {
      return NextResponse.json(
        { error: "Missing required fields: key and contentType" },
        { status: 400 }
      );
    }

    const baseUrl = env.SERVER_BASE_URL;
    if (!baseUrl) {
      console.error(
        "[Upload URL API] SERVER_BASE_URL is not configured"
      );
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const backendUrl = `${baseUrl.replace(
      /\/$/,
      ""
    )}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/upload-url`;

    const backendResponse = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify({
        key,
        contentType,
        expiresIn,
      }),
      cache: "no-store",
    });

    const responseText = await backendResponse.text();
    let responseData: unknown;

    try {
      responseData = responseText ? JSON.parse(responseText) : null;
    } catch (parseError) {
      console.error(
        "[Upload URL API] Failed to parse backend response",
        parseError
      );
      return NextResponse.json(
        { error: "Invalid response from backend" },
        { status: 500 }
      );
    }

    if (!backendResponse.ok) {
      return NextResponse.json(
        responseData || { error: "Failed to get upload URL" },
        { status: backendResponse.status }
      );
    }

    // ✅ Return presigned URL
    return NextResponse.json(responseData);
  } catch (error: unknown) {
    console.error("[Upload URL API] Route error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
