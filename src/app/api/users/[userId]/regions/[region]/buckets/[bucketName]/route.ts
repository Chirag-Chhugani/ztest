import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function DELETE(
    req: NextRequest,
    {
        params,
    }: {
        params: Promise<{ region: string; bucketName: string }>;
    }
) {
    const session = await getSession();
    
    // ✅ CRITICAL FIX: Check for refresh token error FIRST
    if (session?.error === "RefreshAccessTokenError") {
        console.warn('[Delete Bucket API] Session has refresh token error, returning 401');
        return NextResponse.json(
            { error: "Session expired", code: "SESSION_EXPIRED" },
            { status: 401 }
        );
    }
    
    if (!isValidSession(session)) {
        console.warn('[Delete Bucket API] Invalid session, returning 401');
        return NextResponse.json(
            { error: "Unauthorized", code: "INVALID_SESSION" },
            { status: 401 }
        );
    }

    const { region, bucketName } = await params;
    const force = req.nextUrl.searchParams.get("force") === "true";

    const base = env.SERVER_BASE_URL;
    if (!base) {
        return NextResponse.json(
            { error: "SERVER_BASE_URL is not configured on the server" },
            { status: 500 }
        );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/users/${encodeURIComponent(
        session.userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
        bucketName
    )}${force ? "?force=true" : ""}`;

    try {
        const upstreamRes = await fetch(url, {
            method: "DELETE",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            cache: "no-store",
        });

        const text = await upstreamRes.text();

        if (!upstreamRes.ok) {
            let parsed: unknown;
            try {
                parsed = text ? JSON.parse(text) : undefined;
            } catch {
                // ignore non-JSON
            }

            const parsedObj =
                typeof parsed === "object" && parsed !== null
                    ? (parsed as Record<string, unknown>)
                    : {};

            const raw =
                text ||
                (parsedObj.message as string) ||
                (parsedObj.error as string) ||
                "Delete failed";

            // Handle BucketNotEmpty application error
            const code = parsedObj.code;
            const isNotEmpty =
                code === "BucketNotEmpty" || /BucketNotEmpty/i.test(raw);

            if (isNotEmpty) {
                return NextResponse.json(
                    {
                        ok: false,
                        code: "BucketNotEmpty",
                        message:
                            (parsedObj.message as string) || "Bucket not empty",
                    },
                    { status: 200 }
                );
            }

            return new NextResponse(raw, { status: upstreamRes.status });
        }

        return new NextResponse(text || "", { status: 200 });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Upstream delete error";
        return NextResponse.json({ error: message }, { status: 502 });
    }
}