import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ region: string }> }
) { 
    const session = await getSession();
    
    // ✅ CRITICAL FIX: Check for refresh token error FIRST
    if (session?.error === "RefreshAccessTokenError") {
        console.warn('[Buckets API] Session has refresh token error, returning 401');
        return NextResponse.json(
            { error: "Session expired", code: "SESSION_EXPIRED" },
            { status: 401 }
        );
    }
    
    if (!isValidSession(session)) {
        console.warn('[Buckets API] Invalid session, returning 401');
        return NextResponse.json(
            { error: "Unauthorized", code: "INVALID_SESSION" },
            { status: 401 }
        );
    }
    
    const { region } = await params;

    const base = env.SERVER_BASE_URL;
    if (!base)
        return NextResponse.json(
            { error: "SERVER_BASE_URL not configured" },
            { status: 500 }
        );

    const normalizedBase = base.replace(/\/$/, "");
    const upstreamUrl = `${normalizedBase}/api/users/${encodeURIComponent(
        session.userId
    )}/regions/${encodeURIComponent(region)}/buckets?t=${Date.now()}`;

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            headers: { authorization: `Bearer ${session.accessToken}` },
            cache: "no-store",
        });

        const text = await upstreamRes.text();
        if (!upstreamRes.ok) {
            return new NextResponse(text || "Failed to fetch buckets", {
                status: upstreamRes.status,
            });
        }

        return new NextResponse(text, { status: 200 });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Upstream error";
        return NextResponse.json({ error: message }, { status: 502 });
    }
}

export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ region: string }> }
) {
    const session = await getSession();
    
    // ✅ CRITICAL FIX: Check for refresh token error FIRST
    if (session?.error === "RefreshAccessTokenError") {
        console.warn('[Buckets API] Session has refresh token error, returning 401');
        return NextResponse.json(
            { error: "Session expired", code: "SESSION_EXPIRED" },
            { status: 401 }
        );
    }
    
    if (!isValidSession(session)) {
        console.warn('[Buckets API] Invalid session, returning 401');
        return NextResponse.json(
            { error: "Unauthorized", code: "INVALID_SESSION" },
            { status: 401 }
        );
    }
    
    const { region } = await params;

    const base = env.SERVER_BASE_URL;
    if (!base) {
        return NextResponse.json(
            { error: "SERVER_BASE_URL not configured" },
            { status: 500 }
        );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/users/${encodeURIComponent(
        session.userId
    )}/regions/${encodeURIComponent(region)}/buckets`;

    try {
        const body = await req.text();
        const upstream = await fetch(url, {
            method: "POST",
            headers: {
                "content-type":
                    req.headers.get("content-type") || "application/json",
                authorization: `Bearer ${session.accessToken}`,
            },
            body,
            cache: "no-store",
        });

        const text = await upstream.text();
        if (!upstream.ok) {
            return new NextResponse(text || "Create failed", {
                status: upstream.status,
            });
        }

        return new NextResponse(text || JSON.stringify({ ok: true }), {
            status: 200,
        });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Upstream create error";
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
