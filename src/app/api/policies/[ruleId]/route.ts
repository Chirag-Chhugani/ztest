import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";

export const runtime = "nodejs";

/**
 * Get single access rule details
 * GET /api/policies/[ruleId]?bucket=xxx&region=xxx
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ ruleId: string }> }
) {
    try {
        const { session, error: authError } = await getAuthenticatedSession();
        if (authError) return authError;

        const { baseUrl, error: urlError } = getUpstreamBaseUrl();
        if (urlError) return urlError;

        const { ruleId } = await params;
        const bucketName = req.nextUrl.searchParams.get("bucket");
        const region = req.nextUrl.searchParams.get("region");

        if (!bucketName || !region) {
            return NextResponse.json(
                { error: "bucket and region query parameters are required" },
                { status: 400 }
            );
        }

        const url = `${baseUrl}/api/buckets/${encodeURIComponent(bucketName)}/access/${encodeURIComponent(ruleId)}?region=${encodeURIComponent(region)}`;

        const response = await fetch(url, {
            method: "GET",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("[Policies API] GET failed:", data);
            return NextResponse.json(
                { error: data.message || "Failed to fetch rule details" },
                { status: response.status }
            );
        }

        return NextResponse.json(data?.rule ? data : { rule: data });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        console.error("[Policies API] GET error:", message);
        return NextResponse.json({ error: message }, { status: 502 });
    }
}

/**
 * Update access rule
 * PUT /api/policies/[ruleId]
 */
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ ruleId: string }> }
) {
    try {
        const { session, error: authError } = await getAuthenticatedSession();
        if (authError) return authError;

        const { baseUrl, error: urlError } = getUpstreamBaseUrl();
        if (urlError) return urlError;

        const { ruleId } = await params;
        const body = await req.json();

        const bucketName = body.bucket_name || req.nextUrl.searchParams.get("bucket");
        const region = body.bucket_region || req.nextUrl.searchParams.get("region");

        if (!bucketName || !region) {
            return NextResponse.json(
                { error: "bucket_name and bucket_region are required" },
                { status: 400 }
            );
        }

        const url = `${baseUrl}/api/buckets/${encodeURIComponent(bucketName)}/access/${encodeURIComponent(ruleId)}?region=${encodeURIComponent(region)}`;

        const response = await fetch(url, {
            method: "PUT",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("[Policies API] PUT failed:", data);
            return NextResponse.json(
                { error: data.message || "Failed to update rule" },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        console.error("[Policies API] PUT error:", message);
        return NextResponse.json({ error: message }, { status: 502 });
    }
}

/**
 * Delete/revoke access rule
 * DELETE /api/policies/[ruleId]?bucket=xxx&region=xxx
 */
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ ruleId: string }> }
) {
    try {
        const { session, error: authError } = await getAuthenticatedSession();
        if (authError) return authError;

        const { baseUrl, error: urlError } = getUpstreamBaseUrl();
        if (urlError) return urlError;

        const { ruleId } = await params;
        const bucketName = req.nextUrl.searchParams.get("bucket");
        const region = req.nextUrl.searchParams.get("region");

        if (!bucketName || !region) {
            return NextResponse.json(
                { error: "bucket and region query parameters are required" },
                { status: 400 }
            );
        }

        const url = `${baseUrl}/api/buckets/${encodeURIComponent(bucketName)}/access/${encodeURIComponent(ruleId)}?region=${encodeURIComponent(region)}`;

        const response = await fetch(url, {
            method: "DELETE",
            headers: {
                authorization: `Bearer ${session.accessToken}`,
                "content-type": "application/json",
            },
            cache: "no-store",
        });

        if (!response.ok) {
            const data = await response.json();
            console.error("[Policies API] DELETE failed:", data);
            return NextResponse.json(
                { error: data.message || "Failed to delete rule" },
                { status: response.status }
            );
        }

        return NextResponse.json({ success: true, message: "Access rule deleted" });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        console.error("[Policies API] DELETE error:", message);
        return NextResponse.json({ error: message }, { status: 502 });
    }
}
