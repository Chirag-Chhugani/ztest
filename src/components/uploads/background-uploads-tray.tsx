"use client";

import {
    ChevronDown,
    ChevronUp,
    Pause,
    Play,
    X,
    WifiOff,
    AlertCircle,
} from "lucide-react";
import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useUploadManager } from "@/components/uploads/upload-manager";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface AffectedBucket {
    userId: string;
    region: string;
    bucketName: string;
}

export default function BackgroundUploadsTray(): JSX.Element | null {
    const queryClient = useQueryClient();
    const { uploads, pauseUpload, resumeUpload, cancelUpload, isOnline } =
        useUploadManager();

    const [isOpen, setIsOpen] = useState(true);
    const [isVisible, setIsVisible] = useState(true);

    const batchIdsRef = useRef<Set<string>>(new Set());
    const completionHandledRef = useRef(false);
    const invalidationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const individualInvalidationDebounceRef = useRef<NodeJS.Timeout | null>(
        null
    );
    
    // ✅ NEW: Track cancelled uploads for invalidation
    const cancelledUploadsRef = useRef<Map<string, AffectedBucket>>(new Map());
    const cancelInvalidationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const activeUploads = useMemo(
        () =>
            uploads.filter(
                u =>
                    u.status === "uploading" ||
                    u.status === "paused" ||
                    u.status === "error"
            ),
        [uploads]
    );

    const hasActiveUploads = useMemo(
        () => uploads.some(u => u.status === "uploading"),
        [uploads]
    );

    const allCompleted = useMemo(
        () =>
            uploads.length > 0 && uploads.every(u => u.status === "completed"),
        [uploads]
    );

    const hasErrors = useMemo(
        () => uploads.some(u => u.status === "error"),
        [uploads]
    );

    const overall = useMemo(() => {
        let totalBytes = 0;
        let uploadedBytes = 0;

        for (const u of activeUploads) {
            totalBytes += u.file.size;
            uploadedBytes += (u.file.size * u.progress) / 100;
        }

        const progress =
            totalBytes > 0 ? Math.round((uploadedBytes * 100) / totalBytes) : 0;

        return {
            totalBytes,
            uploadedBytes,
            progress,
        };
    }, [activeUploads]);

    useEffect(() => {
        if (uploads.length > 0) {
            uploads.forEach(u => {
                if (!batchIdsRef.current.has(u.id)) {
                    batchIdsRef.current.add(u.id);
                    if (batchIdsRef.current.size > 1) {
                        completionHandledRef.current = false;
                    }
                }
            });
        }

        if (uploads.length === 0 && batchIdsRef.current.size > 0) {
            batchIdsRef.current.clear();
            completionHandledRef.current = false;
        }
    }, [uploads]);

    // ✅ NEW: Track when uploads are cancelled
    useEffect(() => {
        const currentUploadIds = new Set(uploads.map(u => u.id));
        const previousUploadIds = batchIdsRef.current;

        // Find uploads that were removed (cancelled)
        previousUploadIds.forEach(id => {
            if (!currentUploadIds.has(id)) {
                // Find the upload data before it was removed
                const cancelledUpload = uploads.find(u => u.id === id);
                if (!cancelledUpload) {
                    // Upload was removed from the list, check if we have it in our tracking
                    // We need to track buckets affected by cancellations
                    return;
                }
            }
        });
    }, [uploads]);

    const getAffectedBuckets = useCallback((): AffectedBucket[] => {
        const bucketMap = new Map<string, AffectedBucket>();

        uploads.forEach(upload => {
            const key = `${upload.userId}-${upload.region}-${upload.bucketName}`;
            if (!bucketMap.has(key)) {
                bucketMap.set(key, {
                    userId: upload.userId,
                    region: upload.region,
                    bucketName: upload.bucketName,
                });
            }
        });

        return Array.from(bucketMap.values());
    }, [uploads]);

    // ✅ NEW: Get cancelled buckets that need invalidation
    const getCancelledBuckets = useCallback((): AffectedBucket[] => {
        return Array.from(cancelledUploadsRef.current.values());
    }, []);

    const invalidateQueries = useCallback(() => {
        if (invalidationTimeoutRef.current) {
            clearTimeout(invalidationTimeoutRef.current);
        }

        const affectedBuckets = getAffectedBuckets();

        affectedBuckets.forEach(({ userId, region, bucketName }) => {
            queryClient.invalidateQueries({
                queryKey: ["bucketObjectVersions", userId, region, bucketName],
                exact: false,
            });

            queryClient.invalidateQueries({
                queryKey: ["bucketObjects", userId, region, bucketName],
                exact: false,
            });

            queryClient.invalidateQueries({
                queryKey: ["bucket-stats", userId, region, bucketName],
            });
        });
    }, [queryClient, getAffectedBuckets]);

    // ✅ NEW: Invalidate queries for cancelled uploads
    const invalidateCancelledQueries = useCallback(() => {
        if (cancelInvalidationTimeoutRef.current) {
            clearTimeout(cancelInvalidationTimeoutRef.current);
        }

        const cancelledBuckets = getCancelledBuckets();

        if (cancelledBuckets.length === 0) return;

        cancelledBuckets.forEach(({ userId, region, bucketName }) => {
            queryClient.invalidateQueries({
                queryKey: ["bucketObjectVersions", userId, region, bucketName],
                exact: false,
            });

            queryClient.invalidateQueries({
                queryKey: ["bucketObjects", userId, region, bucketName],
                exact: false,
            });

            queryClient.invalidateQueries({
                queryKey: ["bucket-stats", userId, region, bucketName],
            });
        });

        // Clear the cancelled uploads map after invalidation
        cancelledUploadsRef.current.clear();
    }, [queryClient, getCancelledBuckets]);

    // ✅ NEW: Wrap cancelUpload to track cancellations
    const handleCancelUpload = useCallback((uploadId: string) => {
        // Find the upload before cancelling
        const upload = uploads.find(u => u.id === uploadId);
        
        if (upload) {
            // Track this bucket for invalidation
            const key = `${upload.userId}-${upload.region}-${upload.bucketName}`;
            cancelledUploadsRef.current.set(key, {
                userId: upload.userId,
                region: upload.region,
                bucketName: upload.bucketName,
            });

            // Debounce invalidation (in case user cancels multiple uploads)
            if (cancelInvalidationTimeoutRef.current) {
                clearTimeout(cancelInvalidationTimeoutRef.current);
            }

            cancelInvalidationTimeoutRef.current = setTimeout(() => {
                invalidateCancelledQueries();
            }, 500);
        }

        // Call the original cancel function
        cancelUpload(uploadId);
    }, [uploads, cancelUpload, invalidateCancelledQueries]);

    const handleUploadsComplete = useCallback(() => {
        if (completionHandledRef.current) return;
        completionHandledRef.current = true;

        const completedCount = batchIdsRef.current.size;

        invalidationTimeoutRef.current = setTimeout(() => {
            invalidateQueries();
        }, 400);

        toast.success(
            `${completedCount} file${completedCount === 1 ? "" : "s"} uploaded successfully`
        );
    }, [invalidateQueries]);

    useEffect(() => {
        if (allCompleted) {
            setIsVisible(false);
            const timer = setTimeout(() => {
                handleUploadsComplete();
            }, 400);

            return () => clearTimeout(timer);
        } else {
            setIsVisible(true);
        }
    }, [allCompleted, handleUploadsComplete]);

    useEffect(() => {
        const newlyCompleted = uploads.filter(
            u => u.status === "completed" && u.progress === 100
        );

        if (newlyCompleted.length > 0 && !allCompleted && uploads.length > 1) {
            if (individualInvalidationDebounceRef.current) {
                clearTimeout(individualInvalidationDebounceRef.current);
            }

            individualInvalidationDebounceRef.current = setTimeout(() => {
                invalidateQueries();
            }, 500);
        }

        return () => {
            if (individualInvalidationDebounceRef.current) {
                clearTimeout(individualInvalidationDebounceRef.current);
            }
        };
    }, [uploads, allCompleted, invalidateQueries]);

    // ✅ UPDATED: Cleanup timeouts on unmount
    useEffect(() => {
        return () => {
            if (invalidationTimeoutRef.current) {
                clearTimeout(invalidationTimeoutRef.current);
            }
            if (individualInvalidationDebounceRef.current) {
                clearTimeout(individualInvalidationDebounceRef.current);
            }
            if (cancelInvalidationTimeoutRef.current) {
                clearTimeout(cancelInvalidationTimeoutRef.current);
            }
        };
    }, []);

    if (uploads.length === 0 || !isVisible) return null;

    const renderStatusLabel = (status: string, progress: number): string => {
        if (status === "uploading") return `${progress}%`;
        if (status === "completed") return "Completed";
        if (status === "paused") return "Paused";
        if (status === "error") return "Failed";
        return "Pending";
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return "0 B";
        const k = 1024;
        const sizes = ["B", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
    };

    const handleClose = (): void => {
        if (!hasActiveUploads) {
            setIsVisible(false);
        }
    };

    return (
        <div
            className={`fixed bottom-4 right-24 z-40 max-w-sm w-full transition-all duration-300 ${
                isVisible
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-4 pointer-events-none"
            }`}
        >
            <div className='bg-white shadow-lg rounded-lg border border-gray-200'>
                {/* Header */}
                <div className='flex items-center justify-between px-3 py-2 border-b border-gray-200'>
                    <div className='flex items-center gap-2 flex-1'>
                        <div className='flex flex-col'>
                            <div className='text-xs font-semibold text-gray-900'>
                                Background Uploads
                            </div>
                            <div className='text-[11px] text-gray-600'>
                                {allCompleted ? (
                                    <span className='text-green-600 font-medium'>
                                        All {uploads.length} file
                                        {uploads.length === 1 ? "" : "s"}{" "}
                                        completed
                                    </span>
                                ) : (
                                    <>
                                        {activeUploads.length} file
                                        {activeUploads.length === 1
                                            ? ""
                                            : "s"}{" "}
                                        in progress
                                    </>
                                )}
                            </div>
                        </div>

                        {!isOnline && (
                            <div className='flex items-center gap-1 px-2 py-0.5 bg-red-50 rounded text-red-700'>
                                <WifiOff className='h-3 w-3' />
                                <span className='text-[10px] font-medium'>
                                    Offline
                                </span>
                            </div>
                        )}

                        {hasErrors && isOnline && (
                            <div className='flex items-center gap-1 px-2 py-0.5 bg-amber-50 rounded text-amber-700'>
                                <AlertCircle className='h-3 w-3' />
                                <span className='text-[10px] font-medium'>
                                    Action needed
                                </span>
                            </div>
                        )}
                    </div>

                    <div className='flex items-center gap-1'>
                        <button
                            type='button'
                            className='cursor-pointer p-1 rounded hover:bg-gray-100 transition-colors'
                            onClick={() => setIsOpen(prev => !prev)}
                            aria-label={
                                isOpen ? "Collapse uploads" : "Expand uploads"
                            }
                        >
                            {isOpen ? (
                                <ChevronDown className='h-4 w-4 text-gray-600' />
                            ) : (
                                <ChevronUp className='h-4 w-4 text-gray-600' />
                            )}
                        </button>

                        {!hasActiveUploads && (
                            <button
                                type='button'
                                className='cursor-pointer p-1 rounded hover:bg-gray-100 transition-colors'
                                onClick={handleClose}
                                aria-label='Close uploads tray'
                            >
                                <X className='h-4 w-4 text-gray-600' />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className='px-3 pt-2 pb-3'>
                    {!isOnline && (
                        <div className='mb-2 p-2 bg-red-50 border border-red-200 rounded-md'>
                            <div className='flex items-start gap-2'>
                                <WifiOff className='h-4 w-4 text-red-600 mt-0.5 shrink-0' />
                                <div>
                                    <p className='text-[11px] font-medium text-red-900'>
                                        No internet connection
                                    </p>
                                    <p className='text-[10px] text-red-700 mt-0.5'>
                                        Uploads are paused. They will resume
                                        when connection is restored.
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {!allCompleted && (
                        <div className='mb-2'>
                            <div className='flex justify-between items-center text-[11px] text-gray-600 mb-1'>
                                <span>Overall Progress</span>
                                <span className='font-medium'>
                                    {overall.progress}%
                                </span>
                            </div>
                            <div className='h-1.5 bg-gray-200 rounded-full overflow-hidden'>
                                <div
                                    className='h-full bg-indigo-500 transition-all duration-300'
                                    style={{ width: `${overall.progress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    {isOpen && (
                        <div className='space-y-2 max-h-80 overflow-y-auto custom-scrollbar'>
                            {uploads.map(u => (
                                <div
                                    key={u.id}
                                    className={`rounded-md px-2 py-1.5 ${
                                        u.status === "error"
                                            ? "bg-red-50 border border-red-200"
                                            : u.status === "completed"
                                              ? "bg-green-50 border border-green-200"
                                              : "bg-gray-50"
                                    }`}
                                >
                                    <div className='flex items-center justify-between gap-2'>
                                        <div className='flex-1 min-w-0'>
                                            <div className='text-[11px] font-medium text-gray-900 truncate'>
                                                {u.file.name}
                                            </div>
                                            <div className='flex items-center gap-2 text-[10px] text-gray-500 mt-0.5'>
                                                <span>
                                                    {renderStatusLabel(
                                                        u.status,
                                                        u.progress
                                                    )}
                                                </span>
                                                <span>•</span>
                                                <span>
                                                    {formatFileSize(
                                                        u.file.size
                                                    )}
                                                </span>
                                            </div>

                                            {u.status === "error" &&
                                                u.error && (
                                                    <div className='mt-1 text-[10px] text-red-700 flex items-start gap-1'>
                                                        <AlertCircle className='h-3 w-3 shrink-0 mt-0.5' />
                                                        <span className='line-clamp-2'>
                                                            {u.error}
                                                        </span>
                                                    </div>
                                                )}
                                        </div>

                                        {u.status !== "completed" && (
                                            <div className='flex items-center gap-1 shrink-0'>
                                                {u.status === "uploading" && (
                                                    <Button
                                                        type='button'
                                                        variant='ghost'
                                                        size='icon'
                                                        className='cursor-pointer h-6 w-6 p-0 hover:bg-white'
                                                        onClick={() =>
                                                            pauseUpload(u.id)
                                                        }
                                                        aria-label={`Pause upload for ${u.file.name}`}
                                                    >
                                                        <Pause className='h-3 w-3 text-gray-700' />
                                                    </Button>
                                                )}
                                                {(u.status === "paused" ||
                                                    u.status === "error") && (
                                                    <Button
                                                        type='button'
                                                        variant='ghost'
                                                        size='icon'
                                                        className='cursor-pointer h-6 w-6 p-0 hover:bg-white'
                                                        onClick={() =>
                                                            resumeUpload(u.id)
                                                        }
                                                        aria-label={`Resume upload for ${u.file.name}`}
                                                    >
                                                        <Play className='h-3 w-3 text-green-600' />
                                                    </Button>
                                                )}
                                                <Button
                                                    type='button'
                                                    variant='ghost'
                                                    size='icon'
                                                    className='cursor-pointer h-6 w-6 p-0 hover:bg-white'
                                                    onClick={() =>
                                                        handleCancelUpload(u.id)
                                                    }
                                                    aria-label={`Cancel upload for ${u.file.name}`}
                                                >
                                                    <X className='h-3 w-3 text-red-500' />
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    <div className='mt-1 h-1.5 bg-gray-200 rounded-full overflow-hidden'>
                                        <div
                                            className={`h-full transition-all duration-300 ${
                                                u.status === "completed"
                                                    ? "bg-green-500"
                                                    : u.status === "error"
                                                      ? "bg-red-500"
                                                      : u.status === "paused"
                                                        ? "bg-amber-500"
                                                        : "bg-indigo-500"
                                            }`}
                                            style={{ width: `${u.progress}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 3px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 3px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `}</style>
        </div>
    );
}