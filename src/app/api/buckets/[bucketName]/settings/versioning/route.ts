import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Update bucket versioning
 * PUT /api/buckets/:bucketName/settings/versioning?region=xxx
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
    const region = req.nextUrl.searchParams.get("region");

    if (!region) {
      return NextResponse.json(
        { error: "region query parameter is required" },
        { status: 400 }
      );
    }


    const body = await req.json();
    const status = body?.status;

    // Only these TWO are accepted by the upstream API
    const validStatuses = ["Enabled", "Suspended"] as const;

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        {
          error: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        },
        { status: 400 }
      );
    }

    const url = `${baseUrl}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
      bucketName
    )}/versioning`;

    const upstreamRes = await fetch(url, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ status }),
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      console.error("[Bucket Versioning API] PUT failed:", text);
      return new NextResponse(text || "Failed to update versioning status", {
        status: upstreamRes.status,
      });
    }

    return new NextResponse(text || `{}`, { status: 200 });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Upstream versioning error";
    console.error("[Bucket Versioning API] PUT Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
