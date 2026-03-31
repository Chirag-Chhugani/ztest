import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";

export const runtime = "nodejs";

export async function GET() {

    const session = await getSession()
    
    if (!session?.user?.email || session.user.email.length === 0 || !session.accessToken) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isValidSession(session)) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
        return NextResponse.json(
            { error: "SERVER_BASE_URL not configured" },
            { status: 500 }
        );
    }

    const origin = base.replace(/\/$/, "");
    const upstreamUrl = `${origin}/api/transaction-history/${encodeURIComponent(session.user.email)}`;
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
