import { withAuth } from "@/lib/auth/headers";
import { triggerSessionExpired } from "@/lib/session-helpers";
import type {
  AccessRule,
  ListAccessRulesResponse,
  CreateAccessRulePayload,
  UpdateAccessRulePayload,
} from "@/types/access";

// ============ TYPES ============

export interface BucketStats {
  size: string;
  objectCount: number;
  versioning: string;
}

export type Bucket = {
  name: string;
  region: string;
  publicAccess: string;
  creationDate: string;
  stats: BucketStats;
};

export type CreateBucketInput = {
  name: string;
  region: string;
  versioning?: boolean;
  tags?: string;
};

interface BucketResponseItem {
  name: string;
  creationDate: string;
  stats: BucketStats;
}

interface BucketSummary {
  total: number;
  withStats: number;
  withErrors: number;
}

interface BucketsListResponse {
  buckets: BucketResponseItem[];
  count: number;
  summary: BucketSummary;
}

interface ApiErrorResponse {
  message?: string;
  error?: string;
  Message?: string;
  Error?: string;
  code?: string;
  Code?: string;
  errorCode?: string;
  ErrorCode?: string;
  ok?: boolean;
  success?: boolean;
}

interface CreateBucketResponse {
  ok: boolean;
  bucket?: Bucket;
  message?: string;
}

export interface ShareFileResponse {
  key: string;
  url: string;
  expiresIn: number;
}



export interface RenameObjectPayload {
  sourceKey: string;
  destinationKey: string;
  sourceVersionId?: string;
}



export interface RenameObjectPayload {
  sourceKey: string;
  destinationKey: string;
  sourceVersionId?: string;
}

export interface AccessKey {
  accessKey: string;
  secretKey?: string;
  createdAt: string;
  status?: string;
  userType?: "root" | "sub";
  user?: string;
  [key: string]: unknown;
}

interface CreateAccessKeyResponse {
  ok?: boolean;
  accessKey?: string;
  secretKey?: string;
  userType?: "root" | "sub";
  message?: string;
  [key: string]: unknown;
}

interface GetAccessKeysResponse {
  ok?: boolean;
  keys?: AccessKey[];
  accessKeys?: AccessKey[];
  message?: string;
  [key: string]: unknown;
}

interface RawAccessKeyResponse {
  access_key?: string;
  accessKey?: string;
  secret_key?: string;
  secretKey?: string;
  user?: string;
  username?: string;
  created_at?: string;
  createdAt?: string;
  status?: string;
  [key: string]: unknown;
}

interface CreateKeyErrorResponse {
  message?: string;
  error?: string;
}

interface CreateKeySuccessResponse {
  [key: string]:
  | {
    access_key: string;
    secret_key: string;
    user?: string;
  }
  | unknown;
}

interface KeyLimitError extends Error {
  isKeyLimitError: boolean;
}

export type RegionReason = "active" | "suspended" | "trial" | "no-plan";

export interface RegionStatus {
  allowed: boolean;
  reason: RegionReason;
  endDate: string | null;
  accountStatus: string | null;
}

export interface RegionAccessResponse {
  authenticated?: boolean;
  idr: RegionStatus;
  bom: RegionStatus;
  trial: {
    active: boolean;
    createdAt: string | null;
  };
}

export interface UserAccessData {
  status: "active" | "suspended";
  trialActive: boolean;
  trialCreatedAt: string | null;
  allowedRegions: Record<string, boolean>;
  rawResponse?: RegionAccessResponse;
  sessionExpired?: boolean;
}

interface PolicyStatement {
  Effect: "Allow" | "Deny";
  Action: string | string[];
  Resource?: string | string[];
  Principal?: string | string[] | Record<string, string | string[]>;
  Condition?: Record<string, Record<string, string | string[] | number>>;
}

interface PolicyDocument {
  Version?: string;
  Statement: PolicyStatement[];
  [key: string]: unknown;
}

export interface PolicyTemplate {
  key: string;
  name: string;
  description?: string;
  policy?: PolicyDocument;
}

interface PolicyTemplatesResponse {
  templates?: PolicyTemplate[];
  [key: string]: unknown;
}

export interface PolicyGenerateInput {
  templateKey: string;
  parameters: {
    ipRange?: string;
    accountArns?: string;
  };
}

export interface GeneratedPolicy {
  policy: string;
  bucket: string;
  region: string;
  templateKey: string;
  parameters: Record<string, unknown>;
  [key: string]: unknown;
}

export interface PolicyValidateInput {
  policy: Record<string, unknown> | string;
}

export interface PolicyValidateResponse {
  valid: boolean;
  errors?: string[];
  details?: unknown;
}

export interface PolicyUpdateInput {
  policy: Record<string, unknown> | string;
  policyName?: string;
}

export interface PolicyUpdateResponse {
  success: boolean;
  message?: string;
  updatedPolicy?: unknown;
  [key: string]: unknown;
}

export interface BucketPolicyResponse {
  policy: unknown;
  version?: string;
  name?: string;
  [key: string]: unknown;
}

export interface DeletePolicyResponse {
  success: boolean;
  message?: string;
  [key: string]: unknown;
}

export interface CorsRule {
  AllowedOrigins: string[];
  AllowedMethods: string[];
  AllowedHeaders?: string[];
  ExposeHeaders?: string[];
  MaxAgeSeconds?: number;
}

export interface GetCorsResponse {
  corsRules: CorsRule[];
}

export interface UpdateCorsPayload {
  corsRules: CorsRule[];
}

export interface SimpleOkResponse {
  ok: boolean;
}

interface FetchOptions {
  signal?: AbortSignal;
}

export type BucketObject = {
  type: "folder" | "object";
  key: string;
  name: string;
  size?: number;
  lastModified?: string;
  eTag?: string;
  storageClass?: string;
  isFolder: boolean;
  fileType?: string;
};

export type BucketObjectsResponse = {
  prefix: string;
  delimiter: string;
  isTruncated: boolean;
  nextContinuationToken: string | null;
  keyCount: number;
  items: BucketObject[];
};


type CheckBucketExistResult =
  | { exists: false }
  | { exists: true; code: string; message: string; owned: boolean; owner?: string }
  | { error: true; message: string };



// ============ ERROR CLASS ============

export class ApiError extends Error {
  public status?: number;
  public body?: string;
  public parsed?: ApiErrorResponse;
  public code?: string;

  constructor(
    message: string,
    status?: number,
    body?: string,
    parsed?: ApiErrorResponse
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
    this.parsed = parsed;
  }
}

// ============ HELPERS ============

const isApiErrorResponse = (obj: unknown): obj is ApiErrorResponse => {
  return (
    typeof obj === "object" &&
    obj !== null &&
    ("code" in obj ||
      "Code" in obj ||
      "message" in obj ||
      "error" in obj ||
      "Message" in obj ||
      "Error" in obj)
  );
};

const parseJson = <T = ApiErrorResponse>(text: string): T | null => {
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    console.error("JSON parse error");
    return null;
  }
};

const getErrorCode = (obj: ApiErrorResponse | null): string | undefined => {
  if (!obj) return undefined;
  return obj.code || obj.Code || obj.errorCode || obj.ErrorCode;
};

const getErrorMessage = (
  obj: ApiErrorResponse | null,
  fallback1?: string,
  fallback2?: string
): string => {
  if (obj && isApiErrorResponse(obj)) {
    const message = obj.message || obj.error || obj.Message || obj.Error;
    if (message && typeof message === "string") return message;
  }
  return fallback1 || fallback2 || "Unknown error";
};

const encodePath = (filePath: string): string => {
  return filePath
    .split("/")
    .map(part => encodeURIComponent(part))
    .join("/");
};

// ============ API FUNCTIONS ============

export class AccountSuspendedError extends Error {
    constructor() {
        super("Account suspended");
        this.name = "AccountSuspendedError";
    }
}

export async function getBuckets(
    userId: string,
    regions: string[]
): Promise<Bucket[]> {
    const results = await Promise.all(
        regions.map(async region => {
            try {
                const url = `/api/users/${encodeURIComponent(
                    userId
                )}/regions/${encodeURIComponent(region)}/buckets?t=${Date.now()}`;

                const res = await fetch(
                    url,
                    withAuth({
                        cache: "no-store",
                        next: { revalidate: 0 },
                        headers: {
                            "Cache-Control":
                                "no-cache, no-store, max-age=0, must-revalidate",
                            Pragma: "no-cache",
                            Expires: "0",
                        },
                    })
                );

                if (res.status === 401) {
                    triggerSessionExpired("getBuckets");
                    throw new Error("Session expired");
                }

                // ✅ 403 = account suspended — throw a typed error so it
                // bubbles up through useBuckets to the UI unchanged.
                // Previously this fell into the catch block and returned []
                // silently, making suspension indistinguishable from "no buckets".
                if (res.status === 403) {
                    throw new AccountSuspendedError();
                }

                if (!res.ok) throw new Error(`Region ${region} fetch failed`);

                const json = (await res.json()) as BucketsListResponse;
                if (!Array.isArray(json.buckets))
                    throw new Error(`Invalid data for ${region}`);

                return json.buckets.map(b => ({
                    name: b.name,
                    region,
                    publicAccess: "Default",
                    creationDate: b.creationDate,
                    stats: {
                        objectCount: b.stats.objectCount,
                        size: b.stats.size,
                        versioning: b.stats.versioning || "Disabled",
                    },
                })) as Bucket[];
            } catch (error) {
                // ✅ Re-throw AccountSuspendedError — never swallow it.
                // All other errors (network, invalid data) are safe to swallow
                // per region and return [] so other regions still load.
                if (error instanceof AccountSuspendedError) {
                    throw error;
                }

                const message =
                    error instanceof Error ? error.message : String(error);
                console.error(
                    `Error fetching buckets for region ${region}:`,
                    message
                );
                return [] as Bucket[];
            }
        })
    );
    return results.flat();
}



export async function checkBucketExist(
  userId: string,
  region: string,
  bucketName: string
): Promise<CheckBucketExistResult> {
  try {
    const res = await fetch(
      `/api/users/${encodeURIComponent(
        userId
      )}/regions/${encodeURIComponent(
        region
      )}/exists/${encodeURIComponent(bucketName)}`,
      {
        method: "GET",
        cache: "no-store",
      }
    );

    const data = await res.json().catch(() => null);

    // ✅ Bucket does not exist (success case)
    if (res.ok && data?.exists === false) {
      return { exists: false };
    }

    // ⚠️ Bucket exists but owned by another account
    if (res.status === 409 && data?.owned === false) {
      return {
        exists: true,
        code: data?.code ?? "BucketOwnedByAnother",
        message: data?.message ?? "Bucket exists but is owned by another account",
        owned: false,
      };
    }

    // ⚠️ Bucket exists and owned by current user
    if (res.status === 409 && data?.owned === true) {
      return {
        exists: true,
        code: data?.code ?? "BucketAlreadyOwnedByYou",
        message: data?.message ?? "Bucket exists and is owned by you",
        owned: true,
        owner: data?.owner,
      };
    }

    // ❌ Any other unexpected failure
    if (!res.ok) {
      return {
        error: true,
        message: data?.error ?? data?.message ?? "Failed to check bucket existence",
      };
    }

    // ✅ Default: bucket does not exist
    return { exists: false };
  } catch (err) {
    console.error("[checkBucketExist] Error:", err);
    return {
      error: true,
      message: "Network error while checking bucket",
    };
  }
}

export async function createBucket(
  userId: string,
  region: string,
  payload: CreateBucketInput
): Promise<CreateBucketResponse> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets`;

  let tagsArray: Array<{ Key: string; Value: string }> | undefined;
  if (typeof payload.tags === "string" && payload.tags.trim().length > 0) {
    tagsArray = payload.tags
      .split(",")
      .map(p => p.trim())
      .map(pair => {
        const [k, v] = pair.split("=");
        return k && v ? { Key: k.trim(), Value: v.trim() } : null;
      })
      .filter((x): x is { Key: string; Value: string } => !!x);
    if (!tagsArray.length) tagsArray = undefined;
  }

  const res = await fetch(
    url,
    withAuth({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bucket: payload.name,
        versioningEnabled: Boolean(payload.versioning),
        ...(tagsArray ? { tags: tagsArray } : {}),
      }),
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("createBucket");
    throw new Error("Session expired");
  }

  const text = await res.text();
  const json = parseJson<ApiErrorResponse | CreateBucketResponse>(text);

  if (!res.ok) {
    const msg = getErrorMessage(
      json as ApiErrorResponse | null,
      text,
      `Create failed: ${res.status}`
    );
    const error = new ApiError(
      msg,
      res.status,
      text,
      json as ApiErrorResponse | undefined
    );
    console.error("Create bucket error:", error.message);
    throw error;
  }

  return (json as CreateBucketResponse) ?? { ok: true };
}


export async function deleteBucket(
  userId: string,
  region: string,
  bucketName: string,
  force?: boolean
): Promise<void> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}${force ? "?force=true" : ""}`;

  const res = await fetch(url, withAuth({ method: "DELETE" }));

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("deleteBucket");
    throw new Error("Session expired");
  }

  // Handle successful response
  if (res.ok) {
    const contentType = res.headers.get("content-type") || "";


    if (contentType.includes("application/json")) {
      const text = await res.text();
      if (text) {
        const json = parseJson<ApiErrorResponse>(text);


        if (json && (json.ok === false || json.success === false)) {
          const errorCode = getErrorCode(json);
          const errorMessage = getErrorMessage(json, text);

          // ✅ NEW: Check for uploads in progress FIRST
          if (
            errorCode === "UPLOADS_IN_PROGRESS" ||
            /uploads.*in progress/i.test(errorMessage)
          ) {
            const error = new ApiError(
              errorMessage || "Cannot delete bucket while uploads are in progress",
              200,
              text,
              json
            );
            error.code = "UPLOADS_IN_PROGRESS";
            throw error;
          }

          if (
            errorCode === "BucketNotEmpty" ||
            /BucketNotEmpty/i.test(errorMessage)
          ) {
            const error = new ApiError(
              errorMessage || "Bucket not empty",
              200,
              text,
              json
            );
            error.code = "BucketNotEmpty";
            throw error;
          }
        }
      }
    }
    return;
  }

  const status = res.status;
  const bodyText = await res.text();
  const parsed = parseJson<ApiErrorResponse>(bodyText);

  const errorMessage = getErrorMessage(
    parsed,
    bodyText,
    `Delete failed: ${res.status}`
  );


  const error = new ApiError(
    errorMessage,
    status,
    bodyText,
    parsed || undefined
  );

  const parsedCode = getErrorCode(parsed);

  // ✅ NEW: Check for uploads in progress
  if (parsedCode === "UPLOADS_IN_PROGRESS" || /uploads.*in progress/i.test(errorMessage)) {
    error.code = "UPLOADS_IN_PROGRESS";
  } else if (parsedCode === "BucketNotEmpty") {
    error.code = "BucketNotEmpty";
  } else if (
    status === 409 ||
    /bucketnotempty|not\s*empty|non-?empty/i.test(
      errorMessage.toLowerCase()
    )
  ) {
    error.code = "BucketNotEmpty";
  } else if (parsedCode) {
    error.code = parsedCode;
  }

  throw error;
}

export async function createFolder(
  userId: string,
  region: string,
  bucketName: string,
  prefix: string
): Promise<void> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/folders`;

  const res = await fetch(
    url,
    withAuth({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix }),
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("createFolder");
    throw new Error("Session expired");
  }

  const text = await res.text();
  const json = parseJson<ApiErrorResponse>(text);

  if (!res.ok) {
    const msg = getErrorMessage(
      json,
      text,
      `Create folder failed: ${res.status}`
    );
    const error = new ApiError(msg, res.status, text, json || undefined);
    console.error("Create folder error:", error.message);
    throw error;
  }
}

export async function deleteFolder(
  userId: string,
  region: string,
  bucketName: string,
  prefix: string,
  deleteAllVersions: boolean = false
): Promise<void> {
  const queryParams = new URLSearchParams();
  if (deleteAllVersions) {
    queryParams.append("deleteAllVersions", "true");
  }

  const queryString = queryParams.toString();
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/folders${queryString ? `?${queryString}` : ""}`;

  const res = await fetch(
    url,
    withAuth({
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefix }),
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("deleteFolder");
    throw new Error("Session expired");
  }

  const text = await res.text();
  const json = parseJson<ApiErrorResponse>(text);

  if (!res.ok) {
    const msg = getErrorMessage(
      json,
      text,
      `Delete folder failed: ${res.status}`
    );
    const error = new ApiError(msg, res.status, text, json || undefined);
    console.error("Delete folder error:", error.message);
    throw error;
  }
}

export async function downloadFile(
  userId: string,
  region: string,
  bucketName: string,
  filePath: string,
  fileName: string,
  versionId?: string
): Promise<void> {
  try {
    const encodedPath = encodePath(filePath);
    const downloadName = encodeURIComponent(fileName);

    let url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(bucketName)}/objects/download/${encodedPath}?downloadName=${downloadName}`;

    if (versionId) {
      url += `&versionId=${encodeURIComponent(versionId)}`;
    }

    // Cleanup after a short delay
    setTimeout(() => {
      // ✅ DIRECT DOWNLOAD - Shows immediately in browser
      // Create invisible anchor and trigger download
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();

      // Cleanup after a short delay
      setTimeout(() => {
        document.body.removeChild(link);
      }, 100);
    }, 100);
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(error.message || "Failed to download file");
    }
    throw new Error("Failed to download file. Please try again.");
  }
}



export async function renameObject(
  userId: string,
  region: string,
  bucketName: string,
  payload: {
    sourceKey: string;
    destinationKey: string;
    sourceVersionId?: string;
  }
): Promise<boolean> {
  const res = await fetch(
    `/api/users/${encodeURIComponent(
      userId
    )}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/rename`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Rename failed");
  }

  return true;
}



export async function shareFile(
  userId: string,
  region: string,
  bucketName: string,
  filePath: string,
  versionId?: string,
  expiresIn?: number,
  downloadName?: string
): Promise<ShareFileResponse> {
  try {
    const pathSegments = filePath.split("/").filter(Boolean);
    const pathString = pathSegments.map(encodeURIComponent).join("/");

    const query = new URLSearchParams();
    if (versionId) query.set("versionId", versionId);
    if (expiresIn) query.set("expiresIn", String(expiresIn));
    if (downloadName) query.set("downloadName", downloadName);

    const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/share/${pathString}${query.toString() ? `?${query.toString()}` : ""}`;

    const response = await fetch(url, {
      method: "GET",
    });

    // ✅ Check for 401 and trigger session expired modal
    if (response.status === 401) {
      triggerSessionExpired("shareFile");
      throw new Error("Session expired");
    }

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Share failed: ${response.status} - ${text}`);
    }

    const data: ShareFileResponse = await response.json();
    return data;
  } catch (error) {
    console.error("Error sharing file:", error);
    if (error instanceof Error) throw error;
    throw new Error("Failed to share file. Please try again.");
  }
}

export async function deleteFile(
  userId: string,
  region: string,
  bucketName: string,
  filePath: string,
  versionId?: string
): Promise<void> {
  try {
    const encodedPath = encodePath(filePath);

    const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
      region
    )}/buckets/${encodeURIComponent(bucketName)}/objects/${encodedPath}${versionId ? `?versionId=${encodeURIComponent(versionId)}` : ""
      }`;

    const response = await fetch(
      url,
      withAuth({
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (response.status === 401) {
      triggerSessionExpired("deleteFile");
      throw new Error("Session expired");
    }

    if (!response.ok) {
      const text = await response.text();
      const json = parseJson<ApiErrorResponse>(text);
      const msg = getErrorMessage(
        json,
        text,
        `Delete failed: ${response.status}`
      );
      throw new ApiError(msg, response.status, text, json || undefined);
    }
  } catch (error) {
    console.error("Error deleting file:", error);
    if (error instanceof ApiError) {
      throw error;
    }
    throw new Error("Failed to delete file. Please try again.");
  }
}

export async function getObjects(
  userId: string,
  region: string,
  bucketName: string,
  prefix: string = "",
  maxKeys: number = 1000,
  continuationToken?: string
): Promise<BucketObjectsResponse> {
  const params = new URLSearchParams({
    region,
    prefix,
    delimiter: "/",
    maxKeys: String(maxKeys),
  });

  if (continuationToken) {
    params.set("continuationToken", continuationToken);
  }

  const url = `/api/buckets/${encodeURIComponent(
    bucketName
  )}/objects?${params.toString()}`;

  const res = await fetch(url, {
    cache: "no-store",
  });

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("getObjects");
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const errorText = await res.text();
    const json = parseJson<ApiErrorResponse>(errorText);
    const msg = getErrorMessage(
      json,
      errorText,
      `Failed to fetch objects for bucket ${bucketName}`
    );
    throw new ApiError(msg, res.status, errorText, json || undefined);
  }

  return res.json() as Promise<BucketObjectsResponse>;
}


export async function getObjectVersions(
  userId: string,
  region: string,
  bucketName: string,
  prefix: string = "",
  keyMarker: string = "",
  versionIdMarker: string = "",
  maxKeys: number = 1000
) {
  try {
    const queryParams = new URLSearchParams({
      prefix,
      keyMarker,
      versionIdMarker,
      maxKeys: maxKeys.toString(),
    });

    const url = `/api/users/${encodeURIComponent(
      userId
    )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
      bucketName
    )}/objects/versions?${queryParams.toString()}`;

    const res = await fetch(
      url,
      withAuth({
        method: "GET",
        cache: "no-store",
        next: { revalidate: 0 },
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("getObjectVersions");
      throw new Error("Session expired");
    }

    if (!res.ok) {
      const errorText = await res.text();
      console.error("Failed to fetch object versions:", errorText);
      throw new Error(errorText || "Failed to fetch object versions");
    }

    const data = await res.json();

    return {
      isTruncated: data.isTruncated ?? false,
      nextKeyMarker: data.nextKeyMarker ?? null,
      nextVersionIdMarker: data.nextVersionIdMarker ?? null,
      items: Array.isArray(data.items) ? data.items : [],
    };
  } catch (error) {
    console.error("Error in getObjectVersions:", error);
    throw error;
  }
}

// ============ ACCESS KEY FUNCTIONS ============

function transformAccessKey(apiKey: RawAccessKeyResponse): AccessKey {
  const rawAccessKey = apiKey.access_key || apiKey.accessKey || "";
  const rawSecretKey = apiKey.secret_key || apiKey.secretKey || "";
  const rawUser = apiKey.user || apiKey.username || "";

  let userType: "root" | "sub" = "root";
  let user: string | undefined;

  if (rawUser && rawUser.includes(":")) {
    const [, subUser] = rawUser.split(":");
    if (subUser && subUser.trim()) {
      userType = "sub";
      user = subUser.trim();
    }
  } else {
    userType = "root";
    user = undefined;
  }

  return {
    accessKey: rawAccessKey,
    secretKey: rawSecretKey,
    createdAt:
      apiKey.created_at || apiKey.createdAt || new Date().toISOString(),
    status: apiKey.status || "active",
    userType,
    user,
  };
}

export async function createUserAccessKey(
  _userId: string,
  userType: "root" | "sub",
  subUserName?: string
): Promise<CreateAccessKeyResponse> {
  const url = "/api/access-keys";
  const cleanName = subUserName?.trim() ?? "";

  const body = userType === "root" ? { subUser: "" } : { subUser: cleanName };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/vnd.ceph.api.v1.0+json",
    },
    body: JSON.stringify(body),
  });

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("createUserAccessKey");
    throw new Error("Session expired");
  }

  const text = await res.text();
  let json: CreateKeyErrorResponse | CreateKeySuccessResponse;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    const errorJson = json as CreateKeyErrorResponse;
    const msg =
      errorJson?.message ||
      errorJson?.error ||
      `Create key failed (${res.status})`;
    const error: KeyLimitError = new Error(msg) as KeyLimitError;
    error.isKeyLimitError = res.status === 400 || res.status === 403;
    throw error;
  }

  const successJson = json as CreateKeySuccessResponse;
  const keyEntries = Object.entries(successJson)
    .filter(([key]) => !isNaN(Number(key)))
    .map(([, val]) => val)
    .filter(
      (
        val
      ): val is {
        access_key: string;
        secret_key: string;
        user?: string;
      } =>
        typeof val === "object" &&
        val !== null &&
        "access_key" in val &&
        "secret_key" in val
    );

  if (!keyEntries.length) {
    throw new Error("No access key returned from backend");
  }

  const firstKey = keyEntries[0];

  return {
    ok: true,
    accessKey: firstKey.access_key,
    secretKey: firstKey.secret_key,
    userType,
    user: firstKey.user,
  };
}

export async function getAccessKeys(
  userId: string,
  filterByType?: "root" | "sub"
): Promise<AccessKey[]> {
  const url = "/api/access-keys";

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      next: { revalidate: 0 },
      headers: {
        "Cache-Control":
          "no-cache, no-store, max-age=0, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    });

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("getAccessKeys");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | GetAccessKeysResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Get access keys failed: ${res.status}`
      );
      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );
      console.error("Get access keys error:", error.message);
      throw error;
    }

    const response = json as GetAccessKeysResponse;
    let keys: RawAccessKeyResponse[] = [];

    if (response && Array.isArray(response.keys)) {
      keys = response.keys as RawAccessKeyResponse[];
    } else if (response && Array.isArray(response.accessKeys)) {
      keys = response.accessKeys as RawAccessKeyResponse[];
    } else if (Array.isArray(json)) {
      keys = json as RawAccessKeyResponse[];
    }

    const transformedKeys = keys.map(transformAccessKey);

    if (filterByType) {
      return transformedKeys.filter(key => key.userType === filterByType);
    }

    return transformedKeys;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error getting access keys:", message);
    throw new Error("Failed to get access keys. Please try again.");
  }
}


export async function deleteAccessKey(accessKey: string): Promise<void> {
  const url = `/api/access-keys/${encodeURIComponent(accessKey)}`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    });

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("deleteAccessKey");
      throw new Error("Session expired");
    }

    if (!res.ok) {
      const text = await res.text();
      const json = parseJson<ApiErrorResponse>(text);
      const msg = getErrorMessage(
        json,
        text,
        `Delete access key failed: ${res.status}`
      );
      const error = new ApiError(
        msg,
        res.status,
        text,
        json || undefined
      );
      console.error("Delete access key error:", error.message);
      throw error;
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const text = await res.text();
      if (text) {
        const json = parseJson<ApiErrorResponse>(text);
        if (json && (json.ok === false || json.success === false)) {
          const errorMessage = getErrorMessage(json, text);
          throw new ApiError(
            errorMessage || "Delete access key failed",
            200,
            text,
            json
          );
        }
      }
    }
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : String(error);
    console.error("Error deleting access key:", message);
    throw new Error("Failed to delete access key. Please try again.");
  }
}

export async function getRootAccessKeys(userId: string): Promise<AccessKey[]> {
  return getAccessKeys(userId, "root");
}


export async function getSubUserAccessKeys(
  userId: string
): Promise<AccessKey[]> {
  return getAccessKeys(userId, "sub");
}

// ============ REGION ACCESS FUNCTIONS ============

type RegionKey = "idr" | "bom";

const REGION_KEY_MAP: Record<string, RegionKey> = {
  idr01: "idr",
  bom01: "bom",
};

export async function getUserAccessData(
  regions: string[],
  opts?: FetchOptions
): Promise<UserAccessData> {
  const safeAllowAll = Object.fromEntries(regions.map(r => [r, true]));

  const safeFallback: UserAccessData = {
    status: "active",
    trialActive: false,
    trialCreatedAt: null,
    allowedRegions: safeAllowAll,
  };

  try {
    const res = await fetch("/api/user-status", {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: opts?.signal,
    });

    if (!res.ok) {
      console.error("Region access API returned non-OK:", res.status);
      return safeFallback;
    }

    const data = (await res.json()) as RegionAccessResponse;

    const trialActive = data.trial?.active === true;
    const trialCreatedAt = trialActive
      ? data.trial?.createdAt || null
      : null;
    const idrReason = data.idr?.reason;
    const bomReason = data.bom?.reason;

    const isActive =
      trialActive ||
      idrReason === "active" ||
      bomReason === "active" ||
      idrReason === "trial" ||
      bomReason === "trial";

    const status: "active" | "suspended" = isActive
      ? "active"
      : "suspended";

    let allowedRegions: Record<string, boolean>;

    if (trialActive) {
      allowedRegions = safeAllowAll;
    } else {
      allowedRegions = {};
      for (const region of regions) {
        const apiKey = REGION_KEY_MAP[region];
        const regionStatus = data[apiKey];

        allowedRegions[region] =
          regionStatus?.allowed === true &&
          (regionStatus.reason === "active" ||
            regionStatus.reason === "trial");
      }
    }

    return {
      status,
      trialActive,
      trialCreatedAt,
      allowedRegions,
      rawResponse: data,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.warn("getUserAccessData aborted");
      return safeFallback;
    }
    console.error("Error fetching user access data:", error);
    return safeFallback;
  }
}



// ============ POLICY TEMPLATES  FUNCTIONS ============

export async function getPolicyTemplates(
  userId: string,
  region: string,
  bucketName: string,
  opts?: FetchOptions
): Promise<PolicyTemplate[]> {
  if (!userId || !region || !bucketName) {
    console.warn("getPolicyTemplates: missing required parameters");
    return [];
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}&action=templates`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("getPolicyTemplates");
      throw new Error("Session expired");
    }

    if (!res.ok) {
      console.error(
        `getPolicyTemplates: server returned ${res.status}`,
        await res.text().catch(() => "")
      );
      return [];
    }

    const json = (await res.json()) as PolicyTemplatesResponse;

    if (json && Array.isArray(json.templates)) {
      return json.templates;
    }

    return [];
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.warn("getPolicyTemplates aborted");
      return [];
    }

    console.error(
      "getPolicyTemplates error:",
      error instanceof Error ? error.message : error
    );
    return [];
  }
}

export async function generateBucketPolicy(
  userId: string,
  region: string,
  bucketName: string,
  body: PolicyGenerateInput,
  opts?: FetchOptions
): Promise<GeneratedPolicy | null> {
  if (!userId || !region || !bucketName) {
    console.warn("generateBucketPolicy: missing required parameters");
    return null;
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}&action=generate`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("generateBucketPolicy");
      throw new Error("Session expired");
    }

    const text = await res.text();

    if (!res.ok) {
      console.error("generateBucketPolicy error:", res.status, text);
      return null;
    }

    const json = JSON.parse(text);

    return json as GeneratedPolicy;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("generateBucketPolicy aborted");
      return null;
    }
    console.error("generateBucketPolicy exception:", err);
    return null;
  }
}

export async function validateBucketPolicy(
  userId: string,
  region: string,
  bucketName: string,
  body: PolicyValidateInput,
  opts?: FetchOptions
): Promise<PolicyValidateResponse | null> {
  if (!userId || !region || !bucketName) {
    console.warn("validateBucketPolicy: missing required params");
    return null;
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}&action=validate`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("validateBucketPolicy");
      throw new Error("Session expired");
    }

    const text = await res.text();

    if (!res.ok) {
      console.error("validateBucketPolicy error:", res.status, text);
      return null;
    }

    return JSON.parse(text) as PolicyValidateResponse;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("validateBucketPolicy aborted");
      return null;
    }
    console.error("validateBucketPolicy exception:", err);
    return null;
  }
}

export async function updateBucketPolicy(
  userId: string,
  region: string,
  bucketName: string,
  data: PolicyUpdateInput,
  opts?: FetchOptions
): Promise<PolicyUpdateResponse | null> {
  if (!userId || !region || !bucketName) {
    console.warn("updateBucketPolicy: missing required parameters");
    return null;
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("updateBucketPolicy");
      throw new Error("Session expired");
    }

    const text = await res.text();

    if (!res.ok) {
      console.error("updateBucketPolicy error:", res.status, text);
      return null;
    }

    return JSON.parse(text) as PolicyUpdateResponse;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("updateBucketPolicy aborted");
      return null;
    }
    console.error("updateBucketPolicy exception:", err);
    return null;
  }
}

export async function getBucketPolicy(
  userId: string,
  region: string,
  bucketName: string,
  opts?: FetchOptions
): Promise<BucketPolicyResponse | null> {
  if (!userId || !region || !bucketName) {
    console.warn("getBucketPolicy: missing required params");
    return null;
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "GET",
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("getBucketPolicy");
      throw new Error("Session expired");
    }

    const text = await res.text();

    if (!res.ok) {
      console.error("getBucketPolicy error:", res.status, text);
      return null;
    }

    return JSON.parse(text) as BucketPolicyResponse;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("getBucketPolicy aborted");
      return null;
    }
    console.error("getBucketPolicy exception:", err);
    return null;
  }
}

export async function deleteBucketPolicy(
  userId: string,
  region: string,
  bucketName: string,
  opts?: FetchOptions
): Promise<DeletePolicyResponse | null> {
  if (!userId || !region || !bucketName) {
    console.warn("deleteBucketPolicy: missing required parameters");
    return null;
  }

  const url = `/api/bucket-policy?region=${encodeURIComponent(
    region
  )}&bucketName=${encodeURIComponent(bucketName)}`;

  try {
    const res = await fetch(
      url,
      withAuth({
        method: "DELETE",
        cache: "no-store",
        signal: opts?.signal,
      })
    );

    // ✅ Check for 401 and trigger session expired modal
    if (res.status === 401) {
      triggerSessionExpired("deleteBucketPolicy");
      throw new Error("Session expired");
    }

    const text = await res.text();

    if (!res.ok) {
      console.error("deleteBucketPolicy error:", res.status, text);
      return null;
    }

    return JSON.parse(text) as DeletePolicyResponse;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      console.warn("deleteBucketPolicy aborted");
      return null;
    }
    console.error("deleteBucketPolicy exception:", err);
    return null;
  }
}






// ============ CORS FUNCTIONS ============

export async function getBucketCors(
  userId: string,
  region: string,
  bucketName: string
): Promise<GetCorsResponse> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/cors`;


  const res = await fetch(
    url,
    withAuth({
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("getBucketCors");
    throw new Error("Session expired");
  }

  if (!res.ok) {
    throw new Error(`Failed to fetch CORS: ${res.statusText}`);
  }

  const json = await res.json();

  if (!json || !Array.isArray(json.corsRules)) {
    return { corsRules: [] };
  }

  return json as GetCorsResponse;
}

export async function updateBucketCors(
  userId: string,
  region: string,
  bucketName: string,
  payload: UpdateCorsPayload
): Promise<SimpleOkResponse> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/cors`;

  const res = await fetch(
    url,
    withAuth({
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("updateBucketCors");
    throw new Error("Session expired");
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to update CORS");
  }

  return (await res.json()) as SimpleOkResponse;
}

export async function deleteBucketCors(
  userId: string,
  region: string,
  bucketName: string
): Promise<SimpleOkResponse> {
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(
    region
  )}/buckets/${encodeURIComponent(bucketName)}/cors`;

  const res = await fetch(
    url,
    withAuth({
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
    })
  );

  // ✅ Check for 401 and trigger session expired modal
  if (res.status === 401) {
    triggerSessionExpired("deleteBucketCors");
    throw new Error("Session expired");

  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || "Failed to delete CORS");
  }

  return (await res.json()) as SimpleOkResponse;
}



///==========================================
//////New Subuser functions //////
//============================================





export type SubuserStatus = "active" | "suspended" | "deleted";

export interface SharedBucket {
  id: string;
  bucket: string;
  region: string;
  prefix: string | null;
  permission_template: BucketPermissionTemplate;
  status: "active" | "suspended";
  suspended_reason: string | null;
  shared_at: string;
}

export interface RawSubuserResponse {
  KC_id: string;
  username: string;
  email: string;
  description?: string;
  quota?: number;
  op_mask?: string;
  regions: string[];
  status: SubuserStatus;
  shared_buckets_count: number;
  shared_buckets: SharedBucket[];
  createdAt: string;
  updatedAt: string;
}

export interface GetSubusersResponse {
  count: number;
  subusers: RawSubuserResponse[];
}

export async function getSubusers(
  userId: string,
  status?: "active" | "suspended" | "deleted"
): Promise<{ count: number; subusers: RawSubuserResponse[] }> {
  const query = new URLSearchParams();

  if (status) {
    query.set("status", status);
  }

  // Always use relative URL - works both client and server side in Next.js
  const url = `/api/internal/subusers/${encodeURIComponent(userId)}${query.toString() ? `?${query.toString()}` : ""
    }`;

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      if (typeof window !== "undefined") {
        triggerSessionExpired("getSubusers");
      }
      throw new Error("Session expired");
    }

    const text = await res.text();

    // Handle empty response
    if (!text) {
      return { count: 0, subusers: [] };
    }

    const json = parseJson<ApiErrorResponse | GetSubusersResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Get subusers failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Get subusers error:", error.message);
      throw error;
    }

    const response = json as GetSubusersResponse;

    return {
      count: typeof response?.count === "number" ? response.count : 0,
      subusers: Array.isArray(response?.subusers)
        ? response.subusers
        : [],
    };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.error("Error getting subusers:", message);
    throw new Error("Failed to get subusers. Please try again.");
  }
}


export interface CreateSubuserPayload {
  parent_KC_id: string;
  username: string;
  email: string;
  description?: string;
  quota?: number | null;
  op_mask?: string;
  regions: string[];
}

export interface CreatedSubuser {
  KC_id: string;
  username: string;
  email: string;
  description?: string;
  quota?: number | null;
  op_mask?: string;
  regions: string[];
  status: "active" | "suspended" | "deleted";
  createdAt: string;
}

export interface CreateSubuserResponse {
  message: string;
  subuser: CreatedSubuser;
  credentials: {
    accessKey: string;
    secretKey: string;
  };
}


export async function createSubuser(
  payload: CreateSubuserPayload
): Promise<CreateSubuserResponse> {
  const url = "/api/internal/subusers/register";

  try {
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("createSubuser");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | CreateSubuserResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Create subuser failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Create subuser error:", error.message);
      throw error;
    }

    return json as CreateSubuserResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.error("Error creating subuser:", message);
    throw new Error("Failed to create subuser. Please try again.");
  }
}



export interface UpdateSubuserPayload {
  description?: string;
  quota?: number;
  op_mask?: string;
}

export interface UpdateSubuserResponse {
  message: string;
  subuser: RawSubuserResponse;
}



export async function updateSubuser(
  userId: string,
  payload: UpdateSubuserPayload
): Promise<UpdateSubuserResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(userId)}`;

  try {
    const res = await fetch(url, {
      method: "PUT",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("updateSubuser");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | UpdateSubuserResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Update subuser failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Update subuser error:", error.message);
      throw error;
    }

    return json as UpdateSubuserResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.error("Error updating subuser:", message);
    throw new Error("Failed to update subuser. Please try again.");
  }
}



export interface DeleteSubuserResponse {
  message: string;
  KC_id: string;
}

export async function deleteSubuser(
  userId: string
): Promise<DeleteSubuserResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(userId)}`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("deleteSubuser");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | DeleteSubuserResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Delete subuser failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Delete subuser error:", error.message);
      throw error;
    }

    return json as DeleteSubuserResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.error("Error deleting subuser:", message);
    throw new Error("Failed to delete subuser. Please try again.");
  }
}


export interface SuspendSubuserPayload {
  suspended: boolean;
}

export interface SuspendSubuserResponse {
  message: string;
  KC_id: string;
  status: "active" | "suspended";
}



export async function suspendSubuser(
  userId: string,
  payload: SuspendSubuserPayload
): Promise<SuspendSubuserResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/suspend`;

  try {
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("suspendSubuser");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | SuspendSubuserResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Suspend/activate subuser failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Suspend subuser error:", error.message);
      throw error;
    }

    return json as SuspendSubuserResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.error("Error suspending/activating subuser:", message);
    throw new Error("Failed to update subuser status. Please try again.");
  }
}




export type UserType = "user" | "subuser";
export type KeyStatus = "active" | "inactive";
export type OwnerType = "parent" | "subuser";

export interface UserKey {
  id: string;
  access_key: string;
  region: string;
  status: KeyStatus;
  createdAt: string;
  owner_type: OwnerType;
  owner_id: string;
  owner_username?: string;
}

export interface UserKeysResponse {
  KC_id: string;
  user_type: UserType;
  limits: {
    current: number;
    max: number;
  };
  keys: UserKey[];
}

export async function getUserKeys(
  userId: string
): Promise<UserKeysResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/keys`;

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      next: { revalidate: 0 },
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("getUserKeys");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | UserKeysResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Get user keys failed: ${res.status}`
      );

      throw new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );
    }

    return json as UserKeysResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error getting user keys:", error);
    throw new Error("Failed to get user keys. Please try again.");
  }
}



export interface CreateUserKeyPayload {
  region?: string;
}

export interface CreateUserKeyResponse {
  message: string;
  KC_id: string;
  region: string;
  credentials: {
    accessKey: string;
    secretKey: string;
  };
}




export async function createUserKey(
  userId: string,
  payload?: CreateUserKeyPayload
): Promise<CreateUserKeyResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/keys`;

  try {
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload ?? {}),
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("createUserKey");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | CreateUserKeyResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Create user key failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Create user key error:", error.message);
      throw error;
    }

    return json as CreateUserKeyResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error creating user key:", error);
    throw new Error("Failed to create key. Please try again.");
  }
}





export interface DeleteUserKeyResponse {
  message: string;
  KC_id: string;
  key_id: string;
}


export async function deleteUserKey(
  userId: string,
  keyId: string
): Promise<DeleteUserKeyResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/keys/${encodeURIComponent(keyId)}`;

  try {
    const res = await fetch(url, {
      method: "DELETE",
      cache: "no-store",
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("deleteUserKey");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | DeleteUserKeyResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Delete key failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Delete user key error:", error.message);
      throw error;
    }

    return json as DeleteUserKeyResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error deleting user key:", error);
    throw new Error("Failed to delete key. Please try again.");
  }
}







export interface ToggleUserKeyPayload {
  active: boolean;
}

export interface ToggleUserKeyResponse {
  message: string;
  KC_id: string;
  key_id: string;
  status: KeyStatus;
  access_key?: string;
}




export async function toggleUserKeyStatus(
  userId: string,
  keyId: string,
  payload: ToggleUserKeyPayload
): Promise<ToggleUserKeyResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/keys/${encodeURIComponent(keyId)}`;

  try {
    const res = await fetch(url, {
      method: "PATCH",
      cache: "no-store",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("toggleUserKeyStatus");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | ToggleUserKeyResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Toggle key status failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Toggle key status error:", error.message);
      throw error;
    }

    return json as ToggleUserKeyResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error toggling key status:", error);
    throw new Error("Failed to update key status. Please try again.");
  }
}




export interface RotateUserKeyResponse {
  message: string;
  KC_id: string;
  old_key_id: string;
  region: string;
  credentials: {
    accessKey: string;
    secretKey: string;
  };
}



export async function rotateUserKey(
  userId: string,
  keyId: string
): Promise<RotateUserKeyResponse> {
  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    userId
  )}/keys/${encodeURIComponent(keyId)}/rotate`;

  try {
    const res = await fetch(url, {
      method: "POST",
      cache: "no-store",
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("rotateUserKey");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | RotateUserKeyResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Rotate key failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Rotate key error:", error.message);
      throw error;
    }

    return json as RotateUserKeyResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error rotating key:", error);
    throw new Error("Failed to rotate key. Please try again.");
  }
}


export type BucketPermissionTemplate =
  | "read_only"
  | "write_only"
  | "read_write"
  | "upload_only"
  | "custom";

// ============ Subuser Usage ============



export interface UsageTotals {
  size_bytes: number;
  objects_count: number;
}

// ---------- Summary Response ----------

export interface SubuserUsageSummary {
  totals: UsageTotals;
  buckets: unknown[];
}

// ---------- Bucket-specific Response ----------

export interface BucketUsageStats {
  size_bytes: number;
  size_formatted: string;
}

export interface SubuserBucketUsage {
  bucket_stats: BucketUsageStats;
  share_info: unknown;
}

// ---------- Union ----------

export type GetSubuserUsageResponse =
  | SubuserUsageSummary
  | SubuserBucketUsage;





export async function getSubuserUsage(
  subuserId: string,
  params?: {
    bucket?: string;
    region?: string;
  }
): Promise<GetSubuserUsageResponse> {
  const query = new URLSearchParams();

  if (params?.bucket) query.set("bucket", params.bucket);
  if (params?.region) query.set("region", params.region);

  const url = `/api/internal/subusers/detail/${encodeURIComponent(
    subuserId
  )}/usage${query.toString() ? `?${query.toString()}` : ""}`;

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
    });

    // ✅ Session expired handling
    if (res.status === 401) {
      triggerSessionExpired("getSubuserUsage");
      throw new Error("Session expired");
    }

    const text = await res.text();
    const json = parseJson<ApiErrorResponse | GetSubuserUsageResponse>(text);

    if (!res.ok) {
      const msg = getErrorMessage(
        json as ApiErrorResponse | null,
        text,
        `Get subuser usage failed: ${res.status}`
      );

      const error = new ApiError(
        msg,
        res.status,
        text,
        json as ApiErrorResponse | undefined
      );

      console.error("Get subuser usage error:", error.message);
      throw error;
    }

    return json as GetSubuserUsageResponse;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Error getting subuser usage:", error);
    throw new Error("Failed to get subuser usage. Please try again.");
  }
}












////////////////////////ACCESS POLICY (CANONICAL)///////////////////////////////////

export type BucketAccessRule = AccessRule;

export type BucketAccessResponse = ListAccessRulesResponse;

export interface SubuserBucketAccessResponse extends BucketAccessResponse {
  subuser_id: string;
}

export interface SubuserAccessRuleSummary {
  id: string;
  bucket_name: string;
  bucket_region: string;
  permission_display: string;
  scope_display: string;
  status: "active" | "suspended" | "expired";
  prefix: string | null;
}

export interface SubuserAccessResponse {
  grantee_id: string;
  rules_count: number;
  rules: SubuserAccessRuleSummary[];
}

export interface CreateBucketAccessRuleInput extends Omit<CreateAccessRulePayload, "bucket_name"> {
  bucket_region: string;
}

export interface UpdateBucketAccessRuleInput extends Omit<UpdateAccessRulePayload, "bucket_name"> {
  bucket_region: string;
}

export interface UpdateBucketAccessRuleResponse {
  message: string;
  rule: BucketAccessRule;
}

export interface DeleteBucketAccessRuleResponse {
  success: boolean;
  message: string;
}

export interface SuspendBucketAccessRuleInput {
  reason?: string;
}

export interface SuspendBucketAccessRuleResponse {
  message: string;
  rule: BucketAccessRule;
}

export interface ResumeBucketAccessRuleResponse {
  message: string;
  rule: BucketAccessRule;
}

export async function getBucketAccessRules(
  bucketName: string,
  region: string
): Promise<BucketAccessResponse> {
  const url = `/api/policies?bucket=${encodeURIComponent(bucketName)}&region=${encodeURIComponent(region)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error || `Failed to fetch bucket access rules: ${res.status}`
    );
  }

  return res.json();
}

export async function getSubuserBucketAccessRules(
  bucketName: string,
  subuserId: string,
  region: string
): Promise<SubuserBucketAccessResponse> {
  const data = await getBucketAccessRules(bucketName, region);
  const rules = (data.rules || []).filter(
    (rule) => rule.grantee_type === "subuser" && rule.grantee_id === subuserId
  );

  return {
    ...data,
    subuser_id: subuserId,
    rules_count: rules.length,
    rules,
  };
}


/**
 * Get access rules for a subuser across ALL buckets
 * (summary view, backend-aggregated)
 *
 * @param subuserId - Subuser KC_id
 */
export async function getSubuserAccessRules(
  userId: string
): Promise<SubuserAccessResponse> {
  const url = `/api/internal/subusers/${encodeURIComponent(userId)}/buckets`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error ||
      `Failed to fetch subuser access rules: ${res.status}`
    );
  }

  return res.json();
}

export async function updateBucketAccessRule(
  bucketName: string,
  ruleId: string,
  payload: UpdateBucketAccessRuleInput
): Promise<UpdateBucketAccessRuleResponse> {
  const url = `/api/policies/${encodeURIComponent(ruleId)}`;

  const res = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      ...payload,
      bucket_name: bucketName,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error ||
      `Failed to update bucket access rule: ${res.status}`
    );
  }

  return res.json();
}

export async function deleteBucketAccessRule(
  bucketName: string,
  ruleId: string,
  region: string
): Promise<DeleteBucketAccessRuleResponse> {
  const url = `/api/policies/${encodeURIComponent(
    ruleId
  )}?bucket=${encodeURIComponent(bucketName)}&region=${encodeURIComponent(region)}`;

  const res = await fetch(url, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error ||
      `Failed to revoke bucket access rule: ${res.status}`
    );
  }

  return res.json();
}

export async function suspendBucketAccessRule(
  bucketName: string,
  ruleId: string,
  region: string,
  payload: SuspendBucketAccessRuleInput
): Promise<SuspendBucketAccessRuleResponse> {
  const url = `/api/policies/${encodeURIComponent(
    ruleId
  )}/suspend?bucket=${encodeURIComponent(bucketName)}&region=${encodeURIComponent(region)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error ||
      `Failed to suspend bucket access rule: ${res.status}`
    );
  }

  return res.json();
}

export async function resumeBucketAccessRule(
  bucketName: string,
  ruleId: string,
  region: string
): Promise<ResumeBucketAccessRuleResponse> {
  const url = `/api/policies/${encodeURIComponent(
    ruleId
  )}/resume?bucket=${encodeURIComponent(bucketName)}&region=${encodeURIComponent(region)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error ||
      `Failed to resume bucket access rule: ${res.status}`
    );
  }

  return res.json();
}

export async function createBucketAccessRule(
  bucketName: string,
  payload: CreateBucketAccessRuleInput
) {
  const res = await fetch(`/api/policies`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      ...payload,
      bucket_name: bucketName,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      errorData.error || `Failed to create access rule (${res.status})`
    );
  }

  return res.json();
}
