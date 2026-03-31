// hooks/use-bucket-stats.ts
"use client";

import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { withAuth } from "@/lib/auth/headers";
import type { Bucket } from "@/lib/api";

// ======================================
// TYPES
// ======================================
export type BucketVersioningState = "Enabled" | "Suspended";

export interface BucketStatsResponse {
    bucketname: string;
    "current-size": string;
    "total-objects": number;
    versioning: BucketVersioningState;
    tags: Record<string, string>;
    "modified-on": string;
    "created-on": string;
}

interface UseBucketStatsParams {
    userId: string;
    region: string;
    bucketName: string;
}

interface UseBucketStatsReturn {
    stats: BucketStatsResponse | null;
    isLoading: boolean;
    error: Error | null;
    refetch: () => Promise<void>;
}

// ======================================
// HOOK
// ======================================
export function useBucketStats({
    userId,
    region,
    bucketName,
}: UseBucketStatsParams): UseBucketStatsReturn {
    const queryClient = useQueryClient();

    const { data, isLoading, error, refetch } =
        useQuery<BucketStatsResponse>({
            queryKey: ["bucket-stats", userId, region, bucketName],

            queryFn: async () => {
                const url = `/api/users/${encodeURIComponent(
                    userId
                )}/regions/${encodeURIComponent(
                    region
                )}/buckets/${encodeURIComponent(bucketName)}/stats`;

                const response = await fetch(
                    url,
                    withAuth({ cache: "no-store" })
                );

                if (!response.ok) {
                    const text = await response.text();
                    throw new Error(
                        `Failed to fetch bucket stats: ${response.status} ${text}`
                    );
                }

                return (await response.json()) as BucketStatsResponse;
            },

            enabled: !!userId && !!region && !!bucketName,
            staleTime: 30000,
            refetchOnWindowFocus: true,
            retry: 2,
        });

    // ======================================
    // ✅ SYNC STATS → BUCKET LIST (V5 WAY)
    // ======================================
    useEffect(() => {
        if (!data) return;

        queryClient.setQueriesData<Bucket[]>(
            {
                queryKey: ["buckets"],
                exact: false,
            },
            old => {
                if (!old) return old;

                return old.map(bucket =>
                    bucket.name === bucketName &&
                    bucket.region === region
                        ? {
                              ...bucket,
                              stats: {
                                  ...bucket.stats,
                                  objectCount: data["total-objects"],
                                  size: data["current-size"],
                                  versioning: data.versioning,
                              },
                          }
                        : bucket
                );
            }
        );
    }, [data, bucketName, region, queryClient]);

    return {
        stats: data ?? null,
        isLoading,
        error: error as Error | null,
        refetch: async () => {
            await refetch();
        },
    };
}
