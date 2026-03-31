"use client";

import { Boxes, HardDrive, Database, Archive } from "lucide-react";;

// ============ TYPE DEFINITIONS ============

interface DashboardStatsProps {
    activeStorage: string;
    totalStorage: string;
    totalObjects: number;
    totalBuckets: number;
}

interface StatItem {
    title: string;
    value: string | number;
    capacity: string;
    color: string;
    icon: JSX.Element;
}

interface ColorConfig {
    bgGradient: string;
    iconBg: string;
    iconColor: string;
}

// ============ CONSTANTS ============

const COLOR_MAP: Record<string, ColorConfig> = {
    blue: {
        bgGradient: "from-slate-700 to-slate-800",
        iconBg: "bg-blue-100",
        iconColor: "text-blue-600",
    },
    green: {
        bgGradient: "from-slate-700 to-slate-800",
        iconBg: "bg-green-100",
        iconColor: "text-green-600",
    },
    purple: {
        bgGradient: "from-slate-700 to-slate-800",
        iconBg: "bg-purple-100",
        iconColor: "text-purple-600",
    },
    orange: {
        bgGradient: "from-slate-700 to-slate-800",
        iconBg: "bg-orange-100",
        iconColor: "text-orange-600",
    },
};

// ============ CLIENT COMPONENT ============

export default function DashboardStats({
    activeStorage,
    totalStorage,
    totalObjects,
    totalBuckets,
}: DashboardStatsProps) {

    const totalStorageValue = totalStorage === "0 TB" ? "infinity" : totalStorage;

    const today: string = new Date().toLocaleDateString("en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });

    const stats: StatItem[] = [
        {
            title: "Active Storage",
            value: activeStorage,
            capacity: "of total available",
            color: "blue",
            icon: <HardDrive />,
        },
        {
            title: "Total Storage",
            value: totalStorageValue,
            capacity: totalStorageValue === "infinity" ? "Unlimited Tier" : "Overall Capacity",
            color: "green",
            icon: <Database />,
        },
        {
            title: "Total Objects",
            value: totalObjects,
            capacity: "total files stored",
            color: "purple",
            icon: <Boxes />,
        },
        {
            title: "Bucket Quantity",
            value: totalBuckets.toString(),
            capacity: "active buckets",
            color: "orange",
            icon: <Archive />,
        },
    ];

    return (
        <>
            {stats.map(({ title, value, color, icon }, idx: number) => {
                const colors: ColorConfig = COLOR_MAP[color] || COLOR_MAP.blue;
                return (
                    <div
                        key={idx}
                        className="
                            flex flex-col justify-between
                            rounded-xl
                            bg-white
                            p-5
                            border
                            shadow-sm
                            overflow-hidden
                            min-h-[150px]
                            lg:col-span-2
                        "
                    >
                        <div className="flex items-center justify-between gap-3 flex-1">
                            <div className="space-y-1 pl-2 sm:pl-3 pt-1">
                                <p className="text-sm font-medium text-gray-500">
                                    {title}
                                </p>
                                <p className="text-3xl font-bold text-gray-900 leading-tight flex items-center gap-1">
                                    {value === "infinity" ? (
                                        `Unlimited`
                                    ) : (
                                        value
                                    )}
                                </p>
                                <p className="text-sm text-gray-500">
                                    As of {today}
                                </p>
                            </div>

                            <div
                                className={`
                                    flex h-14 w-14 items-center justify-center
                                    rounded-xl
                                    ${colors.iconBg}
                                    flex-shrink-0 mr-1
                                `}
                            >
                                <div className={colors.iconColor}>{icon}</div>
                            </div>
                        </div>
                    </div>
                );
            })}
        </>
    );
}