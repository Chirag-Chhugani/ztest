import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextResponse } from "next/server";

export async function GET() {
    const session = await getSession();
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
    const upstreamUrl = `${origin}/api/region-access/${encodeURIComponent(session.userId)}`;
    const authHeader = `Bearer ${session.accessToken}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            headers: { authorization: authHeader },
            signal: controller.signal,
            cache: "no-store", // Bypass Next.js fetch cache
        });

        clearTimeout(timeoutId);

        if (upstreamRes.status === 401) {
            return NextResponse.json(
                {
                    error: "Unauthorized",
                    code: "TOKEN_EXPIRED",
                    message: "Your session has expired.",
                },
                { status: 401 }
            );
        }

        const text = await upstreamRes.text();

        if (!upstreamRes.ok) {
            return new NextResponse(text || "Upstream error", {
                status: upstreamRes.status,
            });
        }

        // Validate JSON
        try {
            JSON.parse(text);
        } catch {
            console.error("[RegionAccess] Invalid JSON from upstream");
            return NextResponse.json(
                { error: "Invalid response format from server" },
                { status: 502 }
            );
        }

        return new NextResponse(text, {
            status: 200,
            headers: {
                "Content-Type": "application/json",
                // Tell browser and any CDN/proxy: never cache this response
                "Cache-Control": "no-store, no-cache, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0",
            },
        });
    } catch (err: unknown) {
        clearTimeout(timeoutId);

        if (err instanceof Error && err.name === "AbortError") {
            console.error("[RegionAccess] Request timeout for user:", session.userId);
            return NextResponse.json({ error: "Request timeout" }, { status: 504 });
        }

        const message = err instanceof Error ? err.message : "Upstream fetch failed";
        console.error("[RegionAccess] Error:", message);
        return NextResponse.json({ error: message }, { status: 502 });
    }
}