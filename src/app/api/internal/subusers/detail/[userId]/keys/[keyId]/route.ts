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
    console.error("[User Key DELETE API] SERVER_BASE_URL not configured");
    return undefined;
  }
  return base.replace(/\/$/, "");
};

// ============ DELETE: User Key ============

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string; keyId: string  }> }
): Promise<NextResponse> {
  const auth = await requireAuth("USER KEY DELETE");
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
  )}/keys/${encodeURIComponent(keyId)}`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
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
    console.error("[USER KEY DELETE] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}




// ============ PATCH: Toggle Key Status ============

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string; keyId: string  }> }
): Promise<NextResponse> {
  const auth = await requireAuth("USER KEY TOGGLE PATCH");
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

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("active" in body)
  ) {
    return NextResponse.json(
      { error: "`active` boolean is required" },
      { status: 400 }
    );
  }

  const url = `${baseUrl}/api/subusers/${encodeURIComponent(
    userId
  )}/keys/${encodeURIComponent(keyId)}`;

  try {
    const res = await fetch(url, {
      method: "PATCH",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const text = await res.text();
    const contentType = res.headers.get("content-type") || "application/json";

    return new NextResponse(text || "{}", {
      status: res.status,
      headers: { "content-type": contentType },
    });
  } catch (error) {
    console.error("[USER KEY TOGGLE PATCH] Error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}