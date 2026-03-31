import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const upstreamUrl = `${baseUrl}/api/billing-data/${encodeURIComponent(session.userId)}`;
    const authHeader = `Bearer ${session.accessToken}`;

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            headers: { authorization: authHeader },
            cache: "no-store",
        });
        const text = await upstreamRes.text();
        if (!upstreamRes.ok) {
            return new NextResponse(text || "Upstream error", {
                status: upstreamRes.status,
            });
        }

        return new NextResponse(text, {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Upstream fetch failed";
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
