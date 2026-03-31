// hooks/use-bucket-settings.ts
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { withAuth } from "@/lib/auth/headers";

// ============================================
// TYPES
// ============================================

export type BucketVersioningState = "Enabled" | "Suspended";

export interface BucketStats {
  bucketname: string;
  "current-size": string;
  "total-objects": number;
  versioning: "Enabled" | "Disabled" | "Turned Off";
  tags: Record<string, string>;
  "modified-on": string;
  "created-on": string;
}

export interface BucketQuota {
  enabled: boolean;
  max_size_kb: number;
  max_size_gb: number;
  max_objects: number;
}

export interface PublicAccessStatus {
  is_public: boolean;
  rule?: {
    id: string;
    bucket_name: string;
    rule_type: string;
    permissions: string[];
  };
}

export interface BucketSettingsErrors {
  stats: string | null;
  quota: string | null;
  publicAccess: string | null;
}

export interface BucketSettingsResponse {
  bucket: string;
  region: string;
  stats: BucketStats | null;
  quota: {
    bucket: string;
    region: string;
    quota: BucketQuota;
  } | null;
  publicAccess: PublicAccessStatus | null;
  errors?: BucketSettingsErrors;
}

// ============================================
// QUERY KEY FACTORY
// ============================================

export const bucketSettingsKeys = {
  all: ["bucket-settings"] as const,
  detail: (bucket: string, region: string) =>
    [...bucketSettingsKeys.all, bucket, region] as const,
};

// ============================================
// FETCH FUNCTIONS
// ============================================

async function fetchBucketSettings(
  bucketName: string,
  region: string
): Promise<BucketSettingsResponse> {
  const params = new URLSearchParams({ region });
  const res = await fetch(
    `/api/buckets/${encodeURIComponent(bucketName)}/settings?${params}`,
    withAuth({ cache: "no-store" })
  );

  // 200 = all ok, 207 = partial failure (some sections have data)
  if (res.status === 200 || res.status === 207) {
    return res.json();
  }

  // 502 or other = total failure
  const error = await res.json().catch(() => ({}));
  throw new Error(error.error || "Failed to fetch bucket settings");
}

async function updateVersioning(
  bucketName: string,
  region: string,
  status: BucketVersioningState
): Promise<{ status: BucketVersioningState }> {
  const params = new URLSearchParams({ region });
  const res = await fetch(
    `/api/buckets/${encodeURIComponent(bucketName)}/settings/versioning?${params}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }
  );

  const text = await res.text();

  if (!res.ok) {
    throw new Error(text || "Failed to update bucket versioning");
  }

  return JSON.parse(text);
}

async function updateQuota(
  bucketName: string,
  region: string,
  payload: { quotaGB: number; maxObjects?: number }
): Promise<{ ok: boolean; bucket: string; region: string; quota: BucketQuota }> {
  const params = new URLSearchParams({ region });
  const res = await fetch(
    `/api/buckets/${encodeURIComponent(bucketName)}/settings/quota?${params}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || "Failed to update bucket quota");
  }

  return res.json();
}

async function enablePublicAccess(
  bucketName: string,
  payload: { bucket_region: string }
): Promise<{
  message: string;
  is_public: boolean;
  rule: {
    id: string;
    bucket_name: string;
    rule_type: string;
    permissions: string[];
  }
}> {
  const res = await fetch(
    `/api/buckets/${encodeURIComponent(bucketName)}/settings/public`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || "Failed to enable public access");
  }

  return res.json();
}

async function disablePublicAccess(
  bucketName: string,
  payload: { bucket_region: string }
): Promise<{ message: string; is_public: boolean; revoked_rule_id?: string }> {
  const res = await fetch(
    `/api/buckets/${encodeURIComponent(bucketName)}/settings/public`,
    {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    throw new Error(error.error || "Failed to disable public access");
  }

  return res.json();
}

// ============================================
// UNIFIED HOOK
// ============================================

export interface UseBucketSettingsParams {
  bucketName: string;
  region: string;
  enabled?: boolean;
}

/**
 * Unified hook for all bucket settings operations
 * Fetches all settings (stats, quota, public access) in one call
 * Provides mutation methods for versioning, quota, and public access
 */
export function useBucketSettings({
  bucketName,
  region,
  enabled = true,
}: UseBucketSettingsParams) {
  const queryClient = useQueryClient();

  // Main query - fetch all settings
  const {
    data,
    isLoading,
    error,
    refetch: refetchSettings,
  } = useQuery<BucketSettingsResponse>({
    queryKey: bucketSettingsKeys.detail(bucketName, region),
    queryFn: () => fetchBucketSettings(bucketName, region),
    enabled: enabled && !!bucketName && !!region,
    staleTime: 30000,
    refetchOnWindowFocus: true,
    retry: 2,
  });

  // Versioning mutation
  const versioningMutation = useMutation({
    mutationFn: (status: BucketVersioningState) =>
      updateVersioning(bucketName, region, status),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bucketSettingsKeys.detail(bucketName, region),
      });
      queryClient.invalidateQueries({
        queryKey: ["buckets"],
        exact: false,
      });
    },
  });

  // Quota mutation
  const quotaMutation = useMutation({
    mutationFn: (payload: { quotaGB: number; maxObjects?: number }) =>
      updateQuota(bucketName, region, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bucketSettingsKeys.detail(bucketName, region),
      });
    },
  });

  // Public access mutations
  const enablePublicMutation = useMutation({
    mutationFn: (payload: { bucket_region: string }) =>
      enablePublicAccess(bucketName, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bucketSettingsKeys.detail(bucketName, region),
      });
      queryClient.invalidateQueries({
        queryKey: ["bucketAccess", bucketName],
      });
    },
  });

  const disablePublicMutation = useMutation({
    mutationFn: (payload: { bucket_region: string }) =>
      disablePublicAccess(bucketName, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: bucketSettingsKeys.detail(bucketName, region),
      });
      queryClient.invalidateQueries({
        queryKey: ["bucketAccess", bucketName],
      });
    },
  });

  return {
    // Data
    settings: data ?? null,
    stats: data?.stats ?? null,
    quota: data?.quota?.quota ?? null,
    publicAccess: data?.publicAccess ?? null,

    // Loading states
    isLoading,
    isUpdatingVersioning: versioningMutation.isPending,
    isUpdatingQuota: quotaMutation.isPending,
    isUpdatingPublic:
      enablePublicMutation.isPending || disablePublicMutation.isPending,

    // Error (total failure)
    error: error as Error | null,

    // Per-section errors (partial failures)
    sectionErrors: data?.errors ?? null,

    // Actions
    updateVersioning: versioningMutation.mutateAsync,
    updateQuota: quotaMutation.mutateAsync,
    enablePublicAccess: enablePublicMutation.mutateAsync,
    disablePublicAccess: disablePublicMutation.mutateAsync,

    // Refetch
    refetch: refetchSettings,
  };
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Generate public URL for accessing bucket objects
 */
export function getPublicObjectUrl(
  bucket: string,
  region: string,
  objectKey?: string
): string {
  const baseUrl = `https://${bucket}.${region}.zata.ai`;
  return objectKey ? `${baseUrl}/${objectKey}` : `${baseUrl}/`;
}

/**
 * Format quota size for display
 */
export function formatQuotaSize(sizeGB: number): string {
  if (sizeGB === -1) return "Unlimited";
  if (sizeGB >= 1024) return `${(sizeGB / 1024).toFixed(1)} TB`;
  return `${sizeGB} GB`;
}

/**
 * Format object count for display
 */
export function formatObjectCount(count: number): string {
  if (count === -1) return "Unlimited";
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return count.toString();
}
