import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Update bucket quota
 * PUT /api/buckets/:bucketName/settings/quota?region=xxx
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

    const url = `${baseUrl}/api/users/${encodeURIComponent(
      session.userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
      bucketName
    )}/quota`;

    const upstreamRes = await fetch(url, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await upstreamRes.json();

    if (!upstreamRes.ok) {
      console.error("[Bucket Quota API] PUT failed:", data);
      return NextResponse.json(
        { error: data.error || "Failed to set bucket quota" },
        { status: upstreamRes.status }
      );
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream quota error";
    console.error("[Bucket Quota API] PUT Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
