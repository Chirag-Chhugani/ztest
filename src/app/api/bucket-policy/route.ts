import { getAuthenticatedSession, getUpstreamBaseUrl } from "@/lib/api-utils";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type PolicyAction = "policy" | "templates" | "generate" | "validate";

// ============ HELPERS ============

const getCommonParams = (
  req: NextRequest
): { region: string; bucketName: string } | NextResponse => {
  const region = req.nextUrl.searchParams.get("region") ?? "";
  const bucketName = req.nextUrl.searchParams.get("bucketName") ?? "";

  if (!region || !bucketName) {
    return NextResponse.json(
      { error: "region and bucketName query parameters are required" },
      { status: 400 }
    );
  }

  return { region, bucketName };
};

const getActionFromRequest = (
  req: NextRequest
): PolicyAction | NextResponse => {
  const action = req.nextUrl.searchParams.get("action") ?? "policy";
  if (!["policy", "templates", "generate", "validate"].includes(action)) {
    return NextResponse.json(
      {
        error:
          "Invalid action. Expected one of: policy, templates, generate, validate",
      },
      { status: 400 }
    );
  }
  return action as PolicyAction;
};

const buildUpstreamUrl = (
  baseUrl: string,
  userId: string,
  region: string,
  bucketName: string,
  action: PolicyAction
): string => {
  const basePath = `${baseUrl}/api/users/${encodeURIComponent(
    userId
  )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
    bucketName
  )}`;

  switch (action) {
    case "templates":
      return `${basePath}/policy-templates`;
    case "generate":
      return `${basePath}/policy-generate`;
    case "validate":
      return `${basePath}/policy-validate`;
    default:
      return `${basePath}/policy`;
  }
};

// ============ GET ============

export async function GET(req: NextRequest): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const params = getCommonParams(req);
  if (params instanceof NextResponse) return params;

  const action = getActionFromRequest(req);
  if (action instanceof NextResponse) return action;

  const upstreamUrl = buildUpstreamUrl(
    baseUrl,
    session.userId,
    params.region,
    params.bucketName,
    action
  );

  try {
    const res = await fetch(upstreamUrl, {
      headers: {
        authorization: `Bearer ${session.accessToken}`,
        "content-type": "application/json",
      },
      cache: "no-store",
    });

    const text = await res.text();
    return new NextResponse(text || "{}", { status: res.status });
  } catch (e) {
    console.error("[Policy GET] Upstream error:", e);
    return NextResponse.json({ error: "Upstream error" }, { status: 502 });
  }
}

// ============ PUT ============

export async function PUT(req: NextRequest): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const params = getCommonParams(req);
  if (params instanceof NextResponse) return params;

  let payload: unknown;
  try {
    payload = await req.json();
    if (!payload || typeof payload !== "object" || !("policy" in payload)) {
      return NextResponse.json(
        { error: "Invalid payload. Expected { policy }" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const upstreamUrl = buildUpstreamUrl(
    baseUrl,
    session.userId,
    params.region,
    params.bucketName,
    "policy"
  );

  const res = await fetch(upstreamUrl, {
    method: "PUT",
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const text = await res.text();
  return new NextResponse(text || "{}", { status: res.status });
}

// ============ DELETE ============

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const params = getCommonParams(req);
  if (params instanceof NextResponse) return params;

  const upstreamUrl = buildUpstreamUrl(
    baseUrl,
    session.userId,
    params.region,
    params.bucketName,
    "policy"
  );

  const res = await fetch(upstreamUrl, {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      "content-type": "application/json",
    },
    cache: "no-store",
  });

  const text = await res.text();
  return new NextResponse(text || "{}", { status: res.status });
}

// ============ POST (generate / validate) ============

export async function POST(req: NextRequest): Promise<NextResponse> {
  const { session, error: authError } = await getAuthenticatedSession();
  if (authError) return authError;

  const { baseUrl, error: urlError } = getUpstreamBaseUrl();
  if (urlError) return urlError;

  const params = getCommonParams(req);
  if (params instanceof NextResponse) return params;

  const action = getActionFromRequest(req);
  if (action instanceof NextResponse) return action;

  if (action !== "generate" && action !== "validate") {
    return NextResponse.json(
      { error: "POST requires action=generate or action=validate" },
      { status: 400 }
    );
  }

  const payload = await req.json().catch(() => null);
  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { error: "Invalid payload" },
      { status: 400 }
    );
  }

  const upstreamUrl = buildUpstreamUrl(
    baseUrl,
    session.userId,
    params.region,
    params.bucketName,
    action
  );

  const res = await fetch(upstreamUrl, {
    method: "POST",
    headers: {
      authorization: `Bearer ${session.accessToken}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const text = await res.text();
  return new NextResponse(text || "{}", { status: res.status });
}
