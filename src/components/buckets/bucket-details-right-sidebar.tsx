"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2 } from "lucide-react";
import { useBucketStats } from "@/hooks/use-bucket-stats";

// ============ TYPE DEFINITIONS ============

interface BucketDetailsRightSidebarProps {
    userId: string;
    bucketName: string;
    region: string;
    isDeletingBucket: boolean;
    openDeleteBucket: () => void;
}

// ============ COMPONENT ============

export default function BucketDetailsRightSidebar({
    userId,
    bucketName,
    region,
    isDeletingBucket,
    openDeleteBucket,
}: BucketDetailsRightSidebarProps) {

    const { stats, isLoading: statsLoading } = useBucketStats({
        userId,
        region,
        bucketName,
    });

    return (
        <div className='w-full lg:w-72 bg-white rounded-lg border border-gray-200 p-4 sm:p-6 h-fit lg:sticky lg:top-4 mb-6 sm:mb-10'>
            <h3 className='text-lg font-semibold text-gray-900 mb-6'>
                Bucket Details
            </h3>

            <div className='space-y-5'>
                {/* Bucket Name */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Bucket Name
                    </p>
                    <p
                        className='text-base text-gray-900 truncate'
                        title={bucketName}
                    >
                        {bucketName}
                    </p>
                </div>

                {/* Region */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Region
                    </p>
                    <p className='text-base text-gray-900'>
                        {region?.toUpperCase?.() || "N/A"}
                    </p>
                </div>

                {/* Storage Used */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Storage Used
                    </p>
                    {statsLoading ? (
                        <Skeleton className='h-6 w-20' />
                    ) : (
                        <p className='text-base text-gray-900'>
                            {stats?.["current-size"] ?? "N/A"}
                        </p>
                    )}
                </div>

                {/* Objects */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Objects
                    </p>
                    {statsLoading ? (
                        <Skeleton className='h-6 w-16' />
                    ) : (
                        <p className='text-base text-gray-900'>
                            {(stats?.["total-objects"] ?? 0).toLocaleString()}{" "}
                            objects
                        </p>
                    )}
                </div>

                {/* Created */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Created At
                    </p>
                    {statsLoading ? (
                        <Skeleton className='h-6 w-32' />
                    ) : (
                        <p className='text-base text-gray-900'>
                            {stats?.["created-on"]
                                ? new Date(
                                      stats["created-on"]
                                  ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                  })
                                : "N/A"}
                        </p>
                    )}
                </div>

                {/* Modified */}
                <div>
                    <p className='text-sm font-medium text-gray-600 mb-2'>
                        Modified At
                    </p>
                    {statsLoading ? (
                        <Skeleton className='h-6 w-32' />
                    ) : (
                        <p className='text-base text-gray-900'>
                            {stats?.["modified-on"]
                                ? new Date(
                                      stats["modified-on"]
                                  ).toLocaleDateString("en-IN", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                  })
                                : "N/A"}
                        </p>
                    )}
                </div>

                {/* Delete Button */}
                <div className='pt-5 border-t border-gray-200'>
                    <Button
                        variant='outline'
                        className='cursor-pointer w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:text-red-600 flex items-center gap-2 text-sm font-medium'
                        onClick={openDeleteBucket}
                        disabled={isDeletingBucket}
                        aria-label='Delete bucket'
                    >
                        <Trash2 className='h-4 w-4 flex-shrink-0 text-red-600' />
                        <span className='truncate'>Delete Bucket</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}
