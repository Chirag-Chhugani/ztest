// app/api/auth/reset-password/route.ts
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function decodeJwtPayload(token: string): any {
    try {
        const base64 = token.split(".")[1];
        // fix base64url padding
        const padded = base64.replace(/-/g, "+").replace(/_/g, "/").padEnd(
            base64.length + (4 - (base64.length % 4)) % 4, "="
        );
        return JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
    } catch {
        return null;
    }
}

export async function POST(req: NextRequest) {
    try {
        const { key, newPassword } = await req.json();

        if (!key || !newPassword) {
            return NextResponse.json({ message: "Missing key or password." }, { status: 400 });
        }

        if (newPassword.length < 8) {
            return NextResponse.json({ message: "Password must be at least 8 characters." }, { status: 400 });
        }

        // Decode Keycloak JWT to get userId
        const payload = decodeJwtPayload(key);
        console.log("[reset-password] Decoded JWT payload:", payload);

        if (!payload?.sub) {
            return NextResponse.json({ message: "Invalid or expired reset link." }, { status: 400 });
        }

        // Check token expiry
        if (payload.exp && Date.now() / 1000 > payload.exp) {
            return NextResponse.json({ message: "Reset link has expired. Please request a new one." }, { status: 400 });
        }

        const userId = payload.sub;

        const issuer = process.env.KEYCLOAK_ISSUER!;
        const adminUser = process.env.KEYCLOAK_ADMIN_USERNAME!;
        const adminPass = process.env.KEYCLOAK_ADMIN_PASSWORD!;

        if (!issuer || !adminUser || !adminPass) {
            return NextResponse.json({ message: "Auth service misconfigured" }, { status: 500 });
        }

        const issuerUrl = new URL(issuer);
        const realm = issuerUrl.pathname.match(/\/realms\/([^/]+)/)?.[1]!;
        const keycloakBase = issuerUrl.origin;

        // Step 1: Admin token from master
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
            console.error("[reset-password] Token error:", tokenRes.status, err);
            return NextResponse.json({ message: "Auth service error" }, { status: 500 });
        }

        const { access_token } = await tokenRes.json();

        // Step 2: Reset password directly using userId from JWT
        const resetRes = await fetch(
            `${keycloakBase}/admin/realms/${realm}/users/${userId}/reset-password`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${access_token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    type: "password",
                    value: newPassword,
                    temporary: false,
                }),
            }
        );

        if (!resetRes.ok) {
            const err = await resetRes.text();
            console.error("[reset-password] Reset error:", resetRes.status, err);
            return NextResponse.json({ message: "Failed to reset password." }, { status: 500 });
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("[reset-password] Caught error:", error);
        return NextResponse.json({ message: "Internal server error", error: error.message }, { status: 500 });
    }
}