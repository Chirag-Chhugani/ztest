// hooks/useSubusers.ts
"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSubusers, type RawSubuserResponse, type SubuserStatus } from "@/lib/api";

interface UseSubusersOptions {
  userId: string;
  status?: SubuserStatus;
  enabled?: boolean;
  initialData?: {
    count: number;
    subusers: RawSubuserResponse[];
  };
}

export function useSubusers({ userId, status, enabled = true, initialData }: UseSubusersOptions) {
  return useQuery({
    queryKey: ["subusers", userId, status],
    queryFn: () => getSubusers(userId, status),
    initialData,
    enabled: Boolean(userId) && enabled,
    staleTime: 10000, 
    refetchOnWindowFocus: true,
  });
}

export function useInvalidateSubusers() {
  const queryClient = useQueryClient();
  
  return (userId: string) => {
    queryClient.invalidateQueries({ queryKey: ["subusers", userId] });
  };
}
