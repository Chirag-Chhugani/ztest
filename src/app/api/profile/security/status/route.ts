import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { securityActionLimiter } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    if (!securityActionLimiter.check(session.userId)) {
        return NextResponse.json(
            { error: "Too many requests. Please try again later." },
            { status: 429 }
        );
    }

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const upstreamUrl = `${baseUrl}/api/users/${encodeURIComponent(session.userId)}/mfa/otp`;

    try {
        const upstream = await fetch(upstreamUrl, {
            method: "GET",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            cache: "no-store",
        });

        const text = await upstream.text();
        if (!upstream.ok) {
            return new NextResponse(text || "Failed to fetch MFA status", {
                status: upstream.status,
                headers: { "Content-Type": "application/json" },
            });
        }

        return new NextResponse(text, {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Failed to fetch MFA status";

        return NextResponse.json({ error: message }, { status: 502 });
    }
}
