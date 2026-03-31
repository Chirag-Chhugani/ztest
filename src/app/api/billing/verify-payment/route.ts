import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!isValidSession(session)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
        return NextResponse.json(
            { success: false, message: "SERVER_BASE_URL not configured" },
            { status: 500 }
        );
    }

    const origin = base.replace(/\/$/, "");
    const upstreamUrl = `${origin}/api/verify-payment`;
    const authHeader = `Bearer ${session.accessToken}`;
    const body = await req.text();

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
                text ||
                    JSON.stringify({
                        success: false,
                        message: "Upstream error",
                    }),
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
