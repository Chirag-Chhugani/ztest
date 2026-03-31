"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import React from "react";
import { useUserAccess } from "@/hooks/use-account-status";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface StorageUsageProps {
    activeStorageBytes: number;
    totalStorageBytes: number;
    availableStorageBytes: number;
}

type StorageUnit = "B" | "KB" | "MB" | "GB" | "TB";

interface FormattedStorage {
    value: number;
    unit: StorageUnit;
}

export default function StorageUsage({
    activeStorageBytes,
    totalStorageBytes,
    availableStorageBytes,
}: StorageUsageProps) {
    const { trialActive, loading } = useUserAccess();
    const router = useRouter();

    // ===================================================
    // BULLET-PROOF STORAGE FORMATTERS (1024 ONLY)
    // ===================================================

    const formatBytesRaw = (bytes: number): FormattedStorage => {
        if (!Number.isFinite(bytes) || bytes <= 0) {
            return { value: 0, unit: "B" };
        }

        const units: StorageUnit[] = ["B", "KB", "MB", "GB", "TB"];
        const index = Math.min(
            Math.floor(Math.log(bytes) / Math.log(1024)),
            units.length - 1
        );

        return {
            value: bytes / Math.pow(1024, index), 
            unit: units[index],
        };
    };

    const formatBytesForUI = (
        bytes: number,
        decimals = 2
    ): { value: string; unit: StorageUnit } => {
        const { value, unit } = formatBytesRaw(bytes);

        // ===== UX POLISH: unit promotion window (1000 → 1023.99) =====

        // MB → GB
        if (unit === "MB" && value >= 1000) {
            const gbValue = bytes / Math.pow(1024, 3);
            return {
                value: gbValue.toFixed(decimals),
                unit: "GB",
            };
        }

        // GB → TB
        if (unit === "GB" && value >= 1000) {
            const tbValue = bytes / Math.pow(1024, 4);

            // Prevent 0.999 → 1.00 TB illusion
            const safeValue = tbValue >= 0.995 ? tbValue - 0.01 : tbValue;

            return {
                value: safeValue.toFixed(decimals),
                unit: "TB",
            };
        }

        // TB safety (edge case)
        if (unit === "TB" && value >= 0.995) {
            return {
                value: (value - 0.01).toFixed(decimals),
                unit,
            };
        }

        return {
            value: value.toFixed(decimals),
            unit,
        };
    };

    const formatTotalCapacity = (
        bytes: number
    ): { value: string; unit: "TB" } => {
        if (!Number.isFinite(bytes) || bytes <= 0) {
            return { value: "0", unit: "TB" };
        }

        const TB_BYTES = Math.pow(1024, 4);
        const rawTB = bytes / TB_BYTES;

        const isWholeTB = Math.abs(rawTB - Math.round(rawTB)) < 1e-9;

        return {
            value: isWholeTB ? rawTB.toString() : rawTB.toFixed(1),
            unit: "TB",
        };
    };

    // ===================================================
    // Derived Storage Values
    // ===================================================

    const usedBytes = Math.max(0, activeStorageBytes);
    const totalBytes = Math.max(0, totalStorageBytes);
    const availableBytes = Math.max(0, availableStorageBytes);

    // ===================================================
    // Percentage Logic
    // ===================================================

    const safePct =
        totalBytes > 0
            ? Math.min(Math.max((usedBytes / totalBytes) * 100, 0), 100)
            : 0;

    const displayPct = safePct.toFixed(2);

    // ===================================================
    // SVG Gauge Math
    // ===================================================

    const SIZE = 320;
    const STROKE = 42;
    const radius = (SIZE - STROKE) / 2;
    const arcLength = Math.PI * radius;
    const dashOffset = arcLength - (safePct / 100) * arcLength;

    // ===================================================
    // Loading State
    // ===================================================

    if (loading) {
        return (
            <Card className='w-full h-auto min-h-[400px] md:h-[520px] flex flex-col'>
                <CardHeader className='pb-4 px-4 md:px-6 flex justify-center'>
                    <div className='h-6 md:h-7 w-40 md:w-48 bg-gray-200 rounded animate-pulse'></div>
                </CardHeader>
                <CardContent className='flex flex-col items-center flex-1 px-4 md:px-6'>
                    <div className='w-full max-w-[320px] h-[160px] bg-gray-200 rounded-t-full animate-pulse'></div>
                    <div className='w-full divide-y divide-slate-200 mt-8 md:mt-14'>
                        {[1, 2, 3].map(i => (
                            <div
                                key={i}
                                className='flex justify-between items-center h-[50px] md:h-[60px]'
                            >
                                <div className='h-4 w-24 md:w-32 bg-gray-200 rounded animate-pulse'></div>
                                <div className='h-4 w-16 md:w-20 bg-gray-200 rounded animate-pulse'></div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        );
    }

    // ===================================================
    // Trial Mode UI
    // ===================================================
    if (trialActive) {
        return (
            <Card className='w-full h-auto min-h-[400px] md:h-[520px] flex flex-col p-0 overflow-hidden bg-white relative'>
                <Image
                    src='/trial3.png'
                    alt='Trial Mode'
                    fill
                    className='object-cover'
                    priority
                />

                <div className='absolute inset-0 flex flex-col items-start justify-center p-4 sm:p-6 lg:pl-12'>
                    <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-2 sm:mb-3'>
                        Free Trial Active!
                    </h1>

                    <h2 className='text-sm sm:text-base lg:text-lg text-white/90 mb-4 sm:mb-6 max-w-[220px] sm:max-w-[250px]'>
                        You have unlimited storage. Upgrade before trial ends to
                        keep your data.
                    </h2>

                    <button
                        onClick={() => router.push("/billing")}
                        className='cursor-pointer bg-white text-blue-600 font-semibold text-sm sm:text-base px-4 sm:px-6 py-2 sm:py-2.5 rounded-lg hover:bg-blue-50 transition-colors'
                    >
                        View Plans & Upgrade
                    </button>
                </div>
            </Card>
        );
    }

    // ===================================================
    // Formatted Values (SAFE)
    // ===================================================

    const usedFormatted = formatBytesForUI(usedBytes);
    const availableFormatted = formatBytesForUI(availableBytes);
    const totalFormatted = formatTotalCapacity(totalBytes);

    // ===================================================
    // MAIN RENDER
    // ===================================================

    return (
        <Card className='w-full h-auto min-h-[400px] md:h-[520px] flex flex-col'>
            <CardHeader className='pb-3 md:pb-4 px-4 md:px-6 flex justify-center'>
                <CardTitle className='font-semibold text-xl sm:text-2xl md:text-[28px] text-[#20232C]'>
                    Storage Capacity
                </CardTitle>
            </CardHeader>

            <CardContent className='flex flex-col items-center flex-1 px-4 md:px-6'>
                <div className='relative w-full flex items-center justify-center'>
                    <svg
                        width='100%'
                        height='auto'
                        viewBox={`0 0 ${SIZE} ${SIZE / 2}`}
                        className='max-w-[320px] sm:max-w-[360px] md:max-w-[380px]'
                        preserveAspectRatio='xMidYMid meet'
                    >
                        <defs>
                            <linearGradient
                                id='track'
                                x1='0%'
                                y1='0%'
                                x2='100%'
                                y2='0%'
                            >
                                <stop offset='0%' stopColor='#E6E8EF' />
                                <stop offset='100%' stopColor='#D5D7DF' />
                            </linearGradient>

                            <linearGradient
                                id='bar'
                                x1='0%'
                                y1='0%'
                                x2='100%'
                                y2='0%'
                            >
                                <stop offset='0%' stopColor='#5A67F2' />
                                <stop offset='50%' stopColor='#7A5AF8' />
                                <stop offset='100%' stopColor='#A855F7' />
                            </linearGradient>

                            <filter id='softShadow'>
                                <feDropShadow
                                    dx='0'
                                    dy='2'
                                    stdDeviation='4'
                                    floodOpacity='0.2'
                                />
                            </filter>
                        </defs>

                        {/* Track */}
                        <path
                            d={`M ${STROKE / 2},${SIZE / 2}
                  A ${radius},${radius} 0 0 1 ${SIZE - STROKE / 2},${SIZE / 2}`}
                            stroke='url(#track)'
                            strokeWidth={STROKE}
                            fill='none'
                        />

                        {/* Active Bar */}
                        <motion.path
                            d={`M ${STROKE / 2},${SIZE / 2}
                            A ${radius},${radius} 0 0 1 ${SIZE - STROKE / 2},${SIZE / 2}`}
                            stroke='url(#bar)'
                            strokeWidth={STROKE}
                            fill='none'
                            strokeDasharray={arcLength}
                            strokeDashoffset={dashOffset}
                            initial={{ strokeDashoffset: arcLength }}
                            animate={{ strokeDashoffset: dashOffset }}
                            transition={{ duration: 1.2, ease: "easeOut" }}
                            filter='url(#softShadow)'
                        />

                        {/* Percentage */}
                        <text
                            x='50%'
                            y='75%'
                            textAnchor='middle'
                            fill='#5A4AE3'
                            fontSize='34'
                            fontWeight='700'
                        >
                            {displayPct}%
                        </text>

                        <text
                            x='50%'
                            y='92%'
                            textAnchor='middle'
                            fill='#8A8FA5'
                            fontSize='17'
                        >
                            Used
                        </text>
                    </svg>
                </div>

                {/* Summary */}
                <div className='w-full divide-y divide-slate-200 mt-8 sm:mt-10 md:mt-14'>
                    {[
                        {
                            label: "Used Storage",
                            value: `${usedFormatted.value} ${usedFormatted.unit}`,
                        },
                        {
                            label: "Available Storage",
                            value: `${availableFormatted.value} ${availableFormatted.unit}`,
                            color: "text-blue-600",
                        },
                        {
                            label: "Total Capacity",
                            value: `${totalFormatted.value} ${totalFormatted.unit}`,
                        },
                    ].map((row, i) => (
                        <div
                            key={i}
                            className='flex justify-between items-center h-[50px] sm:h-[55px] md:h-[60px]'
                        >
                            <span className='text-sm sm:text-[15px] md:text-[16px] text-[#7A8093]'>
                                {row.label}
                            </span>
                            <span
                                className={`font-semibold text-sm sm:text-[15px] md:text-base ${row.color || "text-slate-900"}`}
                            >
                                {row.value}
                            </span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}