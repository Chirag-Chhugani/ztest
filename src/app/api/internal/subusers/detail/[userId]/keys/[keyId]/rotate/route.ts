import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

// ============ HELPERS ============

const requireAuth = async (tag: string) => {
  const session = await getSession();

  if (session?.error === "RefreshAccessTokenError") {
    console.warn(`[${tag}] Session expired`);
    return {
      error: NextResponse.json(
        { error: "Session expired", code: "SESSION_EXPIRED" },
        { status: 401 }
      ),
    };
  }

  if (!isValidSession(session)) {
    console.warn(`[${tag}] Invalid session`);
    return {
      error: NextResponse.json(
        { error: "Unauthorized", code: "INVALID_SESSION" },
        { status: 401 }
      ),
    };
  }

  return { session };
};

const ensureBaseUrl = (): string | undefined => {
  const base = env.SERVER_BASE_URL;
  if (!base) {
    console.error("[USER KEY ROTATE API] SERVER_BASE_URL not configured");
    return undefined;
  }
  return base.replace(/\/$/, "");
};

// ============ POST: Rotate User Key ============

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string; keyId: string  }> }
): Promise<NextResponse> {
  const auth = await requireAuth("USER KEY ROTATE POST");
  if (auth.error) return auth.error;

  const { session } = auth;

  const baseUrl = ensureBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      { error: "SERVER_BASE_URL not configured" },
      { status: 500 }
    );
  }

  const { userId, keyId } = await params;

  if (!userId || !keyId) {
    return NextResponse.json(
      { error: "userId and keyId are required" },
      { status: 400 }
    );
  }

  const url = `${baseUrl}/api/subusers/${encodeURIComponent(
    userId
  )}/keys/${encodeURIComponent(keyId)}/rotate`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";

    return new NextResponse(text || "{}", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    console.error("[USER KEY ROTATE POST] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}
