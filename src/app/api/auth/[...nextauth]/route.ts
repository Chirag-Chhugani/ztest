import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { getClientSafeSession } from "@/lib/server-session";
import { getServerSession } from "next-auth";
import type { NextRequest } from "next/server";

const handler = NextAuth(authOptions);

/**
 * Override GET requests to filter out tokens from session response
 * This prevents accessToken/idToken from appearing in browser DevTools
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  const { nextauth } = await context.params;
  
  // Check if this is a session request
  if (nextauth && nextauth.length === 1 && nextauth[0] === "session") {
    // Get full session (with tokens) server-side
    const session = await getServerSession(authOptions);
    
    // Return filtered session (without tokens) to client
    const clientSession = getClientSafeSession(session);
    
    return Response.json(clientSession, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  }
  
  // For all other auth routes, use default handler
  return handler(req, context);
}

/**
 * POST requests use default handler (signin, signout, etc.)
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  return handler(req, context);
}