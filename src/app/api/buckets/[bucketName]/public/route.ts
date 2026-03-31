import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Get public access status for a bucket
 * GET /api/buckets/:bucket/public?region=xxx
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const { bucketName } = await params;
    const region = req.nextUrl.searchParams.get("region");

    if (!region) {
      return NextResponse.json(
        { error: "region query parameter is required" },
        { status: 400 }
      );
    }

    // Backend route: /api/buckets/:bucket/public
    const upstreamUrl = new URL(
      `${baseUrl}/api/buckets/${encodeURIComponent(
        bucketName
      )}/public?region=${encodeURIComponent(region)}`
    );

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error("[Public Access API] GET failed:", text);
      return new NextResponse(text || "Failed to check public access", {
        status: upstreamRes.status,
      });
    }

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream error";
    console.error("[Public Access API] GET Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/**
 * Enable public access for a bucket
 * PUT /api/buckets/:bucket/public
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const { bucketName } = await params;
    const body = await req.json();

    // Backend route: /api/buckets/:bucket/public
    const upstreamUrl = new URL(
      `${baseUrl}/api/buckets/${encodeURIComponent(
        bucketName
      )}/public`
    );

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error("[Public Access API] PUT failed:", text);
      return new NextResponse(text || "Failed to enable public access", {
        status: upstreamRes.status,
      });
    }

    return new NextResponse(text, {
      status: upstreamRes.status,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream error";
    console.error("[Public Access API] PUT Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

/**
 * Disable public access for a bucket
 * DELETE /api/buckets/:bucket/public
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const { bucketName } = await params;
    const body = await req.json();

    // Backend route: /api/buckets/:bucket/public
    const upstreamUrl = new URL(
      `${baseUrl}/api/buckets/${encodeURIComponent(
        bucketName
      )}/public`
    );

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error("[Public Access API] DELETE failed:", text);
      return new NextResponse(text || "Failed to disable public access", {
        status: upstreamRes.status,
      });
    }

    return new NextResponse(text, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream error";
    console.error("[Public Access API] DELETE Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
