"use client";

import {
    createContext,
    useContext,
    ReactNode,
    useCallback,
    useEffect,
    useRef,
} from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import useSWR, { mutate as globalMutate } from "swr";
import { getUserAccessData, type UserAccessData } from "@/lib/api";
import type { Session } from "next-auth";

interface ExtendedSession extends Session {
    userId?: string;
    accessToken?: string;
}

// Context-layer type: status can be null (not yet loaded / mid-logout)
// UserAccessData itself stays unchanged — the API always returns "active" | "suspended"
// null only ever lives here in the context, never touches the API layer
interface UserAccessContextType extends Omit<UserAccessData, "status"> {
    status: "active" | "suspended" | null;
    loading: boolean;
    refetch: () => Promise<void>;
    invalidateCache: () => Promise<void>;
}

// null = unknown/loading — UI will show a skeleton badge instead of assuming "active"
const defaultState: UserAccessContextType = {
    status: null,
    trialActive: false,
    trialCreatedAt: null,
    allowedRegions: {},
    loading: true,
    refetch: async () => { },
    invalidateCache: async () => { },
};

const UserAccessContext = createContext<UserAccessContextType>(defaultState);

interface UserAccessProviderProps {
    children: ReactNode;
    regions: string[];
}

const LOGOUT_CHANNEL = "app-logout-sync";

// ✅ Fetcher always hits the network — no cache headers, no SWR dedup
const accessDataFetcher = async (key: string): Promise<UserAccessData> => {
    const [, userId, regionsStr] = key.split(":");
    const regions = JSON.parse(regionsStr);
    return await getUserAccessData(regions);
};

export function UserAccessProvider({
    children,
    regions,
}: UserAccessProviderProps) {
    const { data: session, status: authStatus } = useSession();
    const typedSession = session as ExtendedSession | null;
    const router = useRouter();

    const userId =
        typedSession?.userId ??
        typedSession?.user?.KC_id ??
        typedSession?.user?.id ??
        null;

    const swrKey =
        authStatus === "authenticated" && userId
            ? `user-access:${userId}:${JSON.stringify(regions)}`
            : null;

    const { data, error, isLoading, mutate } = useSWR<UserAccessData>(
        swrKey,
        accessDataFetcher,
        {
            // ─── NO CACHING ──────────────────────────────────────────────

            // ✅ 0ms dedup = every call triggers a real network request
            dedupingInterval: 0,

            // ✅ Never serve stale data from SWR's in-memory cache while
            // a fresh fetch is in-flight — show loading/null instead
            keepPreviousData: false,

            // ✅ Always refetch when the key is present, even if data exists
            revalidateIfStale: true,

            // ✅ Refetch whenever the user returns to the tab
            revalidateOnFocus: true,

            // ✅ Refetch when internet reconnects
            revalidateOnReconnect: true,

            // ✅ Refetch when component mounts (covers remount after navigation)
            revalidateOnMount: true,

            // ✅ No background polling — only event-driven fetches
            refreshInterval: 0,

            // ✅ No focus throttle — every tab focus triggers a real fetch
            focusThrottleInterval: 0,

            // ─── ERROR HANDLING ──────────────────────────────────────────
            errorRetryCount: 3,
            errorRetryInterval: 5000,
            shouldRetryOnError: true,

            onError: (err) => {
                console.error("Error fetching user access data:", err);
            },
        }
    );

    const loading =
        authStatus === "loading" ||
        (authStatus === "authenticated" && isLoading);

    const refetch = useCallback(async () => {
        if (swrKey) {
            // ✅ Force fresh fetch: clear cached value first, then revalidate
            await mutate(undefined, { revalidate: true });
        }
    }, [swrKey, mutate]);

    const invalidateCache = useCallback(async () => {
        if (swrKey) {
            // ✅ Notify server to bust its cache, then force fresh client fetch
            await fetch("/api/user-status", { method: "POST" }).catch(console.error);
            await mutate(undefined, { revalidate: true });
        }
    }, [swrKey, mutate]);

    const handleLocalLogout = useCallback(async () => {
        try {
            // ✅ Wipe SWR in-memory cache for this key entirely on logout
            // false = don't revalidate after clearing (we're logging out)
            await mutate(undefined, false);

            // ✅ Also clear from global SWR cache so no stale data
            // survives if a new session starts in the same browser tab
            if (swrKey) {
                await globalMutate(swrKey, undefined, false);
            }

            await signOut({ redirect: false });
            router.push("/signin");
        } catch (err) {
            console.error("Error during logout:", err);
            router.push("/signin");
        }
    }, [router, mutate, swrKey]);

    // Cross-tab logout synchronization
    useEffect(() => {
        if (typeof window === "undefined") return;

        let broadcastChannel: BroadcastChannel | null = null;

        if (typeof BroadcastChannel !== "undefined") {
            broadcastChannel = new BroadcastChannel(LOGOUT_CHANNEL);
            broadcastChannel.onmessage = (event) => {
                if (event.data === "logout") handleLocalLogout();
            };
        } else {
            const handleStorageChange = (e: StorageEvent) => {
                if (e.key === LOGOUT_CHANNEL && e.newValue === "logout") {
                    handleLocalLogout();
                    localStorage.removeItem(LOGOUT_CHANNEL);
                }
            };
            window.addEventListener("storage", handleStorageChange);
            return () => window.removeEventListener("storage", handleStorageChange);
        }

        return () => { broadcastChannel?.close(); };
    }, [handleLocalLogout]);

    useEffect(() => {
        const handleInvalidation = () => invalidateCache();
        window.addEventListener("invalidate-user-access", handleInvalidation);
        return () => window.removeEventListener("invalidate-user-access", handleInvalidation);
    }, [invalidateCache]);

    useEffect(() => {
        if (error) console.error("❌ User access data error:", error);
    }, [error]);

    return (
        <UserAccessContext.Provider
            value={{
                // When data is undefined (cache cleared mid-logout or not yet fetched),
                // status becomes null — UI shows skeleton instead of incorrectly flashing "active"
                status: data?.status ?? null,
                trialActive: data?.trialActive ?? false,
                trialCreatedAt: data?.trialCreatedAt ?? null,
                allowedRegions: data?.allowedRegions ?? {},
                loading,
                refetch,
                invalidateCache,
            }}
        >
            {children}
        </UserAccessContext.Provider>
    );
}

export const useUserAccess = () => useContext(UserAccessContext);

export const broadcastLogout = () => {
    if (typeof window === "undefined") return;

    if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(LOGOUT_CHANNEL);
        channel.postMessage("logout");
        channel.close();
    } else {
        localStorage.setItem(LOGOUT_CHANNEL, "logout");
        setTimeout(() => localStorage.removeItem(LOGOUT_CHANNEL), 100);
    }
};

export const invalidateUserAccessCache = () => {
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("invalidate-user-access"));
};