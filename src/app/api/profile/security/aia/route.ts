import { NextRequest, NextResponse } from "next/server";
import { getSession, isValidSession } from "@/lib/server-session";
import { env } from "@/lib/env";
import { securityActionLimiter } from "@/lib/rate-limit";

type SecurityAction = "UPDATE_PASSWORD" | "CONFIGURE_TOTP";

const ALLOWED_ACTIONS = new Set<SecurityAction>([
  "UPDATE_PASSWORD",
  "CONFIGURE_TOTP",
]);

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const session = await getSession();

  if (!isValidSession(session)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!securityActionLimiter.check(session.userId)) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 }
    );
  }

  const issuer = env.KEYCLOAK_ISSUER;
  if (!issuer) {
    return NextResponse.json(
      { error: "KEYCLOAK_ISSUER not configured" },
      { status: 500 }
    );
  }

  const action = req.nextUrl.searchParams.get("action");
  if (!action || !ALLOWED_ACTIONS.has(action as SecurityAction)) {
    return NextResponse.json(
      { error: "Invalid action. Use UPDATE_PASSWORD or CONFIGURE_TOTP." },
      { status: 400 }
    );
  }

  const keycloakBase = issuer.replace(/\/$/, "");
  const authorizeUrl = new URL(`${keycloakBase}/protocol/openid-connect/auth`);

  authorizeUrl.searchParams.set("client_id", env.KEYCLOAK_CLIENT_ID);
  authorizeUrl.searchParams.set("redirect_uri", `${env.NEXTAUTH_URL}/profile`);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", "openid");
  authorizeUrl.searchParams.set("kc_action", action);

  return NextResponse.json({ url: authorizeUrl.toString() });
}
