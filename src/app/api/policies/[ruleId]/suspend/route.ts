import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * Suspend an access rule
 * POST /api/policies/[ruleId]/suspend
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
        const url = `${normalizedBase}/api/buckets/${encodeURIComponent(bucketName)}/access/${encodeURIComponent(ruleId)}/suspend?region=${encodeURIComponent(region)}`;

        // Get optional reason from body
        let reason = "manual";
        try {
            const body = await req.json();
            if (body.reason) reason = body.reason;
        } catch {
            // No body or invalid JSON, use default reason
        }

        const response = await fetch(url, {
            method: "POST",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify({ reason }),
            cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("[Policies API] POST failed:", data);
            return NextResponse.json(
                { error: data.message || "Failed to suspend rule" },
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
