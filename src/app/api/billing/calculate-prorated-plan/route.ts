import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest): Promise<NextResponse> {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    let incomingBody: unknown;

    try {
        incomingBody = await req.json();
    } catch {
        return NextResponse.json(
            { success: false, message: "Invalid JSON payload" },
            { status: 400 }
        );
    }

    const body =
        incomingBody && typeof incomingBody === "object"
            ? { ...(incomingBody as Record<string, unknown>), KC_id: session.userId }
            : { KC_id: session.userId };

    const upstreamUrl = `${baseUrl}/api/calculate-prorated-plan`;
    const authHeader = `Bearer ${session.accessToken}`;

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            method: "POST",
            headers: {
                authorization: authHeader,
                "content-type": "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
        });

        const text = await upstreamRes.text();
        const contentType =
            upstreamRes.headers.get("content-type") || "application/json";

        return new NextResponse(text || "{}", {
            status: upstreamRes.status,
            headers: { "content-type": contentType },
        });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Upstream fetch failed";
        return NextResponse.json(
            { success: false, message },
            { status: 502 }
        );
    }
}
