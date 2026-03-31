import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // Resolve session server-side so browser never sends tokens or uid
    const session = await getSession();

    // ✅ CRITICAL FIX: handle refresh token failure FIRST
    if (session?.error === "RefreshAccessTokenError") {
      console.warn("[Create SubUser API] Session expired");
      return NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED", ok: false },
        { status: 401 }
      );
    }

    // ✅ Standard session validation
    if (!isValidSession(session)) {
      console.warn("[Create SubUser API] Invalid session");
      return NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION", ok: false },
        { status: 401 }
      );
    }

    const base = env.SERVER_BASE_URL;
    if (!base) {
      console.error("[Create SubUser API] SERVER_BASE_URL not configured");
      return NextResponse.json(
        { error: "SERVER_BASE_URL not configured", ok: false },
        { status: 500 }
      );
    }

    const normalizedBase = base.replace(/\/$/, "");
    const url = `${normalizedBase}/api/create-subuser`;

    const json = await req.json();
    const payload = {
      uid: session.userId,
      subuser: json?.subuser as string,
      action: (json?.action as string) ?? "full",
    };

    const upstream = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${session.accessToken}`,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const text = await upstream.text();

    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "content-type": "application/json",
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Upstream create subuser error";

    console.error("[Create SubUser API] Error:", message);

    return NextResponse.json(
      { error: message, ok: false },
      { status: 502 }
    );
  }
}
