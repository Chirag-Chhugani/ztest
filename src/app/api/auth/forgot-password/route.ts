// app/api/auth/forgot-password/route.ts
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
    try {
        const { identifier } = await req.json();

        if (!identifier) {
            return NextResponse.json(
                { message: "Email or username is required." },
                { status: 400 }
            );
        }

        const issuer = process.env.KEYCLOAK_ISSUER;
        const clientId = process.env.KEYCLOAK_CLIENT_ID;
        const adminUser = process.env.KEYCLOAK_ADMIN_USERNAME;
        const adminPass = process.env.KEYCLOAK_ADMIN_PASSWORD;
        const frontendUrl = process.env.NEXTAUTH_URL;

        // --- ENV guard ---
        if (!issuer || !clientId || !adminUser || !adminPass || !frontendUrl) {
            console.error("[forgot-password] Missing env vars:", {
                issuer, clientId, adminUser: !!adminUser, adminPass: !!adminPass, frontendUrl,
            });
            return NextResponse.json({ message: "Auth service misconfigured" }, { status: 500 });
        }

        // --- Parse realm + base ---
        let issuerUrl: URL;
        try {
            issuerUrl = new URL(issuer);
        } catch {
            console.error("[forgot-password] KEYCLOAK_ISSUER is not a valid URL:", issuer);
            return NextResponse.json({ message: "Auth service misconfigured" }, { status: 500 });
        }

        const realm = issuerUrl.pathname.match(/\/realms\/([^/]+)/)?.[1];
        const keycloakBase = issuerUrl.origin;

        if (!realm) {
            console.error("[forgot-password] Could not parse realm from issuer:", issuer);
            return NextResponse.json({ message: "Auth service misconfigured" }, { status: 500 });
        }

        console.log("[forgot-password] Parsed:", { keycloakBase, realm });

        // --- Step 1: Get admin token ---
        // Token from master realm
        const tokenRes = await fetch(
            `${keycloakBase}/realms/master/protocol/openid-connect/token`,
            {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({
                    client_id: "admin-cli",
                    username: adminUser,
                    password: adminPass,
                    grant_type: "password",
                }),
            }
        );

        if (!tokenRes.ok) {
            const err = await tokenRes.text();
            console.error("[forgot-password] Token error:", tokenRes.status, err);
            return NextResponse.json({ message: "Auth service error" }, { status: 500 });
        }

        const { access_token } = await tokenRes.json();

        // --- Step 2: Find user ---
        const searchRes = await fetch(
            `${keycloakBase}/admin/realms/${realm}/users?search=${encodeURIComponent(identifier)}&max=1`,
            { headers: { Authorization: `Bearer ${access_token}` } }
        );

        if (!searchRes.ok) {
            const err = await searchRes.text();
            console.error("[forgot-password] User search error:", searchRes.status, err);
            return NextResponse.json({ message: "Auth service error" }, { status: 500 });
        }

        const users = await searchRes.json();

        // Don't reveal whether user exists
        if (!users?.length) {
            return NextResponse.json({ success: true });
        }

        const userId = users[0].id;

        // --- Step 3: Trigger reset email ---
        const redirectUri = `${frontendUrl}/reset-password`;
        const resetRes = await fetch(
            `${keycloakBase}/admin/realms/${realm}/users/${userId}/execute-actions-email?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${access_token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(["UPDATE_PASSWORD"]),
            }
        );

        if (!resetRes.ok) {
            const err = await resetRes.text();
            console.error("[forgot-password] Reset email error:", resetRes.status, err);
            return NextResponse.json({ message: "Auth service error" }, { status: 500 });
        }

        return NextResponse.json({ success: true });

    } 
    catch (error) {
        console.error("[forgot-password] Caught error:", error);
        return NextResponse.json({ 
            message: "Internal server error", 
            error: error instanceof Error ? error.message : String(error) 
        }, { status: 500 });
    }
}