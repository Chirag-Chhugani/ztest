import { redirect } from "next/navigation";
import UsageChart from "@/components/dashboard/usage-chart";
import StorageUsage from "@/components/dashboard/storage-usage";
import DashboardStats from "@/components/dashboard/stats-card";
import { fetchDashboardData } from "@/lib/services/dashboard";
import { DemoVideoModal } from "@/components/dashboard/demo-video-modal";

export const dynamic = "force-dynamic";

// ======================================================
//               TYPES MATCH API RESPONSE
// ======================================================

export interface UserStats {
    "active-storage"?: string;
    "total-storage"?: string;
    "total-objects"?: number;
    "total-buckets"?: number;
}

export interface StorageUsage {
    "active-storage": number;
    "total-storage": number;
    "available-storage": number;
}

export interface RegionData {
    user_stats?: UserStats;
    storage_usage?: StorageUsage;
    error?: string | boolean;
    status?: number;
}

export interface UsagePoint {
    date: string;
    usage: number;
}

export interface UsageInsights {
    normalizedData: UsagePoint[];
}

export interface DashboardData {
    regions: Record<string, RegionData>;
    usage_insights?: UsageInsights;
}

// ======================================================
//               HELPER: PICK FIRST VALID REGION
// ======================================================

function getFirstValidRegion(regions: Record<string, RegionData>) {
    return Object.values(regions).find((r) => !r.error && r.user_stats) || null;
}

// ======================================================
//                 MAIN SERVER COMPONENT
// ======================================================

export default async function DashboardPage() {
    let dashboardData: DashboardData | null = null;

    try {
        dashboardData = await fetchDashboardData();
    } catch {
        redirect("/signin");
    }

    if (!dashboardData) {
        return (
            <div className="p-6">
                <p className="text-gray-500">Unable to load data. Please try again later.</p>
            </div>
        );
    }

    

    // -----------------------------------------------
    // DIRECT MAPPING (NO AGGREGATION)
    // -----------------------------------------------
    const region = getFirstValidRegion(dashboardData.regions);

    const activeStorage = region?.user_stats?.["active-storage"] ?? "0 B";
    const totalStorage = region?.user_stats?.["total-storage"] ?? "0 B";
    const totalObjects = region?.user_stats?.["total-objects"] ?? 0;
    const totalBuckets = region?.user_stats?.["total-buckets"] ?? 0;

    // Raw storage bytes (for gauge)
    const activeStorageBytes = region?.storage_usage?.["active-storage"] ?? 0;
    const totalStorageBytes = region?.storage_usage?.["total-storage"] ?? 0;

    const availableStorageBytes =
        region?.storage_usage?.["available-storage"] ??
        Math.max(0, totalStorageBytes - activeStorageBytes);


    // ======================================================
    //                      RENDER
    // ======================================================

    return (
        <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-4 pb-10 gap-y-5">

                {/* DIRECT MAPPED USER STATS - Keep original layout */}
                <DashboardStats
                    activeStorage={activeStorage}
                    totalStorage={totalStorage}
                    totalObjects={totalObjects}
                    totalBuckets={totalBuckets}
                />

                {/* Usage Chart - Full width on mobile, 5/8 on desktop */}
                <div className="col-span-1 sm:col-span-2 lg:col-span-5">
                    <UsageChart
                        normalizedData={dashboardData.usage_insights?.normalizedData}
                    />
                </div>

                {/* Storage Gauge - Full width on mobile, 3/8 on desktop */}
                <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                    <StorageUsage
                        activeStorageBytes={activeStorageBytes}
                        totalStorageBytes={totalStorageBytes}
                        availableStorageBytes={availableStorageBytes}
                    />
                </div>
            </div>

            <DemoVideoModal/>

        </>
    );
}