import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const upstreamUrl = `${baseUrl}/api/create-payment-order`;
    const authHeader = `Bearer ${session.accessToken}`;
    const rawBody = await req.text();

    let parsedBody: unknown = {};
    if (rawBody) {
        try {
            parsedBody = JSON.parse(rawBody);
        } catch {
            return NextResponse.json(
                { success: false, message: "Invalid JSON payload" },
                { status: 400 }
            );
        }
    }

    const body =
        parsedBody && typeof parsedBody === "object"
            ? JSON.stringify({ ...(parsedBody as Record<string, unknown>), userid: session.userId })
            : JSON.stringify({ userid: session.userId });

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            method: "POST",
            headers: {
                authorization: authHeader,
                "Content-Type": "application/json",
            },
            body,
        });
        const text = await upstreamRes.text();
        if (!upstreamRes.ok) {
            return new NextResponse(
                text || JSON.stringify({ success: false, message: "Upstream error" }),
                {
                    status: upstreamRes.status,
                    headers: { "Content-Type": "application/json" },
                }
            );
        }
        return new NextResponse(text, {
            status: 200,
            headers: { "Content-Type": "application/json" },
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
