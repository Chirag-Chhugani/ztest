// app/api/users/[userId]/regions/[region]/buckets/[bucketName]/objects/[...objectKey]/route.ts

import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

/**
 * DELETE Object API Route (supports versioning)
 *
 * Examples:
 *  DELETE /api/users/:userId/regions/:region/buckets/:bucketName/objects/path/to/file.txt
 *  DELETE /api/users/:userId/regions/:region/buckets/:bucketName/objects/path/to/file.txt?versionId=abc123
 */

export async function DELETE(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{
      region: string;
      bucketName: string;
      objectKey: string[];
    }>;
  }
) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn(
        "[Delete Object API] Session has refresh token error"
      );
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Delete Object API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    const { region, bucketName, objectKey } = await params;

    const versionId = req.nextUrl.searchParams.get("versionId");
    const fullObjectKey = objectKey.join("/");

    const serverBase = env.SERVER_BASE_URL;
    if (!serverBase) {
      console.error(
        "[Delete Object API] SERVER_BASE_URL not configured"
      );
      return NextResponse.json(
        { message: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const targetUrl = `${serverBase.replace(
      /\/$/,
      ""
    )}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/${encodeURIComponent(fullObjectKey)}${
      versionId ? `?versionId=${encodeURIComponent(versionId)}` : ""
    }`;

    const response = await fetch(targetUrl, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        { message: errorData.message || "Failed to delete object" },
        { status: response.status }
      );
    }

    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: 200 });
  } catch (error: unknown) {
    console.error(
      "[Delete Object API] Internal error:",
      error
    );

    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
