// hooks/use-access-policies.ts
/**
 * React Query hooks for managing access policies
 */

import {
  useQuery,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
  type UseMutationResult,
} from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  AccessRule,
  ListAccessRulesResponse,
  AccessRulesPageResponse,
  AccessListFilters,
  CreateAccessRulePayload,
  UpdateAccessRulePayload,
  PermissionPresetsResponse,
} from "@/types/access";

// ========== Query Keys ==========

export const accessPolicyKeys = {
  all: ["access-policies"] as const,
  lists: () => [...accessPolicyKeys.all, "list"] as const,
  ownerLists: () => [...accessPolicyKeys.all, "owner-list"] as const,
  ownerList: (filters: AccessListFilters) =>
    [
      ...accessPolicyKeys.ownerLists(),
      filters.bucket_name ?? "all-buckets",
      filters.bucket_region ?? "all-regions",
      filters.status ?? "all",
      filters.q ?? "",
      filters.limit ?? 20,
    ] as const,
  list: (bucket: string, region: string) =>
    [...accessPolicyKeys.lists(), bucket, region] as const,
  details: (bucket: string, region: string, ruleId: string) =>
    [...accessPolicyKeys.list(bucket, region), ruleId] as const,
  presets: () => [...accessPolicyKeys.all, "presets"] as const,
};

// ========== API Helpers ==========

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "content-type": "application/json",
      ...options?.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || data.message || "Request failed");
  }

  return data;
}

// ========== Fetch Functions ==========

async function listAccessRules(
  bucket: string,
  region: string
): Promise<ListAccessRulesResponse> {
  return fetchJson<ListAccessRulesResponse>(
    `/api/policies?bucket=${encodeURIComponent(bucket)}&region=${encodeURIComponent(region)}`
  );
}

async function listOwnerAccessRules(
  filters: AccessListFilters & { cursor?: string | null }
): Promise<AccessRulesPageResponse> {
  const params = new URLSearchParams();

  if (filters.cursor) params.set("cursor", filters.cursor);
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.q) params.set("q", filters.q);
  if (filters.bucket_name) params.set("bucket_name", filters.bucket_name);
  if (filters.bucket_region) params.set("bucket_region", filters.bucket_region);

  return fetchJson<AccessRulesPageResponse>(`/api/policies?${params.toString()}`);
}

async function getAccessRule(
  bucket: string,
  region: string,
  ruleId: string
): Promise<AccessRule> {
  const data = await fetchJson<{ rule: AccessRule }>(
    `/api/policies/${encodeURIComponent(ruleId)}?bucket=${encodeURIComponent(bucket)}&region=${encodeURIComponent(region)}`
  );
  return data.rule;
}

async function createAccessRule(
  payload: CreateAccessRulePayload
): Promise<AccessRule> {
  const data = await fetchJson<{ rule: AccessRule }>("/api/policies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.rule;
}

async function updateAccessRule(
  ruleId: string,
  payload: UpdateAccessRulePayload
): Promise<AccessRule> {
  const data = await fetchJson<{ rule: AccessRule }>(
    `/api/policies/${encodeURIComponent(ruleId)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
  return data.rule;
}

async function deleteAccessRule(
  ruleId: string,
  bucket: string,
  region: string
): Promise<void> {
  await fetchJson(
    `/api/policies/${encodeURIComponent(ruleId)}?bucket=${encodeURIComponent(bucket)}&region=${encodeURIComponent(region)}`,
    { method: "DELETE" }
  );
}

async function suspendAccessRule(
  ruleId: string,
  bucket: string,
  region: string,
  reason?: string
): Promise<AccessRule> {
  const data = await fetchJson<{ rule: AccessRule }>(
    `/api/policies/${encodeURIComponent(ruleId)}/suspend?bucket=${encodeURIComponent(bucket)}&region=${encodeURIComponent(region)}`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    }
  );
  return data.rule;
}

async function resumeAccessRule(
  ruleId: string,
  bucket: string,
  region: string
): Promise<AccessRule> {
  const data = await fetchJson<{ rule: AccessRule }>(
    `/api/policies/${encodeURIComponent(ruleId)}/resume?bucket=${encodeURIComponent(bucket)}&region=${encodeURIComponent(region)}`,
    { method: "POST" }
  );
  return data.rule;
}

async function getPermissionPresets(): Promise<PermissionPresetsResponse> {
  return fetchJson<PermissionPresetsResponse>("/api/policies/presets");
}

// ========== Query Hooks ==========

/**
 * Hook to fetch access rules for a bucket
 */
export function useAccessPolicies(bucket: string, region: string) {
  return useQuery({
    queryKey: accessPolicyKeys.list(bucket, region),
    queryFn: () => listAccessRules(bucket, region),
    enabled: Boolean(bucket && region),
    staleTime: 30_000,
  });
}

/**
 * Hook to fetch owner-wide access rules with cursor pagination
 */
export function useInfiniteAccessPolicies(filters: AccessListFilters) {
  return useInfiniteQuery({
    queryKey: accessPolicyKeys.ownerList(filters),
    queryFn: ({ pageParam }) =>
      listOwnerAccessRules({ ...filters, cursor: (pageParam as string | null) ?? null }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.has_more ? lastPage.next_cursor : null),
    staleTime: 30_000,
  });
}


export function usePaginatedAccessPolicies(filters: AccessListFilters & { page: number }) {
  const { page, ...rest } = filters;
  return useInfiniteQuery({
    queryKey: [...accessPolicyKeys.ownerList(rest), page],
    queryFn: ({ pageParam }) =>
      listOwnerAccessRules({ ...rest, cursor: (pageParam as string | null) ?? null }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.has_more ? lastPage.next_cursor : null),
    staleTime: 30_000,
  });
}

/**
 * Hook to fetch a single access rule
 */
export function useAccessPolicy(bucket: string, region: string, ruleId: string) {
  return useQuery({
    queryKey: accessPolicyKeys.details(bucket, region, ruleId),
    queryFn: () => getAccessRule(bucket, region, ruleId),
    enabled: Boolean(bucket && region && ruleId),
    staleTime: 30_000,
  });
}

/**
 * Hook to fetch permission presets
 */
export function usePermissionPresets() {
  return useQuery({
    queryKey: accessPolicyKeys.presets(),
    queryFn: getPermissionPresets,
    staleTime: 5 * 60 * 1000, 
  });
}

// ========== Mutation Hooks ==========

/**
 * Hook to create a new access rule
 */
export function useCreateAccessPolicy(): UseMutationResult<
  AccessRule,
  Error,
  CreateAccessRulePayload
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createAccessRule,
    onSuccess: (data, variables) => {
      toast.success("Access policy created successfully");
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.ownerLists(),
      });
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.list(
          variables.bucket_name,
          variables.bucket_region
        ),
      });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create access policy");
    },
  });
}

/**
 * Hook to update an access rule
 */
export function useUpdateAccessPolicy(): UseMutationResult<
  AccessRule,
  Error,
  { ruleId: string; payload: UpdateAccessRulePayload }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, payload }) => updateAccessRule(ruleId, payload),
    onSuccess: (_, variables) => {
      toast.success("Access policy updated successfully");
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.ownerLists(),
      });
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.list(
          variables.payload.bucket_name,
          variables.payload.bucket_region
        ),
      });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update access policy");
    },
  });
}

/**
 * Hook to delete an access rule
 */
export function useDeleteAccessPolicy(): UseMutationResult<
  void,
  Error,
  { ruleId: string; bucket: string; region: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, bucket, region }) =>
      deleteAccessRule(ruleId, bucket, region),
    onSuccess: (_, variables) => {
      toast.success("Access policy deleted successfully");
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.ownerLists(),
      });
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.list(variables.bucket, variables.region),
      });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete access policy");
    },
  });
}

/**
 * Hook to suspend an access rule
 */
export function useSuspendAccessPolicy(): UseMutationResult<
  AccessRule,
  Error,
  { ruleId: string; bucket: string; region: string; reason?: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, bucket, region, reason }) =>
      suspendAccessRule(ruleId, bucket, region, reason),
    onSuccess: (_, variables) => {
      toast.success("Access policy suspended");
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.ownerLists(),
      });
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.list(variables.bucket, variables.region),
      });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to suspend access policy");
    },
  });
}

/**
 * Hook to resume a suspended access rule
 */
export function useResumeAccessPolicy(): UseMutationResult<
  AccessRule,
  Error,
  { ruleId: string; bucket: string; region: string }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, bucket, region }) =>
      resumeAccessRule(ruleId, bucket, region),
    onSuccess: (_, variables) => {
      toast.success("Access policy resumed");
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.ownerLists(),
      });
      queryClient.invalidateQueries({
        queryKey: accessPolicyKeys.list(variables.bucket, variables.region),
      });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to resume access policy");
    },
  });
}
