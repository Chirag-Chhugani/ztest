// components/buckets/bucket-objects-client.tsx



"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Breadcrumb from "./breadcrumb";
import Toolbar from "./toolbar";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import CreateFolder from "./create-folder";
import ShareObject from "./share-object";
import { useBucketObjects, BucketObject } from "@/hooks/use-buckets";
import { useBucketStats } from "@/hooks/use-bucket-stats";
import {
    deleteFolder,
    downloadFile as apiDownloadFile,
    deleteFile,
    renameObject,
} from "@/lib/api";
import ObjectTable, { BucketRow } from "./object-table";
import VersionTable from "./version-table";
import BucketDetailsRightSidebar from "./bucket-details-right-sidebar";
import BucketUploader from "@/components/buckets/uploader-client";
import DeleteBucketDialog from "./delete-bucket";
import DeleteFileDialog from "./delete-object";
import DeleteFolderDialog from "./delete-folder";

// ============ TYPE DEFINITIONS ============

interface Breadcrumb {
    label: string;
    value: string;
}

export interface BucketObjectsClientProps {
    bucketName: string;
    userId: string;
    region: string;
    versioningStatus?: string;
}

// ============ COMPONENT ============

export default function BucketObjectsClient({
    bucketName,
    userId,
    region,
}: BucketObjectsClientProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const queryClient = useQueryClient();

    const prefix = searchParams.get("prefix") ?? "";

    const {
        stats,
        isLoading: statsLoading,
        refetch: refetchStats,
    } = useBucketStats({ userId, region, bucketName });

    const versioningStatus = stats?.versioning ?? "Disabled";
    const isVersioningEnabled =
        String(versioningStatus).toLowerCase() === "enabled";

    const { data, isLoading, error, refetch } = useBucketObjects(
        userId,
        region,
        bucketName,
        prefix
    );

    // UI state
    const [searchQuery, setSearchQuery] = useState("");
    const [fileTypeFilter, setFileTypeFilter] = useState("All Types");
    const [sortOption, setSortOption] = useState("Sort");
    const [createFolderOpen, setCreateFolderOpen] = useState(false);
    const [showUploader, setShowUploader] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // delete folder/file state
    const [deleteFolderOpen, setDeleteFolderOpen] = useState(false);
    const [folderToDelete, setFolderToDelete] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [deleteFileOpen, setDeleteFileOpen] = useState(false);
    const [fileToDelete, setFileToDelete] = useState<string | null>(null);
    const [versionIdToDelete, setVersionIdToDelete] = useState<string | null>(
        null
    );
    const [deleteType, setDeleteType] = useState<
        "normal" | "version" | "marker"
    >("normal");
    const [isFileDeleting, setIsFileDeleting] = useState(false);

    // share
    const [isShareOpen, setShareOpen] = useState(false);
    const [selectedFile, setSelectedFile] = useState<{
        key: string;
        versionId?: string;
    } | null>(null);

    // versions toggle
    const [showVersions, setShowVersions] = useState<boolean>(false);
    const [versionSearchQuery, setVersionSearchQuery] = useState("");

    // delete bucket
    const [deleteBucketDialogOpen, setDeleteBucketDialogOpen] = useState(false);

    // breadcrumbs
    const breadcrumbs = useMemo((): Breadcrumb[] => {
        const parts = prefix.replace(/\/$/, "").split("/").filter(Boolean);
        const crumbs: Breadcrumb[] = [{ label: bucketName, value: "" }];
        let acc = "";
        for (const p of parts) {
            acc = acc ? `${acc}${p}/` : `${p}/`;
            crumbs.push({ label: p, value: acc });
        }
        return crumbs;
    }, [prefix, bucketName]);

    useEffect(() => {
        setSearchQuery("");
        setFileTypeFilter("All Types");
        setSortOption("Sort");
        setVersionSearchQuery("");
    }, [prefix]);

    // navigation helpers
    const goBack = useCallback(() => {
        const parts = prefix.replace(/\/$/, "").split("/").filter(Boolean);
        if (parts.length === 0) {
            router.push("/buckets");
        } else {
            parts.pop();
            const newPrefix = parts.length > 0 ? parts.join("/") + "/" : "";
            const params = new URLSearchParams(searchParams.toString());
            if (newPrefix) params.set("prefix", newPrefix);
            else params.delete("prefix");
            router.push(`?${params.toString()}`, { scroll: false });
        }
    }, [prefix, searchParams, router]);

    const navigateToPrefix = useCallback(
        (value: string) => {
            const params = new URLSearchParams(searchParams.toString());
            if (value) params.set("prefix", value);
            else params.delete("prefix");
            router.push(`?${params.toString()}`, { scroll: false });
        },
        [searchParams, router]
    );

    const openFolder = useCallback(
        (key: string) => {
            const next = key.endsWith("/") ? key : `${key}/`;
            const params = new URLSearchParams(searchParams.toString());
            params.set("prefix", next);
            router.push(`?${params.toString()}`, { scroll: false });
        },
        [searchParams, router]
    );

    // deletion helpers
    const openDeleteFolderDialog = useCallback((folderKey: string) => {
        setFolderToDelete(folderKey);
        setDeleteFolderOpen(true);
    }, []);

    const openDeleteFileDialog = useCallback(
        (
            key: string,
            versionId?: string | null,
            type?: "version" | "marker"
        ) => {
            setFileToDelete(key);
            setVersionIdToDelete(versionId ?? null);
            setDeleteType(type ?? "normal");
            setDeleteFileOpen(true);
        },
        []
    );

    useEffect(() => {
        if (!isVersioningEnabled && showVersions) {
            setShowVersions(false);
        }
    }, [isVersioningEnabled, showVersions]);

    const openDeleteBucket = useCallback(() => {
        setDeleteBucketDialogOpen(true);
    }, []);

    const objectCount = stats?.["total-objects"] ?? 0;

    useEffect(() => {
        const openCreateFolderHandler = () => setCreateFolderOpen(true);
        const openUploadModalHandler = () => setShowUploader(true);
        window.addEventListener("open-create-folder", openCreateFolderHandler);
        window.addEventListener("open-upload-modal", openUploadModalHandler);
        return () => {
            window.removeEventListener(
                "open-create-folder",
                openCreateFolderHandler
            );
            window.removeEventListener(
                "open-upload-modal",
                openUploadModalHandler
            );
        };
    }, []);

    const handleUploadComplete = useCallback(() => {
        setShowUploader(false);
    }, []);

    const downloadFile = useCallback(
        async (key: string, name?: string, versionId?: string) => {
            setActionLoading(`download-${key}`);
            try {
                await apiDownloadFile(
                    userId,
                    region,
                    bucketName,
                    key,
                    name ?? key.split("/").pop() ?? "file",
                    versionId
                );
                toast.success("Download started");
            } catch (error) {
                toast.error(
                    error instanceof Error ? error.message : "Download failed"
                );
            } finally {
                setActionLoading(null);
            }
        },
        [userId, region, bucketName]
    );

    const onShare = useCallback((key: string, versionId?: string) => {
        setSelectedFile({ key, versionId });
        setShareOpen(true);
    }, []);

    const objectItems = (data?.items ?? []) as BucketObject[];

    const filteredAndSortedItems = useMemo(() => {
        let filtered = objectItems;

        if (fileTypeFilter !== "All Types") {
            const filterMap: Record<string, string[]> = {
                Images: ["jpg", "jpeg", "png", "gif", "webp", "svg"],
                Documents: ["pdf", "doc", "docx", "txt", "csv", "xls", "xlsx"],
                Videos: ["mp4", "mov", "avi", "mkv", "webm"],
            };
            const exts = filterMap[fileTypeFilter] ?? [];
            filtered = filtered.filter(item =>
                exts.some(ext =>
                    item.key?.toLowerCase().endsWith(`.${ext.toLowerCase()}`)
                )
            );
        }

        if (searchQuery.trim() !== "") {
            const q = searchQuery.toLowerCase();
            filtered = filtered.filter(item =>
                item.key.toLowerCase().includes(q)
            );
        }

        const sorted = [...filtered];
        sorted.sort((a, b) => {
            switch (sortOption) {
                case "Name (A-Z)":
                    return a.key.localeCompare(b.key);
                case "Name (Z-A)":
                    return b.key.localeCompare(a.key);
                case "Date (Newest First)": {
                    const dateA = a.lastModified
                        ? new Date(a.lastModified).getTime()
                        : 0;
                    const dateB = b.lastModified
                        ? new Date(b.lastModified).getTime()
                        : 0;
                    return dateB - dateA;
                }
                case "Date (Oldest First)": {
                    const dateA = a.lastModified
                        ? new Date(a.lastModified).getTime()
                        : 0;
                    const dateB = b.lastModified
                        ? new Date(b.lastModified).getTime()
                        : 0;
                    return dateA - dateB;
                }
                case "Size (Largest)":
                    return (b.size ?? 0) - (a.size ?? 0);
                case "Size (Smallest)":
                    return (a.size ?? 0) - (b.size ?? 0);
                default:
                    return 0;
            }
        });

        return sorted;
    }, [objectItems, fileTypeFilter, searchQuery, sortOption]);

    const handleFileTypeFilter = useCallback((value: string) => {
        setFileTypeFilter(value);
    }, []);

    const isSessionError = (error: unknown): boolean => {
        if (error instanceof Error) {
            return (
                error.message === "Session expired" ||
                error.message.toLowerCase().includes("unauthorized")
            );
        }
        return false;
    };

    useEffect(() => {
        const resetFilter = () => {
            setFileTypeFilter("All Types");
            setSearchQuery("");
        };
        window.addEventListener("reset-file-filter", resetFilter);
        return () =>
            window.removeEventListener("reset-file-filter", resetFilter);
    }, []);

    useEffect(() => {
    window.dispatchEvent(
        new CustomEvent("bucket-load-error", { detail: { hasError: !!error } })
    );
    // Clean up on unmount — re-enable buttons
    return () => {
        window.dispatchEvent(
            new CustomEvent("bucket-load-error", { detail: { hasError: false } })
        );
    };
}, [error]);


    // sortOption for object table only (version table owns its own sorting internally)
    const handleSortChange = useCallback((val: string) => {
        setSortOption(val);
    }, []);

    // ── Shared invalidation helper ────────────────────────────────────────
    // Both tables observe the same query keys. When either table's actions
    // (delete/upload) call these invalidations, React Query re-fetches both
    // the object list AND the version list automatically because VersionTable
    // is subscribed to ["bucketObjectVersions", userId, region, bucketName].
    const invalidateAll = useCallback(() => {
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
    }, [queryClient, userId, region, bucketName]);

    const handleRenameObject = useCallback(
        async (sourceKey: string, destinationKey: string) => {
            try {
                await renameObject(userId, region, bucketName, {
                    sourceKey,
                    destinationKey,
                });
                toast.success("File renamed successfully");
                invalidateAll();
            } catch (error) {
                toast.error(
                    error instanceof Error ? error.message : "Rename failed"
                );
                throw error;
            }
        },
        [userId, region, bucketName, invalidateAll]
    );

    const handleDeleteFolder = useCallback(async () => {
        if (!folderToDelete) return;
        setIsDeleting(true);
        try {
            const prefixToDelete = folderToDelete.endsWith("/")
                ? folderToDelete
                : folderToDelete + "/";
            const shouldDeleteAllVersions = showVersions && isVersioningEnabled;
            await deleteFolder(
                userId,
                region,
                bucketName,
                prefixToDelete,
                shouldDeleteAllVersions
            );
            toast.success("Folder deleted successfully");
            setDeleteFolderOpen(false);
            setFolderToDelete(null);
            invalidateAll();
        } catch (error) {
            toast.error(
                error instanceof Error
                    ? error.message
                    : "Failed to delete folder"
            );
        } finally {
            setIsDeleting(false);
        }
    }, [
        folderToDelete,
        userId,
        region,
        bucketName,
        showVersions,
        isVersioningEnabled,
        invalidateAll,
    ]);

    const handleDeleteFile = useCallback(async () => {
        if (!fileToDelete) return;
        setIsFileDeleting(true);
        try {
            await deleteFile(
                userId,
                region,
                bucketName,
                fileToDelete,
                versionIdToDelete ?? undefined
            );
            toast.success(
                deleteType === "marker"
                    ? "Delete marker removed successfully"
                    : deleteType === "version"
                      ? "Version deleted successfully"
                      : "File deleted successfully"
            );
            setDeleteFileOpen(false);
            setFileToDelete(null);
            setVersionIdToDelete(null);
            invalidateAll();
        } catch (error) {
            toast.error(
                error instanceof Error ? error.message : "Failed to delete file"
            );
        } finally {
            setIsFileDeleting(false);
        }
    }, [
        fileToDelete,
        versionIdToDelete,
        userId,
        region,
        bucketName,
        deleteType,
        invalidateAll,
    ]);

    const handleBulkDownload = useCallback(
        async (files: Array<{ key: string; name: string }>) => {
            if (files.length === 0) return;
            const totalFiles = files.length;
            toast.success(
                `Starting download of ${totalFiles} file${totalFiles !== 1 ? "s" : ""}...`
            );
            try {
                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    try {
                        await apiDownloadFile(
                            userId,
                            region,
                            bucketName,
                            file.key,
                            file.name,
                            undefined
                        );
                        if (i < files.length - 1) {
                            await new Promise(resolve =>
                                setTimeout(resolve, 300)
                            );
                        }
                    } catch (error) {
                        console.error(`Failed to download: ${file.name}`, error);
                    }
                }
            } catch (error) {
                toast.error("Bulk download failed. Please try again.");
                console.error("Bulk download error:", error);
            }
        },
        [userId, region, bucketName]
    );

    const handleBulkDelete = useCallback(
        async (fileKeys: string[], folderKeys: string[]) => {
            const totalFiles = fileKeys.length;
            const totalFolders = folderKeys.length;
            const totalItems = totalFiles + totalFolders;
            if (totalItems === 0) return;

            let itemDescription = "";
            if (totalFiles > 0 && totalFolders > 0) {
                itemDescription = ` (${totalFiles} file${totalFiles !== 1 ? "s" : ""}, ${totalFolders} folder${totalFolders !== 1 ? "s" : ""})`;
            } else if (totalFiles > 0) {
                itemDescription = ` file${totalFiles !== 1 ? "s" : ""}`;
            } else {
                itemDescription = ` folder${totalFolders !== 1 ? "s" : ""}`;
            }

            const loadingToastId = toast.loading(
                `Deleting ${totalItems}${itemDescription}...`
            );
            let successCount = 0;
            let failCount = 0;

            try {
                for (const fileKey of fileKeys) {
                    try {
                        await deleteFile(userId, region, bucketName, fileKey, undefined);
                        successCount++;
                        toast.loading(
                            `Deleting ${successCount}/${totalItems} items...`,
                            { id: loadingToastId }
                        );
                    } catch (error) {
                        console.error(`Failed to delete file: ${fileKey}`, error);
                        failCount++;
                    }
                }

                for (const folderKey of folderKeys) {
                    try {
                        const prefixToDelete = folderKey.endsWith("/")
                            ? folderKey
                            : folderKey + "/";
                        await deleteFolder(
                            userId,
                            region,
                            bucketName,
                            prefixToDelete,
                            showVersions && isVersioningEnabled
                        );
                        successCount++;
                        toast.loading(
                            `Deleting ${successCount}/${totalItems} items...`,
                            { id: loadingToastId }
                        );
                    } catch (error) {
                        console.error(`Failed to delete folder: ${folderKey}`, error);
                        failCount++;
                    }
                }

                toast.dismiss(loadingToastId);
                if (failCount === 0) {
                    toast.success(
                        `Successfully deleted ${successCount} item${successCount !== 1 ? "s" : ""}${itemDescription}`
                    );
                } else {
                    toast.warning(
                        `Deleted ${successCount} of ${totalItems} items. ${failCount} failed.`
                    );
                }
                invalidateAll();
            } catch (error) {
                toast.dismiss(loadingToastId);
                toast.error("Bulk delete failed. Please try again.");
                console.error("Bulk delete error:", error);
            }
        },
        [userId, region, bucketName, showVersions, isVersioningEnabled, invalidateAll]
    );

    // Loading / error
    if (isLoading) {
        return (
            <div className='flex flex-col lg:flex-row gap-3 sm:gap-4 min-h-screen p-2 sm:p-4'>
                <div className='flex-1 space-y-4 sm:space-y-5'>
                    <Skeleton className='h-7 w-64' />
                    <div className='flex flex-wrap gap-2 sm:gap-3'>
                        <Skeleton className='h-9 w-40' />
                        <Skeleton className='h-9 w-40' />
                        <Skeleton className='h-9 w-40' />
                    </div>
                    <Skeleton className='h-10 w-full' />
                    <div className='space-y-3'>
                        {[...Array(6)].map((_, i) => (
                            <Skeleton key={i} className='h-16 w-full' />
                        ))}
                    </div>
                    <div className='flex justify-between mt-4'>
                        <Skeleton className='h-8 w-24' />
                        <Skeleton className='h-8 w-24' />
                    </div>
                </div>
                <div className='w-full lg:w-72 mb-6 sm:mb-10 space-y-5'>
                    <Skeleton className='h-7 w-48' />
                    {[...Array(3)].map((_, i) => (
                        <Skeleton key={i} className='h-32 w-full rounded-xl' />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        if (isSessionError(error)) {
            return (
                <div className='text-center py-10 px-4'>
                    <p className='text-gray-600 text-lg font-medium'>
                        No valid session
                    </p>
                </div>
            );
        }
        return (
            <div className='text-center py-10 px-4'>
                <p className='text-red-600 mb-4'>
                    {error instanceof Error
                        ? error.message
                        : "Error loading bucket contents"}
                </p>
                <Button onClick={() => refetch()}>Try Again</Button>
            </div>
        );
    }

    return (
        <div className='flex flex-col lg:flex-row gap-3 sm:gap-4 pb-6 sm:pb-8 px-2 sm:px-4 lg:px-0'>
            <div className='flex-1 space-y-3 sm:space-y-4 min-w-0'>
                {/* Breadcrumb */}
                <Breadcrumb
                    breadcrumbs={breadcrumbs}
                    onGoBack={goBack}
                    onNavigateToPrefix={navigateToPrefix}
                />

                {/* Toolbar */}
                <Toolbar
                    showVersions={showVersions}
                    versionSearchQuery={versionSearchQuery}
                    searchQuery={searchQuery}
                    fileTypeFilter={fileTypeFilter}
                    sortOption={sortOption}
                    isVersioningEnabled={isVersioningEnabled}
                    onVersionSearchChange={setVersionSearchQuery}
                    onSearchChange={setSearchQuery}
                    onFileTypeFilterChange={handleFileTypeFilter}
                    onSortChange={handleSortChange}
                    onShowVersionsChange={setShowVersions}
                />

                {/* Upload Dropzone Area */}
                <div
                    className={`transition-all duration-300 ${
                        showUploader
                            ? "mb-6 opacity-100 max-h-[800px]"
                            : "max-h-0 mb-0 opacity-0 overflow-hidden"
                    }`}
                >
                    {showUploader && (
                        <BucketUploader
                            userId={userId}
                            region={region}
                            bucketName={bucketName}
                            prefix={prefix}
                            onComplete={handleUploadComplete}
                            onClose={() => setShowUploader(false)}
                        />
                    )}
                </div>

                {/* Tables */}
                {showVersions ? (
                    <VersionTable
                        prefix={prefix}
                        userId={userId}
                        region={region}
                        bucketName={bucketName}
                        fileTypeFilter={fileTypeFilter}
                        versionSearchQuery={versionSearchQuery}
                        onVersionSearchChange={setVersionSearchQuery}
                        sortOption={sortOption}
                        actionLoading={actionLoading}
                        onDownload={downloadFile}
                        onShare={onShare}
                        onOpenFolder={openFolder}
                        onOpenDeleteFileDialog={openDeleteFileDialog}
                        onOpenDeleteFolderDialog={openDeleteFolderDialog}
                        onSetActionLoading={setActionLoading}
                    />
                ) : (
                    <ObjectTable
                        items={(filteredAndSortedItems ?? []) as BucketRow[]}
                        prefix={prefix}
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        fileTypeFilter={fileTypeFilter}
                        sorting={[]}
                        columnFilters={[]}
                        pagination={{ pageIndex: 0, pageSize: 10 }}
                        actionLoading={actionLoading}
                        onDownload={async (key, name) =>
                            await downloadFile(key, name)
                        }
                        onShare={(key, versionId) => onShare(key, versionId)}
                        onOpenFolder={openFolder}
                        onOpenDeleteFolderDialog={openDeleteFolderDialog}
                        onOpenDeleteFileDialog={openDeleteFileDialog}
                        onBulkDelete={handleBulkDelete}
                        onBulkDownload={handleBulkDownload}
                        onPaginationChange={() => {}}
                        onSortingChange={() => {}}
                        onColumnFiltersChange={() => {}}
                        onRename={handleRenameObject}
                    />
                )}
            </div>

            {/* Right Sidebar */}
            <BucketDetailsRightSidebar
                userId={userId}
                bucketName={bucketName}
                region={region}
                isDeletingBucket={false}
                openDeleteBucket={openDeleteBucket}
            />

            {/* Modals */}
            <CreateFolder
                open={createFolderOpen}
                onOpenChange={setCreateFolderOpen}
                userId={userId}
                region={region}
                bucketName={bucketName}
                currentPrefix={prefix}
                showVersions={showVersions}
                onSuccess={invalidateAll}
            />

            <ShareObject
                open={isShareOpen}
                onOpenChange={setShareOpen}
                userId={userId}
                region={region}
                bucketName={bucketName}
                filePath={selectedFile?.key ?? ""}
                versionId={selectedFile?.versionId ?? ""}
            />

            <DeleteFolderDialog
                open={deleteFolderOpen}
                onOpenChange={setDeleteFolderOpen}
                folderToDelete={folderToDelete}
                isDeleting={isDeleting}
                onDelete={() => void handleDeleteFolder()}
            />

            <DeleteFileDialog
                open={deleteFileOpen}
                onOpenChange={setDeleteFileOpen}
                fileToDelete={fileToDelete}
                versionIdToDelete={versionIdToDelete}
                deleteType={deleteType}
                isDeleting={isFileDeleting}
                onDelete={() => void handleDeleteFile()}
            />

            <DeleteBucketDialog
                bucketName={bucketName}
                region={region}
                userId={userId}
                objectCount={objectCount}
                open={deleteBucketDialogOpen}
                onOpenChange={setDeleteBucketDialogOpen}
                redirectOnSuccess={true}
            />
        </div>
    );
}