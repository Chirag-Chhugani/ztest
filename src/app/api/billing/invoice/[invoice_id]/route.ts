import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ invoice_id: string }> }
) {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const url = new URL(req.url);
    const searchInvoiceId = url.searchParams.get("invoice_id");
    const { invoice_id: pathInvoiceId } = await params;
    const invoiceId = searchInvoiceId ?? pathInvoiceId;

    if (!invoiceId) {
        return NextResponse.json(
            { error: "Missing invoice_id parameter" },
            { status: 400 }
        );
    }

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const upstreamUrl = `${baseUrl}/api/get-invoice/${encodeURIComponent(
        invoiceId
    )}`;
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
