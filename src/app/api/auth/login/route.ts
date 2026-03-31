// app/api/auth/login/route.ts
import { NextResponse } from 'next/server';
import { env } from "@/lib/env";

export async function POST(request: Request) {
    try {
        const { identifier, password } = await request.json();

        if (!identifier || !password) {
            return NextResponse.json(
                { error: 'Identifier and password required' },
                { status: 400 }
            );
        }

        // Exchange credentials for tokens using Keycloak's Direct Grant
        const tokenResponse = await fetch(`${env.KEYCLOAK_ISSUER}/protocol/openid-connect/token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                client_id: env.KEYCLOAK_CLIENT_ID,
                client_secret: env.KEYCLOAK_CLIENT_SECRET,
                grant_type: 'password',
                username: identifier, 
                password: password,
                scope: 'openid email profile',
            }),
        });

        if (!tokenResponse.ok) {
            const errorData = await tokenResponse.text();
            console.error('[Server] Keycloak token error:', errorData);
            return NextResponse.json(
                { error: 'Invalid credentials' },
                { status: 401 }
            );
        }

        const tokens = await tokenResponse.json();

        // Get user info from Keycloak
        const userInfoResponse = await fetch(`${env.KEYCLOAK_ISSUER}/protocol/openid-connect/userinfo`, {
            headers: {
                'Authorization': `Bearer ${tokens.access_token}`,
            },
        });

        if (!userInfoResponse.ok) {
            console.error('[Server] Failed to get user info');
            return NextResponse.json(
                { error: 'Failed to get user info' },
                { status: 500 }
            );
        }

        const userInfo = await userInfoResponse.json();

        // Create a session token (you can use NextAuth's JWT or create your own)
        // For now, we'll return the tokens and user info to the client
        // The client will then set the session using NextAuth
        
        return NextResponse.json({
            success: true,
            user: {
                id: userInfo.sub,
                email: userInfo.email,
                name: userInfo.name || userInfo.preferred_username,
                username: userInfo.preferred_username,
            },
            tokens: {
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token,
                expiresIn: tokens.expires_in,
            }
        });

    } catch (error) {
        console.error('[Server] Login error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        );
    }
}