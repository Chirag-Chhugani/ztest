import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";

export const runtime = "nodejs";

// GET bucket quota
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string; region: string; bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { region, bucketName } = await params;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const response = await fetch(
      `${baseUrl}/api/users/${encodeURIComponent(session.userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucketName)}/quota`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to get bucket quota" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching bucket quota:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT bucket quota
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string; region: string; bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { region, bucketName } = await params;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const body = await request.json();

    const response = await fetch(
      `${baseUrl}/api/users/${encodeURIComponent(session.userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucketName)}/quota`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(
        { error: data.error || "Failed to set bucket quota" },
        { status: response.status }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error setting bucket quota:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
