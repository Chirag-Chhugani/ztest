import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Extract a human-readable error string from a settled promise result.
 */
async function extractError(
  result: PromiseSettledResult<Response>,
  label: string
): Promise<string> {
  if (result.status === "rejected") {
    const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
    return `${label}: Network error — ${reason}`;
  }
  // status === "fulfilled" but response was not ok
  const res = result.value;
  const body = await res.text().catch(() => "");
  let detail = "";
  try {
    const json = JSON.parse(body);
    detail = json.error || json.message || body;
  } catch {
    detail = body;
  }
  return `${res.status}: ${detail || "Unknown error"}`;
}

/**
 * Get all bucket settings at once
 * GET /api/buckets/:bucketName/settings?region=xxx
 *
 * Returns 200 when all sub-requests succeed,
 * 207 (Multi-Status) when some fail, or
 * 502 when ALL sub-requests fail.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ bucketName: string }> }
) {
  try {
    const { session, error: authError } = await getAuthenticatedSession();
    if (authError) return authError;

    const { baseUrl, error: urlError } = getUpstreamBaseUrl();
    if (urlError) return urlError;

    const { bucketName } = await params;
    const region = req.nextUrl.searchParams.get("region");

    if (!region) {
      return NextResponse.json(
        { error: "region query parameter is required" },
        { status: 400 }
      );
    }

    const userId = session.userId;

    // Fetch all settings in parallel
    const [statsRes, quotaRes, publicRes] = await Promise.allSettled([
      // Stats (includes versioning)
      fetch(
        `${baseUrl}/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucketName)}/stats`,
        {
          headers: { authorization: `Bearer ${session.accessToken}` },
          cache: "no-store",
        }
      ),
      // Quota
      fetch(
        `${baseUrl}/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucketName)}/quota`,
        {
          headers: { authorization: `Bearer ${session.accessToken}` },
          cache: "no-store",
        }
      ),
      // Public Access (pass owner_KC_id for reconciliation)
      fetch(
        `${baseUrl}/api/buckets/${encodeURIComponent(bucketName)}/public?region=${encodeURIComponent(region)}&owner_KC_id=${encodeURIComponent(userId)}`,
        {
          headers: { authorization: `Bearer ${session.accessToken}` },
          cache: "no-store",
        }
      ),
    ]);

    // Process results — extract data or error per sub-request
    const statsOk = statsRes.status === "fulfilled" && statsRes.value.ok;
    const quotaOk = quotaRes.status === "fulfilled" && quotaRes.value.ok;
    const publicOk = publicRes.status === "fulfilled" && publicRes.value.ok;

    const stats = statsOk ? await statsRes.value.json() : null;
    const quota = quotaOk ? await quotaRes.value.json() : null;
    const publicAccess = publicOk ? await publicRes.value.json() : null;

    // Build per-section error map
    const errors: Record<string, string | null> = {
      stats: statsOk ? null : await extractError(statsRes, "stats"),
      quota: quotaOk ? null : await extractError(quotaRes, "quota"),
      publicAccess: publicOk ? null : await extractError(publicRes, "publicAccess"),
    };

    const failureCount = [statsOk, quotaOk, publicOk].filter((ok) => !ok).length;

    // Log failures server-side
    if (failureCount > 0) {
      console.error("[Bucket Settings API] Partial failures:", errors);
    }

    // Determine HTTP status
    let httpStatus = 200;
    if (failureCount === 3) {
      httpStatus = 502; // all failed
    } else if (failureCount > 0) {
      httpStatus = 207; // partial failure
    }

    return NextResponse.json(
      {
        bucket: bucketName,
        region,
        stats,
        quota,
        publicAccess,
        errors: failureCount > 0 ? errors : undefined,
      },
      { status: httpStatus }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Upstream error";
    console.error("[Bucket Settings API] GET Error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
