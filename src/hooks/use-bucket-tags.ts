// hooks/use-bucket-tags.ts
"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface BucketTag {
    Key: string;
    Value: string;
}

interface FetchBucketTagsParams {
    userId: string;
    bucketName: string;
    region: string;
}

interface UpdateBucketTagsParams {
    userId: string;
    bucketName: string;
    region: string;
}

interface UpdateTagsPayload {
    tags: BucketTag[];
}

// GET hook - fetch existing tags
export function useFetchBucketTags({
    userId,
    bucketName,
    region,
}: FetchBucketTagsParams) {
    return useQuery<BucketTag[], Error>({
        queryKey: ["bucket-tags", userId, region, bucketName],
        queryFn: async (): Promise<BucketTag[]> => {
            const url = `/api/users/${encodeURIComponent(
                userId
            )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
                bucketName
            )}/tagging`;

            const response = await fetch(url, {
                method: "GET",
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(
                    `Failed to fetch tags: ${response.status} - ${errorData}`
                );
            }

            const data = (await response.json()) as { tags: BucketTag[] };
            return data.tags || [];
        },
        enabled: !!userId && !!bucketName && !!region,
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
}

// PUT hook - update tags
export function useUpdateBucketTags({
    userId,
    bucketName,
    region,
}: UpdateBucketTagsParams) {
    const queryClient = useQueryClient();

    return useMutation<void, Error, BucketTag[]>({
        mutationFn: async (tags: BucketTag[]): Promise<void> => {
            const url = `/api/users/${encodeURIComponent(
                userId
            )}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(
                bucketName
            )}/tagging`;

            const payload: UpdateTagsPayload = { tags };

            const response = await fetch(url, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const errorData = await response.text();
                throw new Error(
                    `Failed to update tags: ${response.status} - ${errorData}`
                );
            }
        },
        onSuccess: () => {
            toast.success("Tags updated successfully");
            queryClient.invalidateQueries({
                queryKey: ["bucket-tags", userId, region, bucketName],
            });
        },
        onError: (error: Error) => {
            toast.error(`Error updating tags: ${error.message}`);
        },
    });
}
