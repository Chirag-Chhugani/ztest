import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const upstreamUrl = `${baseUrl}/api/sub-users/${encodeURIComponent(session.userId)}`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
      },
      cache: "no-store",
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: { "content-type": "application/json" },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream fetch subusers error";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
