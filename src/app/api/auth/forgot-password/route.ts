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

        const res = await fetch(`${process.env.SERVER_BASE_URL}/api/auth/forgot-password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ identifier }),
        });

        const data = await res.json();
        return NextResponse.json(data, { status: res.ok ? 200 : res.status });

    } catch (error) {
        console.error("[forgot-password proxy] Error:", error);
        // Always return success — don't leak info
        return NextResponse.json({ success: true });
    }
}