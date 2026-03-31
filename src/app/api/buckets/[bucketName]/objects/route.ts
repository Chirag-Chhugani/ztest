import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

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


    const upstreamUrl = new URL(
      `${baseUrl}/api/users/${encodeURIComponent(
        session.userId
      )}/regions/${encodeURIComponent(
        region
      )}/buckets/${encodeURIComponent(bucketName)}/objects`
    );

    // ✅ Forward all query params (prefix, delimiter, continuationToken, etc.)
    req.nextUrl.searchParams.forEach((value, key) => {
      upstreamUrl.searchParams.set(key, value);
    });

    const upstreamRes = await fetch(upstreamUrl.toString(), {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    const text = await upstreamRes.text();

    if (!upstreamRes.ok) {
      return new NextResponse(text || "Failed to fetch objects", {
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
    const message =
      err instanceof Error ? err.message : "Upstream error";

    console.error("[List Objects API] Error:", message);

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
