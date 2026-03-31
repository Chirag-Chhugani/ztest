import axios from "axios";
import { triggerSessionExpired } from "./session-helpers";

export type ApiBucketStats = {
    size?: string;
    sizeBytes?: number;
    objectCount?: number;
    versioning?: string | boolean;
    tags?: Array<{ Key: string; Value: string }> | Record<string, string> | [];
    modifiedOn?: string;
    createdOn?: string;
};


export type ApiMediaBucket = {
    name: string;
    creationDate: string;
    stats?: ApiBucketStats;
};


export type ApiMediaBucketsResponse = {
    buckets: ApiMediaBucket[];
    count?: number;
    summary?: { total?: number; withStats?: number; withErrors?: number };
};


export type MediaBucket = {
    name: string;
    region: string;
    creationDate: string;
    stats?: {
        size?: string;
        sizeBytes?: number;
        objectCount?: number;
        versioning?: string | boolean;
        tags: Record<string, string>;
        modifiedOn?: string;
        createdOn?: string;
    };
};


function normalizeTags(
    tags: ApiBucketStats["tags"] | undefined
): Record<string, string> {
    if (!tags) return {};
    if (Array.isArray(tags)) {
        return Object.fromEntries(
            (tags as Array<{ Key: string; Value: string }>)
                .filter(t => t && typeof t.Key === "string")
                .map(t => [t.Key, t.Value])
        );
    }
    if (typeof tags === "object") return tags as Record<string, string>;
    return {};
}


/**
 * Fetch buckets for regions with embedded stats (media-only usage).
 * Backward compatible with legacy shape where buckets[].Name/CreationDate exist.
 * Token is fetched fresh from session to avoid stale token issues.
 */
export async function getMediaBuckets(
    userId: string,
    regions: string[]
): Promise<MediaBucket[]> {

    const results = await Promise.all(
        regions.map(async region => {
            const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets`;
            const res = await axios.get<ApiMediaBucketsResponse>(url, {
                validateStatus: () => true,
            });

            // ✅ Check for 401 and trigger session expired modal
            if (res.status === 401) {
                console.log('[getMediaBuckets] Got 401, triggering session expired');
                triggerSessionExpired('getMediaBuckets');
                // ✅ Throw error instead of returning empty array
                throw new Error('Session expired');
            }

            // Handle other errors
            if (res.status >= 400) {
                console.warn(`[getMediaBuckets] Error ${res.status} for region ${region}`);
                return [] as MediaBucket[];
            }

            const payload = res.data as ApiMediaBucketsResponse;
            const arr = Array.isArray(payload?.buckets)
                ? payload.buckets
                : Array.isArray(payload)
                  ? payload
                  : [];

            const mappedNew: MediaBucket[] = arr
                .filter(Boolean)
                .map(b => {
                    if (typeof b?.name === "string") {
                        const stats = b?.stats as ApiBucketStats | undefined;
                        return {
                            name: b.name,
                            region,
                            creationDate: b.creationDate ?? "",
                            stats: stats
                                ? {
                                      size: stats.size,
                                      sizeBytes:
                                          typeof stats.sizeBytes === "number"
                                              ? stats.sizeBytes
                                              : undefined,
                                      objectCount:
                                          typeof stats.objectCount === "number"
                                              ? stats.objectCount
                                              : undefined,
                                      versioning: stats.versioning,
                                      tags: normalizeTags(stats.tags),
                                      modifiedOn: stats.modifiedOn,
                                      createdOn: stats.createdOn,
                                  }
                                : undefined,
                        } as MediaBucket;
                    }
                    return null;
                })
                .filter(Boolean) as MediaBucket[];

            if (mappedNew.length) return mappedNew;

            const mappedLegacy: MediaBucket[] = arr
                .filter(b => b && typeof b?.Name === "string")
                .map(b => ({
                    name: b.Name as string,
                    region,
                    creationDate: b.CreationDate ?? "",
                }));
            return mappedLegacy;
        })
    );
    return results.flat();
}