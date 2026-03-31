"use client";
import {
    useQuery,
    useMutation,
    useQueryClient,
    type UseQueryOptions,
} from "@tanstack/react-query";
import { toast } from "sonner";
import {
    getBuckets,
    deleteBucket,
    createBucket,
    getObjectVersions,
    getObjects,
    type Bucket,
    type CreateBucketInput,
    ApiError,
    AccountSuspendedError,
} from "@/lib/api";
import type { MediaBucket } from "@/lib/media-api";
import { mediaBucketKeys } from "@/hooks/use-media-buckets";

// ======================================
// QUERY KEYS FACTORIES
// ======================================
export const bucketKeys = {
    all: ["buckets"] as const,
    lists: () => [...bucketKeys.all, "list"] as const,
    list: (userId: string, regions: string[]) => {
        const normalized = [...regions].sort().join(",");
        return [...bucketKeys.lists(), userId, normalized] as const;
    },
    objects: (userId: string, region: string, bucketName: string) =>
        ["bucketObjects", userId, region, bucketName] as const,
    objectsWithPrefix: (
        userId: string,
        region: string,
        bucketName: string,
        prefix: string,
        maxKeys: number,
        continuationToken: string
    ) => [
        ...bucketKeys.objects(userId, region, bucketName),
        prefix,
        maxKeys,
        continuationToken,
    ] as const,
    versions: (userId: string, region: string, bucketName: string, prefix: string) =>
        ["bucketObjectVersions", userId, region, bucketName, prefix] as const,
};

// ======================================
// useBuckets
// ======================================

export function useBuckets(userId: string, regions: string[]) {
    const query = useQuery<Bucket[], Error>({
        queryKey: bucketKeys.list(userId, regions),
        queryFn: async () => {
            const data = await getBuckets(userId, regions);
            return data;
        },
        enabled: Boolean(userId && regions.length > 0),

        staleTime: 60000,
        gcTime: 300000,

        refetchOnMount: true,
        refetchOnWindowFocus: false,
        refetchOnReconnect: true,
        refetchInterval: false,
        refetchIntervalInBackground: false,

        retry: (failureCount, error) => {
            // ✅ Never retry a 403 — account is suspended, retrying won't help
            if (error instanceof AccountSuspendedError) return false;
            return failureCount < 1;
        },
        retryDelay: 1000,
        retryOnMount: false,

        placeholderData: (previousData) => previousData,
    });

    // ✅ isSuspended is derived purely from the real backend 403 response.
    // This cannot be spoofed — a 403 means no bucket data comes back ever,
    // so faking "active" on the client still results in an empty bucket list.
    const isSuspended = query.error instanceof AccountSuspendedError;

    return {
        ...query,
        isSuspended,
    };
}


// ======================================
// useDeleteBucket
// ======================================
type DeleteMutationContext = {
    previous: Bucket[] | undefined;
};

export function useDeleteBucket(userId: string, regions: string[]) {
    const queryClient = useQueryClient();

    return useMutation<
        void,
        Error | ApiError,
        { region: string; name: string; force?: boolean },
        DeleteMutationContext
    >({
        mutationFn: async ({ region, name, force = false }) =>
            deleteBucket(userId, region, name, force),

        onMutate: async ({ region, name }) => {
            await queryClient.cancelQueries({
                queryKey: bucketKeys.list(userId, regions),
            });

            const previous = queryClient.getQueryData<Bucket[]>(
                bucketKeys.list(userId, regions)
            );

            // Optimistically remove bucket from cache
            queryClient.setQueryData<Bucket[]>(
                bucketKeys.list(userId, regions),
                old =>
                    old?.filter(
                        b => !(b.name === name && b.region === region)
                    ) ?? []
            );

            // Also remove from media buckets if exists
            queryClient.setQueryData<MediaBucket[]>(
                mediaBucketKeys.list(userId, [region]),
                old =>
                    old?.filter(
                        b => !(b.name === name && b.region === region)
                    ) ?? []
            );

            return { previous };
        },

        onError: (_err, variables, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    bucketKeys.list(userId, regions),
                    context.previous
                );

                queryClient.setQueryData<MediaBucket[]>(
                    mediaBucketKeys.list(userId, [variables.region]),
                    () => context.previous as unknown as MediaBucket[] | undefined
                );
            }
        },

        onSuccess: (_data, variables) => {
            queryClient.setQueryData<Bucket[]>(
                bucketKeys.list(userId, regions),
                old =>
                    old?.filter(
                        bucket =>
                            !(
                                bucket.name === variables.name &&
                                bucket.region === variables.region
                            )
                    ) ?? []
            );
        },

        onSettled: () => {
            queryClient.invalidateQueries({
                queryKey: bucketKeys.list(userId, regions),
                exact: false,
                refetchType: "inactive",
            });
        },
    });
}

// ======================================
// useCreateBucket
// ======================================
type CreateMutationContext = {
    previous: Bucket[] | undefined;
};

export function useCreateBucket(userId: string, regions: string[]) {
    const queryClient = useQueryClient();

    return useMutation<
        { ok: boolean; bucket?: Bucket },
        Error,
        { region: string; payload: CreateBucketInput },
        CreateMutationContext
    >({
        mutationFn: async ({ region, payload }) =>
            createBucket(userId, region, payload),

        onMutate: async ({ region, payload }) => {
            await queryClient.cancelQueries({
                queryKey: bucketKeys.list(userId, regions),
            });

            const previous = queryClient.getQueryData<Bucket[]>(
                bucketKeys.list(userId, regions)
            );

            const optimistic: Bucket = {
                name: payload.name,
                region,
                publicAccess: "Default",
                creationDate: new Date().toISOString(),
                stats: {
                    objectCount: 0,
                    size: "0 B",
                    versioning: payload.versioning ? "Enabled" : "Disabled",
                },
            };

            queryClient.setQueryData<Bucket[]>(
                bucketKeys.list(userId, regions),
                old => [optimistic, ...(old ?? [])]
            );

            return { previous };
        },

        onError: (err, _variables, context) => {
            if (context?.previous) {
                queryClient.setQueryData(
                    bucketKeys.list(userId, regions),
                    context.previous
                );
            }
            toast.error(err.message);
        },

        onSuccess: (_data, { region, payload }) => {
            toast.success(`Bucket "${payload.name}" created.`);

            queryClient.setQueryData<Bucket[]>(
                bucketKeys.list(userId, regions),
                old => {
                    const filtered = (old ?? []).filter(
                        b => b.name !== payload.name
                    );
                    return [
                        ...filtered,
                        {
                            name: payload.name,
                            region,
                            publicAccess: "Default",
                            creationDate: new Date().toISOString(),
                            stats: {
                                objectCount: 0,
                                size: "0 B",
                                versioning: payload.versioning
                                    ? "Enabled"
                                    : "Disabled",
                            },
                        },
                    ];
                }
            );

            queryClient.setQueryData<MediaBucket[]>(
                mediaBucketKeys.list(userId, [region]),
                old => {
                    const filtered = (old ?? []).filter(
                        b => b.name !== payload.name
                    );
                    return [
                        ...filtered,
                        {
                            name: payload.name,
                            region,
                            creationDate: new Date().toISOString(),
                            stats: {
                                objectCount: 0,
                                size: "0 B",
                                versioning: payload.versioning
                                    ? "Enabled"
                                    : "Disabled",
                                tags: {},
                            },
                        },
                    ];
                }
            );
        },

        onSettled: () => {
            queryClient.invalidateQueries({
                queryKey: bucketKeys.list(userId, regions),
                exact: false,
                refetchType: "inactive",
            });
        },
    });
}

// ======================================
// BUCKET OBJECT TYPES
// ======================================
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

// ======================================
// useBucketObjects
// ======================================
export function useBucketObjects(
    userId: string,
    region: string,
    bucketName: string,
    prefix?: string,
    page?: { maxKeys?: number; continuationToken?: string },
    options?: Omit<
        UseQueryOptions<BucketObjectsResponse, Error>,
        "queryKey" | "queryFn"
    >
) {
    const safePrefix = prefix || "";
    const maxKeys = page?.maxKeys ?? 1000;
    const continuationToken = page?.continuationToken ?? "";

    const queryKey = bucketKeys.objectsWithPrefix(
        userId,
        region,
        bucketName,
        safePrefix,
        maxKeys,
        continuationToken
    );

    return useQuery<BucketObjectsResponse, Error>({
        queryKey,
        queryFn: async () => {
            return getObjects(
                userId,
                region,
                bucketName,
                safePrefix,
                maxKeys,
                continuationToken
            );
        },
        enabled: Boolean(userId && region && bucketName),
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        ...options,
    });
}

// ======================================
// useBucketObjectVersions
// ======================================
export function useBucketObjectVersions(
    userId: string,
    region: string,
    bucketName: string,
    prefix: string = ""
) {
    const queryKey = bucketKeys.versions(userId, region, bucketName, prefix);

    return useQuery({
        queryKey,
        queryFn: async () =>
            getObjectVersions(userId, region, bucketName, prefix),
        enabled: Boolean(userId && region && bucketName),
        staleTime: 30_000,
    });
}

