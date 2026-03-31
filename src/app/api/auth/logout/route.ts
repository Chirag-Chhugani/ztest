import { env } from "@/lib/env";
import { clearTokenCache, endUploadSession } from "@/lib/auth-options";
import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        const token = await getToken({
            req,
            secret: process.env.NEXTAUTH_SECRET,
        });

        if (!token) {
            return NextResponse.json(
                { error: "No session present" },
                { status: 400 }
            );
        }

        // Clear only this user's token cache on logout to prevent token leakage
        clearTokenCache(token.sub);
        try {
            await endUploadSession();
        } catch (e) {
            console.warn("Failed to end upload session", e);
        }

        const endSessionEndpoint = new URL(
            `${process.env.KEYCLOAK_ISSUER}/protocol/openid-connect/logout`
        );

        const providerSignin = `${env.NEXTAUTH_URL}/signin`;
        const params = new URLSearchParams({
            client_id: env.KEYCLOAK_CLIENT_ID as string,
            id_token_hint: token.idToken as string,
            // After Keycloak logout, immediately hit NextAuth provider sign-in endpoint
            post_logout_redirect_uri: providerSignin,
        });

        const logoutUrl = `${endSessionEndpoint.href}?${params.toString()}`;

        return NextResponse.json({ logoutUrl });
    } catch (error) {
        console.error("Error constructing logout URL", error);
        return NextResponse.json(
            { error: "Unable to logout" },
            { status: 500 }
        );
    }
}
