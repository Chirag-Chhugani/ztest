// app/api/internal/subusers/detail/[userId]/buckets/[bucketName]/route.ts

import { env } from "@/lib/env";
import { getSession, isValidSession } from "@/lib/server-session";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/* ================= HELPERS ================= */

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
    console.error("[Revoke Shared Bucket API] SERVER_BASE_URL not configured");
    return undefined;
  }
  return base.replace(/\/$/, "");
};

/* ================= DELETE ================= */

export async function DELETE(
  req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ userId: string; bucketName: string }>;
  }
): Promise<NextResponse> {
  const auth = await requireAuth("Revoke Shared Bucket");
  if (auth.error) return auth.error;

  const { session } = auth;

  const baseUrl = ensureBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      { error: "SERVER_BASE_URL not configured" },
      { status: 500 }
    );
  }

  const { userId, bucketName } = await params;

  if (!userId || !bucketName) {
    return NextResponse.json(
      { error: "userId and bucketName are required" },
      { status: 400 }
    );
  }

  // Forward query params (?region, ?owner_KC_id, ?prefix)
  const search = req.nextUrl.searchParams.toString();

  const url = `${baseUrl}/api/subusers/${encodeURIComponent(
    userId
  )}/buckets/${encodeURIComponent(bucketName)}${
    search ? `?${search}` : ""
  }`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${session!.accessToken}`,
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
    console.error("[Revoke Shared Bucket] Upstream error:", error);
    return NextResponse.json(
      { error: "Upstream fetch failed" },
      { status: 502 }
    );
  }
}
