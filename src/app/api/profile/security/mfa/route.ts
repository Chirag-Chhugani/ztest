import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { securityActionLimiter } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function DELETE() {
    const session = await getSession();

    if (!isValidSession(session)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!securityActionLimiter.check(session.userId)) {
        return NextResponse.json(
            { error: "Too many requests. Please try again later." },
            { status: 429 }
        );
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
        return NextResponse.json(
            { error: "SERVER_BASE_URL not configured" },
            { status: 500 }
        );
    }

    const origin = base.replace(/\/$/, "");
    const upstreamUrl = `${origin}/api/users/${encodeURIComponent(session.userId)}/mfa/otp`;

    try {
        const upstream = await fetch(upstreamUrl, {
            method: "DELETE",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            cache: "no-store",
        });

        const text = await upstream.text();
        if (!upstream.ok) {
            return new NextResponse(text || "Failed to disable OTP MFA", {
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
            err instanceof Error ? err.message : "Failed to disable OTP MFA";

        return NextResponse.json({ error: message }, { status: 502 });
    }
}
