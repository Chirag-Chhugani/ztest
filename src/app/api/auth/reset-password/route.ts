// app/api/auth/reset-password/route.ts
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
    try {
        const { key, newPassword } = await req.json();

        if (!key || !newPassword) {
            return NextResponse.json(
                { message: "Missing key or password." },
                { status: 400 }
            );
        }

        if (newPassword.length < 8) {
            return NextResponse.json(
                { message: "Password must be at least 8 characters." },
                { status: 400 }
            );
        }

        const res = await fetch(`${process.env.SERVER_BASE_URL}/api/auth/reset-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key, newPassword }),
        });

        const data = await res.json();
        return NextResponse.json(data, { status: res.ok ? 200 : res.status });

    } catch (error) {
        console.error("[reset-password proxy] Error:", error);
        return NextResponse.json(
            { message: "Unexpected error." },
            { status: 500 }
        );
    }
}