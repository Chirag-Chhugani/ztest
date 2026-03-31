import { NextResponse } from "next/server";
import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";

export async function GET() {
    try {
        const { session, error: authError } = await getAuthenticatedSession();
        if (authError) return authError;

        const { baseUrl, error: urlError } = getUpstreamBaseUrl();
        if (urlError) return urlError;

        const url = `${baseUrl}/api/users/${encodeURIComponent(
            session.userId
        )}`;

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
        });

        const contentType = response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
            const text = await response.text();
            const data = text ? { message: text } : { keys: [] };

            if (!response.ok) {
                return NextResponse.json(
                    data || { error: "Failed to get access keys" },
                    { status: response.status }
                );
            }

            return NextResponse.json(data, { status: 200 });
        }

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(
                data || { error: "Failed to get access keys" },
                { status: response.status }
            );
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error in GET access keys:", error);
        return NextResponse.json(
            {
                error: "Internal server error",
                message: "Failed to get access keys",
            },
            { status: 500 }
        );
    }
}






