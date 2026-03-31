import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/** Only these fields are forwarded from client → backend for billing profiles. */
const BILLING_ALLOWED_FIELDS = new Set([
    "firstname",
    "lastname",
    "email",
    "contact_no",
    "address_line_1",
    "city",
    "state",
    "zip_code",
    "country",
    "companyName",
    "gst_number",
    "prepaid",
]);

function pickAllowed(
    raw: Record<string, unknown>,
    allowed: Set<string>
): Record<string, unknown> {
    const result: Record<string, unknown> = {};
    for (const key of allowed) {
        if (key in raw) {
            result[key] = raw[key];
        }
    }
    return result;
}

export async function POST(req: NextRequest) {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const rawBody = await req.text();
    let parsedBody: unknown = {};
    if (rawBody) {
        try {
            parsedBody = JSON.parse(rawBody);
        } catch {
            return NextResponse.json(
                { error: "Invalid JSON payload" },
                { status: 400 }
            );
        }
    }

    const sanitized =
        parsedBody && typeof parsedBody === "object"
            ? pickAllowed(parsedBody as Record<string, unknown>, BILLING_ALLOWED_FIELDS)
            : {};
    const body = JSON.stringify({ ...sanitized, KC_id: session.userId });
    const upstreamUrl = `${baseUrl}/api/billing-profile`;
    const authHeader = `Bearer ${session.accessToken}`;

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
            return new NextResponse(text || "Upstream error", {
                status: upstreamRes.status,
            });
        }
        return new NextResponse(text, {
            status: 201,
            headers: { "Content-Type": "application/json" },
        });
    } catch (err: unknown) {
        const message =
            err instanceof Error ? err.message : "Upstream fetch failed";
        return NextResponse.json({ error: message }, { status: 502 });
    }
}

export async function GET() {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const upstreamUrl = `${baseUrl}/api/getBilling-address/${encodeURIComponent(session.userId)}`;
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

export async function PATCH(req: NextRequest) {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const rawBody = await req.text();
    let parsedBody: unknown = {};
    if (rawBody) {
        try {
            parsedBody = JSON.parse(rawBody);
        } catch {
            return NextResponse.json(
                { error: "Invalid JSON payload" },
                { status: 400 }
            );
        }
    }

    const sanitized =
        parsedBody && typeof parsedBody === "object"
            ? pickAllowed(parsedBody as Record<string, unknown>, BILLING_ALLOWED_FIELDS)
            : {};
    const body = JSON.stringify({ ...sanitized, KC_id: session.userId });
    const upstreamUrl = `${baseUrl}/api/update-billing-profile/${encodeURIComponent(session.userId)}`;
    const authHeader = `Bearer ${session.accessToken}`;

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            method: "PATCH",
            headers: {
                authorization: authHeader,
                "Content-Type": "application/json",
            },
            body,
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
