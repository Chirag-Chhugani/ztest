// lib/server-session.ts
import { getServerSession } from "next-auth";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth-options";

// ============ TYPE DEFINITIONS ============

export interface ExtendedSession extends Session {
  accessToken?: string;
  idToken?: string;
  userId?: string;
  email?: string;
  error?: "RefreshAccessTokenError";
}

export interface ClientSession {
  user: Session["user"];
  userId?: string;
  error?: "RefreshAccessTokenError";
  expires?: string;
}

// ============ SERVER-SIDE SESSION FUNCTIONS ============

/**
 * Get full session (SERVER-SIDE ONLY)
 * Use in: API routes, Server Components, Server Actions
 */
export const getSession = async (): Promise<ExtendedSession | null> => {
  try {
    const session = await getServerSession(authOptions);
    return session as ExtendedSession | null;
  } catch (error) {
    console.error("session: failed to resolve session", error);
    return null;
  }
};

/**
 * Validate if session is valid
 * Use in: API routes before making authenticated requests
 */
export const isValidSession = (
  session: ExtendedSession | null
): session is ExtendedSession & { userId: string } => {
  return (
    session !== null &&
    session.error !== "RefreshAccessTokenError" &&
    typeof session.userId === "string" &&
    session.userId.length > 0 &&
    typeof session.accessToken === "string" &&
    session.accessToken.length > 0
  );
};

/**
 * Require valid session or throw error (SERVER-SIDE ONLY)
 * Use in: Server Components that require authentication
 * Note: For API routes with token needs, use getToken() directly
 */
export const requireSession = async (): Promise<ExtendedSession & { userId: string }> => {
  const session = await getSession();

  if (!isValidSession(session)) {
    throw new Error("Unauthorized: Invalid or missing session");
  }

  return session;
};

/**
 * Get client-safe session (without tokens)
 */
export const getClientSafeSession = (
  session: ExtendedSession | null
): ClientSession | null => {
  if (!session) return null;

  return {
    user: session.user,
    userId: session.userId,
    error: session.error,
    expires: session.expires,
  };
};