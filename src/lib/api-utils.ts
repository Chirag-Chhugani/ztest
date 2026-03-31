import { NextResponse } from "next/server";
import { getSession, isValidSession, ExtendedSession } from "@/lib/server-session";
import { env } from "@/lib/env";

/**
 * Result of authentication check
 */
export type AuthResult =
    | { session: ExtendedSession & { userId: string }; error: null }
    | { session: null; error: NextResponse };

/**
 * Validates the session and returns either the session or a NextResponse error (401).
 * Use this at the start of API routes.
 */
export async function getAuthenticatedSession(): Promise<AuthResult> {
    const session = await getSession();

    if (session?.error === "RefreshAccessTokenError") {
        return {
            session: null,
            error: NextResponse.json(
                { error: "Session expired", code: "SESSION_EXPIRED" },
                { status: 401 }
            ),
        };
    }

    if (!isValidSession(session)) {
        return {
            session: null,
            error: NextResponse.json(
                { error: "Unauthorized", code: "INVALID_SESSION" },
                { status: 401 }
            ),
        };
    }

    return { session, error: null };
}

/**
 * Validates that the userId from params matches the session userId.
 * Returns null if valid, or a NextResponse error (403) if mismatch.
 */
export function validateUserId(pathUserId: string, sessionUserId: string): NextResponse | null {
    if (pathUserId !== sessionUserId) {
        console.warn("[API Auth] Forbidden: user mismatch", {
            pathUser: pathUserId,
            sessionUser: sessionUserId,
        });
        return NextResponse.json(
            { error: "Forbidden", code: "USER_MISMATCH" },
            { status: 403 }
        );
    }
    return null;
}

/**
 * Helper to get normalized SERVER_BASE_URL.
 * Returns the URL string or a NextResponse error (500) if not configured.
 */
export function getUpstreamBaseUrl(): { baseUrl: string; error: null } | { baseUrl: null; error: NextResponse } {
    const base = env.SERVER_BASE_URL;
    if (!base) {
        console.error("[API Auth] SERVER_BASE_URL not configured");
        return {
            baseUrl: null,
            error: NextResponse.json(
                { error: "SERVER_BASE_URL not configured" },
                { status: 500 }
            ),
        };
    }
    return { baseUrl: base.replace(/\/$/, ""), error: null };
}
