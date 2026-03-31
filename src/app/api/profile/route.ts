import { getAuthenticatedSession } from "@/lib/api-utils";
import { env } from "@/lib/env";
import { NextResponse } from "next/server";

/** Fields returned to the client from the Keycloak account response. */
const SAFE_PROFILE_FIELDS = new Set([
  "firstName",
  "lastName",
  "email",
  "username",
  "preferredUsername",
  "attributes",
]);

export const runtime = "nodejs";

export async function GET() {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;


  // Validate Keycloak issuer
  const issuer = env.KEYCLOAK_ISSUER;
  if (!issuer) {
    return NextResponse.json(
      { error: "KEYCLOAK_ISSUER not configured" },
      { status: 500 }
    );
  }

  const base = issuer.replace(/\/$/, "");
  const upstreamUrl = `${base}/account`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Failed to fetch profile from identity provider" },
        { status: upstream.status }
      );
    }

    const raw = (await upstream.json()) as Record<string, unknown>;
    const safe: Record<string, unknown> = {};
    for (const key of SAFE_PROFILE_FIELDS) {
      if (key in raw) {
        safe[key] = raw[key];
      }
    }

    return NextResponse.json(safe);
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Keycloak account fetch failed";

    return NextResponse.json(
      { error: message },
      { status: 502 }
    );
  }
}

/* ---------------- POST: update profile ---------------- */
export async function POST(req: Request) {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const issuer = env.KEYCLOAK_ISSUER;
  if (!issuer) {
    return NextResponse.json(
      { error: "KEYCLOAK_ISSUER not configured" },
      { status: 500 }
    );
  }

  const body = await req.json();

  // Only allow these fields
  const payload = {
    firstName: body.firstName,
    lastName: body.lastName,
  };

  const base = issuer.replace(/\/$/, "");
  const upstreamUrl = `${base}/account`;

  try {
    const upstream = await fetch(upstreamUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Profile update failed" },
        { status: upstream.status }
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Keycloak account update failed" },
      { status: 502 }
    );
  }
}
