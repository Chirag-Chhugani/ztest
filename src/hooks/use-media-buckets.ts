import { useQuery } from "@tanstack/react-query";
import { getMediaBuckets, type MediaBucket } from "@/lib/media-api";


export const mediaBucketKeys = {
    all: ["mediaBuckets"] as const,
    list: (userId: string, regions: string[]) =>
        [
            ...mediaBucketKeys.all,
            userId,
            [...regions].sort().join(","),
        ] as const,
};

type UseMediaBucketsOptions = {
    enabled?: boolean;
};

export function useMediaBuckets(
    userId: string,
    regions: string[],
    options?: UseMediaBucketsOptions
) {
    const baseEnabled = Boolean(userId && regions.length > 0);
    const enabled =
        options?.enabled !== undefined
            ? options.enabled && baseEnabled
            : baseEnabled;

    return useQuery<MediaBucket[], Error>({
        queryKey: mediaBucketKeys.list(userId, regions),
        queryFn: () => getMediaBuckets(userId, regions),
        enabled,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });
}
