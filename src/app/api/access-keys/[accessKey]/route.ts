import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// ============ DELETE ACCESS KEY ============

// ============ DELETE ACCESS KEY ============

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ accessKey: string }> }
): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const { accessKey } = await params;

  const url = `${baseUrl}/api/users/deleteaccess/${encodeURIComponent(
    session!.userId
  )}/secret/${encodeURIComponent(accessKey)}`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    // Upstream may return 204 or JSON
    const text = await res.text();
    const contentType =
      res.headers.get("content-type") || "application/json";

    if (!res.ok) {
      return new NextResponse(
        text || JSON.stringify({ error: "Failed to delete access key" }),
        {
          status: res.status,
          headers: { "content-type": contentType },
        }
      );
    }

    // Normalize success response
    return new NextResponse(
      text || JSON.stringify({ ok: true }),
      {
        status: 200,
        headers: { "content-type": contentType },
      }
    );
  } catch (error) {
    console.error("[AccessKey DELETE] Error:", error);
    return NextResponse.json(
      { error: "Upstream delete access key failed" },
      { status: 502 }
    );
  }
}
