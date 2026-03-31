import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Helper to get normalized base URL
 */
function getBaseUrl(): string | null {
  const base = env.SERVER_BASE_URL;
  if (!base) {
    console.error("[Policies API] SERVER_BASE_URL not configured");
    return null;
  }
  return base.replace(/\/$/, "");
}

/**
 * Helper to validate session and return error response if invalid
 */
async function validateSession() {
  const session = await getSession();

  if (session?.error === "RefreshAccessTokenError") {
    console.warn("[Policies API] Session expired");
    return {
      error: NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      ),
      session: null,
    };
  }

  if (!isValidSession(session)) {
    console.warn("[Policies API] Invalid session");
    return {
      error: NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      ),
      session: null,
    };
  }

  return { error: null, session };
}

/**
 * List access rules
 * GET /api/policies?bucket=xxx&region=xxx (bucket scoped)
 * GET /api/policies?cursor=...&limit=... (owner-wide)
 */
export async function GET(req: NextRequest) {
  try {
    const { error, session } = await validateSession();
    if (error) return error;

    const baseUrl = getBaseUrl();
    if (!baseUrl) {
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const bucketName = req.nextUrl.searchParams.get("bucket");
    const region = req.nextUrl.searchParams.get("region");
    const cursor = req.nextUrl.searchParams.get("cursor");
    const limit = req.nextUrl.searchParams.get("limit");
    const status = req.nextUrl.searchParams.get("status");
    const q = req.nextUrl.searchParams.get("q");
    const syncMode = req.nextUrl.searchParams.get("sync_mode");

    let url: string;

    if (bucketName && region) {
      // Bucket-scoped mode
      url = `${baseUrl}/api/buckets/${encodeURIComponent(bucketName)}/access?region=${encodeURIComponent(region)}&include_external=true`;
    } else if (!bucketName && !region) {
      // Owner-wide mode
      const params = new URLSearchParams();
      if (cursor) params.set("cursor", cursor);
      if (limit) params.set("limit", limit);
      if (status && status !== "all") params.set("status", status);
      if (q) params.set("q", q);
      if (syncMode) params.set("sync_mode", syncMode);

      const filterBucket = req.nextUrl.searchParams.get("bucket_name");
      const filterRegion = req.nextUrl.searchParams.get("bucket_region");
      if (filterBucket) params.set("bucket_name", filterBucket);
      if (filterRegion) params.set("bucket_region", filterRegion);

      url = `${baseUrl}/api/access/rules${params.toString() ? `?${params.toString()}` : ""}`;
    } else {
      return NextResponse.json(
        { error: "bucket and region must be provided together" },
        { status: 400 }
      );
    }

    const response = await fetch(url, {
      method: "GET",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Policies API] GET failed:", data);
      return NextResponse.json(
        { error: data.message || "Failed to fetch access rules" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    console.error("[Policies API] GET error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/**
 * Create a new access rule
 * POST /api/policies
 */
export async function POST(req: NextRequest) {
  try {
    const { error, session } = await validateSession();
    if (error) return error;

    const baseUrl = getBaseUrl();
    if (!baseUrl) {
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured" },
        { status: 500 }
      );
    }

    const body = await req.json();

    // Validate required fields
    if (!body.bucket_name || !body.bucket_region) {
      return NextResponse.json(
        { error: "bucket_name and bucket_region are required" },
        { status: 400 }
      );
    }

    // Call backend API: POST /api/buckets/:bucket/access
    const url = `${baseUrl}/api/buckets/${encodeURIComponent(body.bucket_name)}/access`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Policies API] POST failed:", data);
      return NextResponse.json(
        { error: data.message || "Failed to create access rule" },
        { status: response.status }
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    console.error("[Policies API] POST error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
