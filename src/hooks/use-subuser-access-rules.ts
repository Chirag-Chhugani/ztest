import { useQuery } from "@tanstack/react-query";
import { getSubuserAccessRules, type SubuserAccessResponse } from "@/lib/api";

export function useSubuserAccessRules(subuserKCId: string | undefined) {
    return useQuery<SubuserAccessResponse>({
        queryKey: ["subuser-access-rules", subuserKCId],
        queryFn: () => getSubuserAccessRules(subuserKCId!),
        enabled: Boolean(subuserKCId),
        staleTime: 0, // Always consider data stale
        gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    });
}