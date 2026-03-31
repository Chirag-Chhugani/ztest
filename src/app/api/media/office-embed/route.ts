import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { fetchUserBuckets } from "@/lib/server/server-buckets";

export const runtime = "nodejs";

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    

    // ✅ CRITICAL FIX: refresh-token handling first
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Office Viewer] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Office Viewer] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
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

    // ✅ HTTPS only
    if (targetUrl.protocol !== "https:") {
      return NextResponse.json(
        { error: "Only HTTPS URLs are allowed" },
        { status: 400 }
      );
    }

    // ✅ Dynamically fetch this user's allowed bucket hostnames
    const regions= ["idr01"];

    if (!session.accessToken) {
  console.warn("[Office Viewer] Missing access token for user:", session.userId);
  return NextResponse.json(
    { error: "Unauthorized", code: "MISSING_TOKEN" },
    { status: 401 }
  );
}

const allowedHosts = (
  await Promise.all(
    regions.map((r) =>
      fetchUserBuckets(session.userId, r, session.accessToken!).catch(
        (err) => {
          console.warn(`[Office Viewer] Failed to fetch buckets for region ${r}:`, err);
          return [] as string[];
        }
      )
    )
  )
).flat();

    if (allowedHosts.length === 0) {
      console.warn("[Office Viewer] No allowed buckets found for user:", session.userId);
      return NextResponse.json(
        { error: "No allowed buckets configured", code: "NO_BUCKETS" },
        { status: 403 }
      );
    }

    // ✅ SSRF protection — dynamic per-user allowlist
    if (!allowedHosts.includes(targetUrl.hostname)) {
      console.warn("[Office Viewer] Blocked host:", targetUrl.hostname, "for user:", session.userId);
      return NextResponse.json({ error: "URL not allowed" }, { status: 403 });
    }

    const officeSrc = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(
      targetUrl.toString()
    )}`;

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Document Viewer</title>
</head>
<body style="margin:0;padding:0;background:#fff;">
  <iframe
    src="${officeSrc}"
    style="border:0;width:100%;height:100vh"
    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
  ></iframe>
</body>
</html>`;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "private, max-age=3600",
      },
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Office viewer error";
    console.error("[Office Viewer] Error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}