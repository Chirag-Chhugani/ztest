import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { fetchUserBuckets } from "@/lib/server/server-buckets";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();

    // ✅ CRITICAL FIX: refresh token handling first
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[PDF Proxy] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    if (!isValidSession(session)) {
      console.warn("[PDF Proxy] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      );
    }

    // ✅ Destructure after validation — both are string here
    const { userId, accessToken } = session;

    if (!accessToken) {
      console.warn("[PDF Proxy] Missing access token for user:", userId);
      return NextResponse.json(
        { error: "Unauthorized", code: "MISSING_TOKEN" },
        { status: 401 }
      );
    }

    const u = req.nextUrl.searchParams.get("u");
    if (!u) {
      return NextResponse.json({ error: "missing u" }, { status: 400 });
    }

    let targetUrl: URL;
    try {
      targetUrl = new URL(u);
    } catch {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }

    // ✅ Protocol restriction
    if (targetUrl.protocol !== "https:") {
      return NextResponse.json(
        { error: "Only HTTPS URLs are allowed" },
        { status: 400 }
      );
    }

    // ✅ Dynamically fetch this user's allowed bucket hostnames
    const regions=["idr01"];

    const allowedHosts = (
      await Promise.all(
        regions.map((r) =>
          fetchUserBuckets(userId, r, accessToken).catch((err) => {
            console.warn(`[PDF Proxy] Failed to fetch buckets for region ${r}:`, err);
            return [] as string[];
          })
        )
      )
    ).flat();

    if (allowedHosts.length === 0) {
      console.warn("[PDF Proxy] No allowed buckets found for user:", userId);
      return NextResponse.json(
        { error: "No allowed buckets configured", code: "NO_BUCKETS" },
        { status: 403 }
      );
    }

    // ✅ SSRF protection — dynamic per-user allowlist
    if (!allowedHosts.includes(targetUrl.hostname)) {
      console.warn("[PDF Proxy] Blocked host:", targetUrl.hostname, "for user:", userId);
      return NextResponse.json({ error: "URL not allowed" }, { status: 403 });
    }

    const upstream = await fetch(targetUrl.toString(), {
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Failed to fetch PDF: ${upstream.statusText}` },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "";

    // ✅ Ensure we only stream PDFs
    if (!contentType.includes("application/pdf")) {
      return NextResponse.json(
        { error: "Upstream content is not a PDF" },
        { status: 415 }
      );
    }

    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "PDF proxy error";
    console.error("[PDF Proxy] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}