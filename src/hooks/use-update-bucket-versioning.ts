"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bucketKeys } from "@/hooks/use-buckets";



export type VersioningStatus = "Enabled" | "Suspended";

export interface UpdateVersioningPayload {
    status: VersioningStatus;
}

export interface UpdateVersioningResponse {
    status: VersioningStatus;
}

export function useUpdateBucketVersioning() {
    const queryClient = useQueryClient();

    return useMutation<
        UpdateVersioningResponse,
        Error,
        {
            userId: string;
            region: string;
            bucketName: string;
            status: VersioningStatus;
        }
    >({
        mutationFn: async ({ userId, region, bucketName, status }) => {
            const url = `/api/users/${encodeURIComponent(
                userId
            )}/regions/${encodeURIComponent(
                region
            )}/buckets/${encodeURIComponent(bucketName)}/versioning`;

            const response = await fetch(url, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status }),
            });

            const text = await response.text();

            if (!response.ok) {
                throw new Error(text || "Failed to update bucket versioning");
            }

            return JSON.parse(text) as UpdateVersioningResponse;
        },

        // 🔥 After success, refresh BOTH pages
        onSuccess: () => {
            // Refresh single bucket stats
            queryClient.invalidateQueries({ queryKey: ["bucket-stats"] });

            // Refresh ALL buckets list on home page
           queryClient.invalidateQueries({
                queryKey: bucketKeys.lists(), // "buckets", "list"
                exact: false
            });
        },
    });
}
