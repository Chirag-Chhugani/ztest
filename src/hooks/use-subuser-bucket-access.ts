// hooks/use-subuser-bucket-access.ts
import { useQuery } from "@tanstack/react-query";
import {
  getSubuserBucketAccessRules,
  type SubuserBucketAccessResponse,
} from "@/lib/api";

export function useSubuserBucketAccess(
  bucketName: string,
  subuserId: string,
  region: string,
  enabled = true
) {
  return useQuery<SubuserBucketAccessResponse>({
    queryKey: [
      "bucket-access",
      "subuser",
      bucketName,
      subuserId,
      region,
    ],
    queryFn: () =>
      getSubuserBucketAccessRules(bucketName, subuserId, region),
    enabled:
      enabled &&
      !!bucketName &&
      !!subuserId &&
      !!region,
    staleTime: 30_000,
  });
}
