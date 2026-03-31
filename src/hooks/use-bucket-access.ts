// hooks/use-bucket-access.ts
import { useQuery } from "@tanstack/react-query";
import { getBucketAccessRules, type BucketAccessResponse } from "@/lib/api";

/**
 * Hook to fetch bucket access rules
 * Returns ALL rules for the bucket (across all subusers)
 * @param bucketName - The bucket name
 * @param region - The bucket region
 * @param enabled - Whether to enable the query
 */
export function useBucketAccess(
  bucketName: string,
  region: string,
  enabled = true
) {
  return useQuery<BucketAccessResponse>({
    queryKey: ["bucket-access", bucketName, region],
    queryFn: () => getBucketAccessRules(bucketName, region),
    enabled: enabled && !!bucketName && !!region,
    staleTime: 30000, // 30 seconds
  });
}