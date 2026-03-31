// types/bucket-stats.ts

export interface BucketStatsResponse {
    bucketname: string;
    "current-size": string; // e.g., "1.2 GB"
    "total-objects": number;
    versioning: boolean;
    tags: Record<string, string>;
    "modified-on": string; // ISO date
    "created-on": string; // ISO date
}
