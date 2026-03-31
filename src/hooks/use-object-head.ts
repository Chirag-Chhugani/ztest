import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import axios from "axios";
import { buildHeadUrl } from "@/components/media/url-utils";

export type ObjectHead = {
  contentType?: string;
  size?: number;
  lastModified?: string;
  eTag?: string;
  metadata?: Record<string, string>;
};

export function useObjectHead(
    userId: string,
    region: string,
    bucket: string,
    key: string,
    options?: Omit<UseQueryOptions<ObjectHead, Error>, "queryKey" | "queryFn">
) {
    return useQuery<ObjectHead, Error>({
        queryKey: ["objectHead", userId, region, bucket, key],
        queryFn: async () => {
            const url = buildHeadUrl(userId, region, bucket, key);
      const res = await axios.get(url, {
        validateStatus: () => true,
      });
      if (res.status >= 400) {
        throw new Error(res.data?.message || res.statusText || "HEAD failed");
      }
      // Expect JSON from proxy
      const d = res.data || {};
      return {
        contentType: d.contentType || d.ContentType,
        size: typeof d.size === "number" ? d.size : (typeof d.ContentLength === "number" ? d.ContentLength : undefined),
        lastModified: d.lastModified || d.LastModified,
        eTag: d.eTag || d.ETag,
        metadata: d.metadata || d.Metadata || {},
      } as ObjectHead;
    },
    enabled: Boolean(userId && region && bucket && key),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    ...options,
  });
}
