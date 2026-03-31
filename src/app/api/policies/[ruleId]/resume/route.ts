import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Resume a suspended access rule
 * POST /api/policies/[ruleId]/resume
 */
export async function POST(
    req: NextRequest,
    { params }: { params: Promise<{ ruleId: string }> }
) {
    try {
        const session = await getSession();

        if (session?.error === "RefreshAccessTokenError") {
            return NextResponse.json(
                { error: "Session expired", code: "SESSION_EXPIRED" },
                { status: 401 }
            );
        }

        if (!isValidSession(session)) {
            return NextResponse.json(
                { error: "Unauthorized", code: "INVALID_SESSION" },
                { status: 401 }
            );
        }

        const base = env.SERVER_BASE_URL;
        if (!base) {
            return NextResponse.json(
                { error: "SERVER_BASE_URL not configured" },
                { status: 500 }
            );
        }

        const { ruleId } = await params;
        const bucketName = req.nextUrl.searchParams.get("bucket");
        const region = req.nextUrl.searchParams.get("region");

        if (!bucketName || !region) {
            return NextResponse.json(
                { error: "bucket and region query parameters are required" },
                { status: 400 }
            );
        }

        const normalizedBase = base.replace(/\/$/, "");
        const url = `${normalizedBase}/api/buckets/${encodeURIComponent(bucketName)}/access/${encodeURIComponent(ruleId)}/resume?region=${encodeURIComponent(region)}`;

        const response = await fetch(url, {
            method: "POST",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("[Policies API] POST failed:", data);
            return NextResponse.json(
                { error: data.message || "Failed to resume rule" },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        console.error("[Policies API] POST error:", message);
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
