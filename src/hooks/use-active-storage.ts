import { useQuery } from "@tanstack/react-query";

export function useActiveStorage() {
    return useQuery({
        queryKey: ["activeStorage"],
        queryFn: async () => {
            const response = await fetch("/api/internal/storage/active");
            if (!response.ok) throw new Error("Failed to fetch");
            const data = await response.json();
            return parseFloat(data.activeStorage);
        },
        staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    });
}
