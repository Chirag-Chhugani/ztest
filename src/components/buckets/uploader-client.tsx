"use client";

import {
    Pause,
    Play,
    Trash2,
    X,
    AlertCircle,
    RefreshCw,
    Upload,
    WifiOff,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    type ManagedUpload,
    useUploadManager,
} from "@/components/uploads/upload-manager";

type Props = {
    userId: string;
    region: string;
    bucketName: string;
    prefix?: string;
    onComplete?: (count: number) => void;
    onClose?: () => void;
};

const MIN_FILE_SIZE = 1;

// File validation with user-friendly messages
const validateFile = (file: File): string | null => {
    if (file.size === 0) {
        return "This file is empty and cannot be uploaded.";
    }

    if (file.size < MIN_FILE_SIZE) {
        return "File is too small to upload.";
    }

    // Check for invalid file names
    const invalidChars = /[<>:"|?*\x00-\x1F]/;
    if (invalidChars.test(file.name)) {
        return "File name contains invalid characters.";
    }

    return null;
};

const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
};

export default function BucketUploader({
    userId,
    region,
    bucketName,
    prefix,
    onComplete,
    onClose,
}: Props): JSX.Element {
    const {
        uploads,
        addFiles,
        startAll,
        pauseUpload,
        resumeUpload,
        cancelUpload,
        isOnline,
    } = useUploadManager();

    const [isDragActive, setIsDragActive] = useState(false);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const completedNotifiedRef = useRef(false);

    const normalizedPrefix = useMemo(() => {
        if (!prefix || prefix.length === 0) return "";
        return prefix.endsWith("/") ? prefix : `${prefix}/`;
    }, [prefix]);

    const bucketUploads = useMemo(
        () =>
            uploads.filter(
                u =>
                    u.userId === userId &&
                    u.region === region &&
                    u.bucketName === bucketName &&
                    (u.prefix ?? "") === normalizedPrefix
            ),
        [bucketName, normalizedPrefix, region, uploads, userId]
    );

    // Combined stats calculation
    const uploadStats = useMemo(() => {
        const stats = {
            idle: 0,
            uploading: 0,
            paused: 0,
            resumable: 0,
            completed: 0,
            failed: 0,
            total: bucketUploads.length,
        };

        bucketUploads.forEach(u => {
            if (u.status === "idle") stats.idle++;
            if (u.status === "uploading") stats.uploading++;
            if (u.status === "paused") stats.paused++;
            if (["paused", "error", "idle"].includes(u.status))
                stats.resumable++;
            if (u.status === "completed") stats.completed++;
            if (u.status === "error") stats.failed++;
        });

        return stats;
    }, [bucketUploads]);

    const allCompleted =
        uploadStats.total > 0 && uploadStats.completed === uploadStats.total;

    const hasActiveUploads = uploadStats.uploading > 0;

    // Handle completion notification
    useEffect(() => {
        if (
            allCompleted &&
            uploadStats.completed > 0 &&
            onComplete &&
            !completedNotifiedRef.current
        ) {
            completedNotifiedRef.current = true;
            onComplete(uploadStats.completed);

            // Clear completed uploads after a brief delay
            const timeoutId = setTimeout(() => {
                bucketUploads.forEach(u => {
                    if (u.status === "completed") {
                        cancelUpload(u.id);
                    }
                });
            }, 1500);

            return () => clearTimeout(timeoutId);
        }
    }, [
        allCompleted,
        uploadStats.completed,
        onComplete,
        bucketUploads,
        cancelUpload,
    ]);

    // Reset notification flag when new uploads start
    useEffect(() => {
        if (uploadStats.total > 0 && !allCompleted) {
            completedNotifiedRef.current = false;
        }
    }, [uploadStats.total, allCompleted]);

    const handleAddFiles = useCallback(
        (files: FileList | File[]): void => {
            setValidationErrors([]);
            const fileArray = Array.from(files);
            const errors: string[] = [];
            const validFiles: File[] = [];

            // Validate each file
            fileArray.forEach(file => {
                const error = validateFile(file);
                if (error) {
                    errors.push(`${file.name}: ${error}`);
                } else {
                    validFiles.push(file);
                }
            });

            // Show validation errors
            if (errors.length > 0) {
                setValidationErrors(errors);
            }

            // Add valid files
            if (validFiles.length > 0) {
                try {
                    addFiles({
                        userId,
                        region,
                        bucketName,
                        prefix: normalizedPrefix,
                        files: validFiles,
                    });
                } catch (error) {
                    setValidationErrors([
                        "Failed to add files. Please try again or refresh the page.",
                    ]);
                    console.error("Failed to add files:", error);
                }
            }
        },
        [addFiles, bucketName, normalizedPrefix, region, userId]
    );

    const handleFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>): void => {
            if (e.target.files && e.target.files.length > 0) {
                handleAddFiles(e.target.files);
                e.target.value = "";
            }
        },
        [handleAddFiles]
    );

    const openFileDialog = useCallback((): void => {
        setValidationErrors([]);
        fileInputRef.current?.click();
    }, []);

    const handleDragOver = useCallback(
        (e: React.DragEvent<HTMLDivElement>): void => {
            e.preventDefault();
            e.stopPropagation();
            if (e.dataTransfer) {
                e.dataTransfer.dropEffect = "copy";
            }
            setIsDragActive(true);
        },
        []
    );

    const handleDragLeave = useCallback(
        (e: React.DragEvent<HTMLDivElement>): void => {
            e.preventDefault();
            e.stopPropagation();

            const related = e.relatedTarget;
            if (related && e.currentTarget.contains(related as Node)) {
                return;
            }

            setIsDragActive(false);
        },
        []
    );

    const handleDrop = useCallback(
        (e: React.DragEvent<HTMLDivElement>): void => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragActive(false);
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleAddFiles(e.dataTransfer.files);
            }
        },
        [handleAddFiles]
    );

    const handleClose = useCallback(() => {
        // Clean up completed uploads
        bucketUploads.forEach(u => {
            if (u.status === "completed") {
                cancelUpload(u.id);
            }
        });

        if (onClose) {
            onClose();
        }
    }, [bucketUploads, cancelUpload, onClose]);

    const handleRetryAll = useCallback(() => {
        bucketUploads.forEach(u => {
            if (u.status === "error") {
                resumeUpload(u.id);
            }
        });
    }, [bucketUploads, resumeUpload]);

    const handlePauseAll = useCallback(() => {
        bucketUploads.forEach(u => {
            if (u.status === "uploading") {
                pauseUpload(u.id);
            }
        });
    }, [bucketUploads, pauseUpload]);

    const handleResumeAll = useCallback(() => {
        bucketUploads.forEach(u => {
            if (u.status === "paused") {
                resumeUpload(u.id);
            }
        });
    }, [bucketUploads, resumeUpload]);

    const renderStatusLabel = (u: ManagedUpload): string => {
        if (u.status === "uploading") return `${u.progress}%`;
        if (u.status === "completed") return "Complete";
        if (u.status === "paused") return "Paused";
        if (u.status === "error") return "Failed";
        return "Ready";
    };

    const getStatusDescription = (): string => {
        if (!isOnline) {
            return "No internet connection";
        }
        if (uploadStats.uploading > 0) {
            return `Uploading ${uploadStats.uploading} of ${uploadStats.total} files...`;
        }
        if (uploadStats.paused > 0) {
            return `${uploadStats.paused} paused`;
        }
        if (uploadStats.failed > 0) {
            return `${uploadStats.failed} failed, ${uploadStats.resumable} ready to retry`;
        }
        if (uploadStats.idle > 0) {
            return "Ready to upload";
        }
        if (allCompleted) {
            return "All uploads complete!";
        }
        return "Waiting to start";
    };

    return (
        <div className='relative w-full border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50'>
            {/* Close Button */}
            <Button
                type='button'
                variant='ghost'
                size='sm'
                className='cursor-pointer absolute top-2 right-2 z-10 h-8 w-8 p-0 hover:bg-gray-200'
                onClick={handleClose}
                aria-label='Close uploader'
            >
                <X className='h-4 w-4' />
            </Button>

            {/* Hidden File Input */}
            <input
                ref={fileInputRef}
                type='file'
                multiple
                className='hidden'
                onChange={handleFileInput}
                aria-label='File upload input'
            />

            {/* Offline Warning Banner */}
            {!isOnline && (
                <div className='mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2'>
                    <WifiOff className='h-5 w-5 text-red-600 flex-shrink-0 mt-0.5' />
                    <div className='flex-1'>
                        <p className='text-sm font-medium text-red-800'>
                            No Internet Connection
                        </p>
                        <p className='text-xs text-red-700 mt-1'>
                            Please check your connection. Uploads will start
                            automatically when you{"'"}re back online.
                        </p>
                    </div>
                </div>
            )}

            {/* Drop Zone */}
            <div
                role='button'
                tabIndex={0}
                onClick={openFileDialog}
                onKeyDown={e => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        openFileDialog();
                    }
                }}
                className={`w-full rounded-lg py-12 px-8 text-center transition-all cursor-pointer ${
                    isDragActive
                        ? "bg-blue-50 border-2 border-blue-400"
                        : "bg-white hover:bg-gray-50 border border-gray-200"
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                aria-label='Drop files here or click to browse'
            >
                <div className='flex flex-col items-center justify-center'>
                    <div
                        className={`rounded-full p-4 mb-3 ${
                            isDragActive ? "bg-blue-100" : "bg-gray-100"
                        }`}
                    >
                        <Upload
                            className={`h-8 w-8 ${
                                isDragActive ? "text-blue-600" : "text-gray-500"
                            }`}
                        />
                    </div>
                    <p className='text-base font-semibold text-gray-900 mb-1'>
                        {isDragActive
                            ? "Drop files here"
                            : "Drop files to upload"}
                    </p>
                    <p className='text-sm text-gray-600'>
                        or{" "}
                        <span className='text-blue-600 font-medium'>
                            click to browse
                        </span>
                    </p>
                </div>
            </div>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
                <div className='mt-4 space-y-2'>
                    {validationErrors.map((error, index) => (
                        <div
                            key={index}
                            className='p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2'
                        >
                            <AlertCircle className='h-5 w-5 text-red-600 flex-shrink-0 mt-0.5' />
                            <div className='flex-1'>
                                <p className='text-sm font-medium text-red-800'>
                                    Cannot Upload File
                                </p>
                                <p className='text-xs text-red-700 mt-1'>
                                    {error}
                                </p>
                            </div>
                            {validationErrors.length === 1 && (
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='sm'
                                    className='h-6 w-6 p-0'
                                    onClick={() => setValidationErrors([])}
                                    aria-label='Dismiss error'
                                >
                                    <X className='h-4 w-4' />
                                </Button>
                            )}
                        </div>
                    ))}
                    {validationErrors.length > 1 && (
                        <Button
                            type='button'
                            variant='ghost'
                            size='sm'
                            onClick={() => setValidationErrors([])}
                            className='w-full'
                        >
                            Dismiss All
                        </Button>
                    )}
                </div>
            )}

            {/* Upload List */}
            {bucketUploads.length > 0 && (
                <div className='mt-4 space-y-3 border border-gray-200 rounded-lg p-4 bg-white'>
                    {/* Header with Actions */}
                    <div className='flex items-center justify-between gap-3 pb-3 border-b border-gray-200'>
                        <div className='flex flex-col'>
                            <div className='text-sm font-semibold text-gray-900'>
                                Files ({uploadStats.completed}/
                                {uploadStats.total})
                            </div>
                            <div
                                className={`text-xs ${
                                    !isOnline
                                        ? "text-red-600 font-medium"
                                        : "text-gray-600"
                                }`}
                            >
                                {getStatusDescription()}
                            </div>
                        </div>
                        <div className='flex flex-wrap items-center gap-2'>
                            {uploadStats.idle > 0 && isOnline && (
                                <Button
                                    type='button'
                                    variant='default'
                                    size='sm'
                                    onClick={startAll}
                                    className='cursor-pointer bg-blue-600 hover:bg-blue-700'
                                >
                                    <Upload className='h-3 w-3 mr-1' />
                                    Upload All
                                </Button>
                            )}
                            {uploadStats.uploading > 0 && (
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    onClick={handlePauseAll}
                                    className='cursor-pointer'
                                >
                                    <Pause className='h-3 w-3 mr-1' />
                                    Pause All
                                </Button>
                            )}
                            {uploadStats.paused > 0 && isOnline && (
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    onClick={handleResumeAll}
                                    className='cursor-pointer'
                                >
                                    <Play className='h-3 w-3 mr-1' />
                                    Resume All
                                </Button>
                            )}
                            {uploadStats.failed > 0 && isOnline && (
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    onClick={handleRetryAll}
                                    className='cursor-pointer border-orange-300 text-orange-700 hover:bg-orange-50'
                                >
                                    <RefreshCw className='h-3 w-3 mr-1' />
                                    Retry Failed
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Upload Items */}
                    <div className='space-y-2 max-h-96 overflow-y-auto custom-scrollbar'>
                        {bucketUploads.map(u => (
                            <div
                                key={u.id}
                                className={`border rounded-lg p-3 transition-colors ${
                                    u.status === "error"
                                        ? "bg-red-50 border-red-200"
                                        : u.status === "completed"
                                          ? "bg-green-50 border-green-200"
                                          : u.status === "paused"
                                            ? "bg-amber-50 border-amber-200"
                                            : "bg-gray-50 border-gray-200"
                                }`}
                            >
                                <div className='flex items-center justify-between gap-3 mb-2'>
                                    <div className='flex-1 min-w-0'>
                                        <div className='font-medium text-sm text-gray-900 truncate'>
                                            {u.file.name}
                                        </div>
                                        <div className='text-xs text-gray-600 mt-0.5'>
                                            {formatFileSize(u.file.size)}
                                        </div>
                                    </div>
                                    <div className='flex items-center gap-2 shrink-0'>
                                        <span
                                            className={`text-xs font-semibold min-w-[70px] text-right ${
                                                u.status === "error"
                                                    ? "text-red-700"
                                                    : u.status === "completed"
                                                      ? "text-green-700"
                                                      : u.status === "paused"
                                                        ? "text-amber-700"
                                                        : "text-blue-700"
                                            }`}
                                        >
                                            {renderStatusLabel(u)}
                                        </span>
                                        {u.status === "uploading" && (
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='sm'
                                                className='cursor-pointer h-7 w-7 p-0 hover:bg-white'
                                                onClick={() =>
                                                    pauseUpload(u.id)
                                                }
                                                aria-label={`Pause upload for ${u.file.name}`}
                                            >
                                                <Pause className='h-4 w-4 text-gray-700' />
                                            </Button>
                                        )}
                                        {(u.status === "paused" ||
                                            u.status === "error" ||
                                            u.status === "idle") && (
                                            <Button
                                                type='button'
                                                variant='ghost'
                                                size='sm'
                                                className='cursor-pointer h-7 w-7 p-0 hover:bg-white'
                                                onClick={() =>
                                                    resumeUpload(u.id)
                                                }
                                                disabled={!isOnline}
                                                aria-label={`${u.status === "error" ? "Retry" : "Resume"} upload for ${u.file.name}`}
                                            >
                                                {u.status === "error" ? (
                                                    <RefreshCw
                                                        className={`h-4 w-4 ${isOnline ? "text-orange-600" : "text-gray-400"}`}
                                                    />
                                                ) : (
                                                    <Play
                                                        className={`h-4 w-4 ${isOnline ? "text-green-600" : "text-gray-400"}`}
                                                    />
                                                )}
                                            </Button>
                                        )}
                                        <Button
                                            type='button'
                                            variant='ghost'
                                            size='sm'
                                            className='cursor-pointer h-7 w-7 p-0 hover:bg-white'
                                            onClick={() => cancelUpload(u.id)}
                                            aria-label={`Remove ${u.file.name}`}
                                        >
                                            <Trash2 className='h-4 w-4 text-red-500' />
                                        </Button>
                                    </div>
                                </div>

                                {/* Progress Bar */}
                                <div className='h-2 bg-gray-200 rounded-full overflow-hidden'>
                                    <div
                                        className={`h-full transition-all duration-300 ${
                                            u.status === "completed"
                                                ? "bg-green-500"
                                                : u.status === "error"
                                                  ? "bg-red-500"
                                                  : u.status === "paused"
                                                    ? "bg-amber-500"
                                                    : "bg-blue-500"
                                        }`}
                                        style={{ width: `${u.progress}%` }}
                                    />
                                </div>

                                {/* Error Message - Now shows user-friendly messages from upload manager */}
                                {u.status === "error" && u.error && (
                                    <div className='mt-2 flex items-start gap-2'>
                                        <AlertCircle className='h-4 w-4 text-red-600 flex-shrink-0 mt-0.5' />
                                        <p className='text-xs text-red-700 flex-1'>
                                            {u.error}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Custom Scrollbar Styles */}
            <style jsx>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f5f9;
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
