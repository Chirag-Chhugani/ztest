// components/buckets/version-table.tsx


"use client";
import React, { useMemo } from "react";
import {
    useReactTable,
    getCoreRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    getPaginationRowModel,
    ColumnDef,
    flexRender,
    Row,
    FilterFn,
    type SortingState,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import {
    FolderIcon,
    FileIcon,
    MoreVertical,
    Link2,
    Download,
    Trash2,
    CornerDownRight,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useBucketObjectVersions } from "@/hooks/use-buckets";

// ============ TYPE DEFINITIONS ============

export interface BucketObjectVersion {
    key: string;
    versionId: string;
    type: "version" | "delete-marker" | "folder";
    lastModified: string;
    size?: number;
    isLatest: boolean;
    eTag?: string;
    storageClass?: string;
}

export interface VersionTableProps {
    prefix: string;
    userId: string;
    region: string;
    bucketName: string;
    fileTypeFilter: string;
    versionSearchQuery: string;
    onVersionSearchChange: (q: string) => void;
    sortOption: string;
    actionLoading: string | null;
    onDownload: (
        key: string,
        downloadName: string,
        versionId?: string
    ) => Promise<void>;
    onShare: (key: string, versionId?: string) => void;
    onOpenFolder: (key: string) => void;
    onOpenDeleteFileDialog: (
        key: string,
        versionId?: string,
        type?: "version" | "marker"
    ) => void;
    onOpenDeleteFolderDialog: (folderKey: string) => void;
    onSetActionLoading: (k: string | null) => void;
}

// ============ COMPONENT ============

export default function VersionTable({
    prefix,
    userId,
    region,
    bucketName,
    fileTypeFilter,
    versionSearchQuery,
    onVersionSearchChange,
    sortOption,
    actionLoading,
    onDownload,
    onShare,
    onOpenFolder,
    onOpenDeleteFileDialog,
    onSetActionLoading,
    onOpenDeleteFolderDialog,
}: VersionTableProps) {
    const normalizedPrefix = prefix ? prefix.replace(/\/+$/, "") + "/" : "";

    // ── Derive SortingState from the parent's sortOption string ──────────
    const versionSorting = useMemo((): SortingState => {
        switch (sortOption) {
            case "Name (A-Z)":      return [{ id: "key", desc: false }];
            case "Name (Z-A)":      return [{ id: "key", desc: true }];
            case "Date (Newest First)": return [{ id: "lastModified", desc: true }];
            case "Date (Oldest First)": return [{ id: "lastModified", desc: false }];
            case "Size (Largest)":  return [{ id: "size", desc: true }];
            case "Size (Smallest)": return [{ id: "size", desc: false }];
            default:                return [];
        }
    }, [sortOption]);

    // ── Self-contained data fetching ──────────────────────────────────────
    const {
        data: versionQueryData,
        isLoading: isVersionLoading,
    } = useBucketObjectVersions(userId, region, bucketName, prefix);

    const versionItems = useMemo((): BucketObjectVersion[] => {
        if (!versionQueryData) return [];
        return Array.isArray(versionQueryData)
            ? (versionQueryData as BucketObjectVersion[])
            : ((versionQueryData as { items?: BucketObjectVersion[] })?.items ?? []);
    }, [versionQueryData]);

    // 🔍 Case-insensitive search
    const caseInsensitiveIncludes: FilterFn<BucketObjectVersion> = (
        row: Row<BucketObjectVersion>,
        columnId: string,
        filterValue: string
    ): boolean => {
        const cellValue = row.getValue<unknown>(columnId);
        if (cellValue === null || cellValue === undefined) return false;
        return String(cellValue)
            .toLowerCase()
            .includes(filterValue.toLowerCase());
    };

    // 🧩 Build table data
    const tableData = useMemo(() => {
        const scoped = versionItems.filter(item =>
            normalizedPrefix ? item.key.startsWith(normalizedPrefix) : true
        );

        const folderSet = new Set<string>();
        scoped.forEach(item => {
            const remainingPath = item.key.slice(normalizedPrefix.length);
            const parts = remainingPath.split("/");
            if (parts.length > 1) folderSet.add(parts[0]);
        });

        const folders: BucketObjectVersion[] = Array.from(folderSet).map(
            name => ({
                key: `${normalizedPrefix}${name}/`,
                versionId: "",
                type: "folder" as const,
                lastModified: "",
                isLatest: true,
            })
        );

        const currentFolderName =
            normalizedPrefix.split("/").filter(Boolean).pop() || "";

        let files = scoped.filter(item => {
            const remainingPath = item.key.slice(normalizedPrefix.length);
            if (remainingPath.includes("/")) return false;
            const fileName = item.key.split("/").filter(Boolean).pop() || "";
            return fileName !== currentFolderName;
        });

        if (fileTypeFilter !== "All Types") {
            const filterMap: Record<string, string[]> = {
                Images: ["jpg", "jpeg", "png", "gif", "webp", "svg"],
                Documents: ["pdf", "doc", "docx", "txt", "csv", "xls", "xlsx"],
                Videos: ["mp4", "mov", "avi", "mkv", "webm", "mxf"],
            };

            const exts = filterMap[fileTypeFilter] ?? [];

            files = files.filter(file =>
                exts.some(ext => file.key.toLowerCase().endsWith(`.${ext}`))
            );

            return files;
        }

        const filesByKey = new Map<string, BucketObjectVersion[]>();

        files.forEach((file: BucketObjectVersion) => {
            if (!filesByKey.has(file.key)) {
                filesByKey.set(file.key, []);
            }
            (filesByKey.get(file.key) as BucketObjectVersion[]).push(file);
        });

        const sortedFiles: BucketObjectVersion[] = [];
        filesByKey.forEach((items: BucketObjectVersion[]) => {
            const sorted = items.sort((a, b) => {
                if (a.type === "delete-marker" && b.type !== "delete-marker")
                    return -1;
                if (a.type !== "delete-marker" && b.type === "delete-marker")
                    return 1;
                return (
                    new Date(b.lastModified).getTime() -
                    new Date(a.lastModified).getTime()
                );
            });
            sortedFiles.push(...sorted);
        });

        return [...folders, ...sortedFiles];
    }, [versionItems, normalizedPrefix, fileTypeFilter]);

    // 📋 Define columns
    const versionColumns = useMemo<ColumnDef<BucketObjectVersion>[]>(
        () => [
            {
    header: () => (
        <div className='text-left'>
            <span className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                NAME
            </span>
        </div>
    ),
    accessorKey: "key",
    enableGlobalFilter: true,
    filterFn: "includesString",
    cell: ({ row }) => {
        const isFolder = row.original.type === "folder";
        const name =
            row.original.key.split("/").filter(Boolean).pop() ||
            row.original.key;
        const hasDeleteMarker = versionItems.some(
            v =>
                v.key === row.original.key &&
                v.type === "delete-marker"
        );

        const renderName = () => {
            if (isFolder) {
                // folders: just truncate, no suffix
                return (
                    <span className="truncate block max-w-[150px]" title={name}>
                        {name}
                    </span>
                );
            }
            // files: preserve extension after …
            const dotIdx = name.lastIndexOf(".");
            if (dotIdx <= 0) {
                return (
                    <span className="truncate block max-w-[150px]" title={name}>
                        {name}
                    </span>
                );
            }
            const stem = name.slice(0, dotIdx);
            const ext  = name.slice(dotIdx);
            if (stem.length <= 18) {
                return <span title={name}>{name}</span>;
            }
            return (
                <span className="flex items-center min-w-0 max-w-[150px]" title={name}>
                    <span className="truncate min-w-0">{stem}</span>
                    <span className="shrink-0">{ext}</span>
                </span>
            );
        };

        return (
            <div
                className={`flex items-center gap-2 min-w-0 ${
                    isFolder
                        ? "cursor-pointer text-blue-600 hover:underline"
                        : ""
                }`}
                onClick={e => {
                    if (isFolder) {
                        e.stopPropagation();
                        onOpenFolder(row.original.key);
                    }
                }}
            >
                {!isFolder &&
                    row.original.type === "version" &&
                    hasDeleteMarker && (
                        <span title='Has delete marker'>
                            <CornerDownRight className='h-4 w-4 text-gray-500 shrink-0' />
                        </span>
                    )}
                {isFolder ? (
                    <FolderIcon className='h-4 w-4 text-blue-500 shrink-0' />
                ) : (
                    <FileIcon className='h-4 w-4 text-blue-500 shrink-0' />
                )}
                {renderName()}
            </div>
        );
    },
},
            {
                header: () => (
                    <div className='flex justify-center'>
                        <span className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                            VERSION ID
                        </span>
                    </div>
                ),
                accessorKey: "versionId",
                cell: ({ row }) => (
                    <div className='flex justify-center'>
                        <span className='text-gray-700 font-mono text-xs sm:text-sm truncate'>
                            {row.original.versionId || "null"}
                        </span>
                    </div>
                ),
            },
            {
                header: () => (
                    <div className='flex justify-center'>
                        <span className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                            TYPE
                        </span>
                    </div>
                ),
                accessorKey: "type",
                cell: ({ row }) => (
                    <div className='flex justify-center items-center'>
                        <span
                            className={`text-xs sm:text-sm font-medium text-center ${
                                row.original.type === "delete-marker"
                                    ? "text-red-600"
                                    : "text-blue-600"
                            }`}
                        >
                            {row.original.type === "delete-marker"
                                ? "Delete Marker"
                                : "Version"}
                        </span>
                    </div>
                ),
            },
            {
                header: () => (
                    <div className='flex justify-center'>
                        <span className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                            LAST MODIFIED
                        </span>
                    </div>
                ),
                accessorKey: "lastModified",
                cell: ({ row }) => {
                    const { lastModified, type } = row.original;
                    if (!lastModified || type === "folder")
                        return (
                            <div className='flex justify-center'>
                                <span className='text-gray-400 text-xs sm:text-sm'></span>
                            </div>
                        );
                    const d = new Date(lastModified);
                    if (isNaN(d.getTime()))
                        return (
                            <div className='flex justify-center'>
                                <span className='text-gray-400 text-xs sm:text-sm'></span>
                            </div>
                        );
                    return (
                        <div className='flex justify-center'>
                            <span className='text-gray-600 text-xs sm:text-sm'>
                                {d.toLocaleString("en-IN")}
                            </span>
                        </div>
                    );
                },
            },
            {
                header: () => (
                    <div className='flex justify-center'>
                        <span className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                            ACTIONS
                        </span>
                    </div>
                ),
                id: "actions",
                cell: ({ row }) => {
                    const isFolder = row.original.type === "folder";
                    const isDeleteMarker =
                        row.original.type === "delete-marker";
                    const isVersion = row.original.type === "version";

                    return (
                        <div className='flex justify-center'>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant='ghost'
                                        size='sm'
                                        className='h-8 w-8 p-0 cursor-pointer'
                                    >
                                        <MoreVertical className='h-4 w-4 text-gray-600' />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align='end'
                                    className='w-40 sm:w-48'
                                >
                                    {!isFolder && !isDeleteMarker && (
                                        <DropdownMenuItem
                                            onClick={e => {
                                                e.stopPropagation();
                                                onShare(
                                                    row.original.key,
                                                    row.original.versionId
                                                );
                                            }}
                                            className='flex items-center gap-2 cursor-pointer text-sm'
                                        >
                                            <Link2 className='h-4 w-4 text-green-600' />
                                            <span className="text-green-600">Share</span>
                                        </DropdownMenuItem>
                                    )}

                                    {!isFolder && !isDeleteMarker && (
                                        <DropdownMenuItem
                                            onClick={async e => {
                                                e.stopPropagation();
                                                const loadingKey = `download-${row.original.key}`;
                                                onSetActionLoading(loadingKey);
                                                try {
                                                    await onDownload(
                                                        row.original.key,
                                                        row.original.key
                                                            .split("/")
                                                            .pop() || "file",
                                                        row.original.versionId
                                                    );
                                                } finally {
                                                    onSetActionLoading(null);
                                                }
                                            }}
                                            disabled={
                                                actionLoading ===
                                                `download-${row.original.key}`
                                            }
                                            className='flex items-center gap-2 cursor-pointer text-sm'
                                        >
                                            <Download className='h-4 w-4 text-amber-600' />
                                            <span className="text-amber-600">
                                                {actionLoading ===
                                                `download-${row.original.key}`
                                                    ? "Downloading..."
                                                    : "Download"}
                                            </span>
                                        </DropdownMenuItem>
                                    )}

                                    {!isFolder && (
                                        <DropdownMenuItem
                                            onClick={e => {
                                                e.stopPropagation();
                                                if (isDeleteMarker)
                                                    onOpenDeleteFileDialog(
                                                        row.original.key,
                                                        row.original.versionId,
                                                        "marker"
                                                    );
                                                else if (isVersion)
                                                    onOpenDeleteFileDialog(
                                                        row.original.key,
                                                        row.original.versionId,
                                                        "version"
                                                    );
                                            }}
                                            className='flex items-center gap-2 cursor-pointer text-red-600 text-sm hover:text-red-700 focus:text-red-700 group'
                                        >
                                            <Trash2 className='h-4 w-4 text-red-600 group-hover:text-red-700' />
                                            <span>
                                                {isDeleteMarker
                                                    ? "Remove Marker"
                                                    : "Delete"}
                                            </span>
                                        </DropdownMenuItem>
                                    )}

                                    {isFolder && (
                                        <DropdownMenuItem
                                            onClick={e => {
                                                e.stopPropagation();
                                                const folderPrefix =
                                                    row.original.key.endsWith(
                                                        "/"
                                                    )
                                                        ? row.original.key
                                                        : row.original.key +
                                                          "/";
                                                onOpenDeleteFolderDialog(
                                                    folderPrefix
                                                );
                                            }}
                                            className='flex items-center gap-2 cursor-pointer text-red-600 text-sm hover:text-red-700 focus:text-red-700 group'
                                        >
                                            <Trash2 className='h-4 w-4 text-red-600 group-hover:text-red-700' />
                                            <span>Delete Folder</span>
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    );
                },
            },
        ],
        [
            versionItems,
            onOpenFolder,
            onShare,
            onDownload,
            onOpenDeleteFileDialog,
            onOpenDeleteFolderDialog,
            actionLoading,
            onSetActionLoading,
        ]
    );

    const table = useReactTable({
        data: tableData,
        columns: versionColumns,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        globalFilterFn: caseInsensitiveIncludes,
        state: {
            sorting: versionSorting,
            globalFilter: versionSearchQuery,
        },
        onSortingChange: () => {},
        onGlobalFilterChange: onVersionSearchChange,
    });

    // 🕐 Skeleton while loading
    if (isVersionLoading) {
        return (
            <div className='rounded-lg bg-white mb-6 sm:mb-10 flex flex-col justify-between shadow-sm border border-gray-200 min-h-[500px] sm:min-h-[632px]'>
                <div className='p-4 sm:p-6 space-y-3'>
                    {[...Array(6)].map((_, i) => (
                        <Skeleton key={i} className='h-10 w-full rounded-md' />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className='rounded-lg bg-white mb-6 sm:mb-10 flex flex-col justify-between min-h-[500px] sm:min-h-[632px] shadow-sm border border-gray-200'>
            <div className='overflow-x-auto flex-grow rounded-t-lg'>
                <table className='w-full border-collapse min-w-[640px]'>
                    <thead className='bg-gray-50 border-b border-gray-100'>
                        {table.getHeaderGroups().map(hg => (
                            <tr key={hg.id}>
                                {hg.headers.map(h => (
                                    <th
                                        key={h.id}
                                        className='py-3 sm:py-4 px-2 sm:px-4 text-left font-semibold text-gray-600 uppercase text-xs tracking-wider'
                                    >
                                        {flexRender(
                                            h.column.columnDef.header,
                                            h.getContext()
                                        )}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>

                    <tbody className='divide-y divide-gray-100'>
                        {table.getRowModel().rows.length > 0 ? (
                            table.getRowModel().rows.map(row => (
                                <tr
                                    key={row.id}
                                    className='hover:bg-gray-50 transition-colors'
                                >
                                    {row.getVisibleCells().map(cell => (
                                        <td
                                            key={cell.id}
                                            className='py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-700'
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : versionSearchQuery.trim() !== "" ||
                          fileTypeFilter !== "All Types" ? (
                            <tr>
                                <td
                                    colSpan={versionColumns.length}
                                    className='py-16 sm:py-24 text-center align-middle'
                                >
                                    <div className='flex flex-col items-center justify-center translate-y-10 sm:translate-y-20 px-4'>
                                        <div className='relative'>
                                            <FileIcon className='h-12 w-12 sm:h-14 sm:w-14 text-blue-300 absolute -top-4 sm:-top-6 left-4 sm:left-5 opacity-80' />
                                            <FolderIcon className='h-14 w-14 sm:h-16 sm:w-16 text-blue-500' />
                                        </div>
                                        <p className='text-sm sm:text-base font-medium text-gray-500 mb-4'>
                                            No results found
                                        </p>
                                        <Button
                                            variant='outline'
                                            size='sm'
                                            className='cursor-pointer text-xs sm:text-sm hover:bg-gray-100 transition-all'
                                            onClick={() => {
                                                const evt = new CustomEvent(
                                                    "reset-file-filter"
                                                );
                                                window.dispatchEvent(evt);
                                            }}
                                        >
                                            Clear Filters
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            <tr>
                                <td
                                    colSpan={versionColumns.length}
                                    className='py-16 sm:py-24 text-center align-middle'
                                >
                                    <div className='flex flex-col items-center justify-center translate-y-10 sm:translate-y-20 px-4'>
                                        <div className='relative'>
                                            <FileIcon className='h-12 w-12 sm:h-14 sm:w-14 text-blue-300 absolute -top-4 sm:-top-6 left-4 sm:left-5 opacity-80' />
                                            <FolderIcon className='h-14 w-14 sm:h-16 sm:w-16 text-blue-500' />
                                        </div>
                                        <p className='text-sm sm:text-base font-semibold text-gray-700 mt-6 sm:mt-8'>
                                            Upload your files
                                        </p>
                                        <p className='text-xs sm:text-sm text-gray-400 mt-1'>
                                            or create a new folder here
                                        </p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            <div className='border-t border-gray-200 bg-gray-50 rounded-b-lg'>
                <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 sm:px-8 py-4 sm:py-5 gap-3 sm:gap-0'>
                    <div className='text-xs sm:text-sm font-medium text-gray-600'>
                        {table.getFilteredRowModel().rows.length > 0 ? (
                            <>
                                Showing{" "}
                                {table.getState().pagination.pageIndex *
                                    table.getState().pagination.pageSize +
                                    1}
                                –{" "}
                                {Math.min(
                                    (table.getState().pagination.pageIndex +
                                        1) *
                                        table.getState().pagination.pageSize,
                                    table.getFilteredRowModel().rows.length
                                )}{" "}
                                of {table.getFilteredRowModel().rows.length}{" "}
                                versions
                            </>
                        ) : (
                            "No versions to display"
                        )}
                    </div>

                    <div className='flex items-center gap-1 sm:gap-2 w-full sm:w-auto justify-center'>
                        <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            className='cursor-pointer flex items-center gap-1 text-xs sm:text-sm h-8 px-2 sm:px-3'
                        >
                            Previous
                        </Button>

                        <div className='flex items-center gap-0.5 sm:gap-1'>
                            {(() => {
                                const page =
                                    table.getState().pagination.pageIndex;
                                const total = table.getPageCount();

                                const buttons: React.ReactNode[] = [];
                                const isMobile =
                                    typeof window !== "undefined" &&
                                    window.innerWidth < 640;

                                const addButton = (i: number) => {
                                    buttons.push(
                                        <Button
                                            key={i}
                                            variant={
                                                page === i
                                                    ? "default"
                                                    : "outline"
                                            }
                                            size='sm'
                                            onClick={() =>
                                                table.setPageIndex(i)
                                            }
                                            className={
                                                `cursor-pointer font-medium text-xs sm:text-sm h-8 px-1.5 sm:px-3 ` +
                                                (page === i
                                                    ? "bg-blue-600 hover:bg-blue-700 text-white"
                                                    : "")
                                            }
                                            title={`Go to page ${i + 1}`}
                                        >
                                            {i + 1}
                                        </Button>
                                    );
                                };

                                const addDots = (key: string) => {
                                    buttons.push(
                                        <span
                                            key={key}
                                            className='px-1 sm:px-2 text-gray-400 text-xs sm:text-sm select-none'
                                        >
                                            ...
                                        </span>
                                    );
                                };

                                if (isMobile) {
                                    if (total <= 3) {
                                        for (let i = 0; i < total; i++)
                                            addButton(i);
                                        return buttons;
                                    }
                                    addButton(0);
                                    if (page > 1) addDots("dots-left");
                                    const start = Math.max(1, page - 1);
                                    const end = Math.min(total - 2, page + 1);
                                    for (let i = start; i <= end; i++)
                                        addButton(i);
                                    if (page < total - 2) addDots("dots-right");
                                    addButton(total - 1);
                                    return buttons;
                                }

                                if (total <= 5) {
                                    for (let i = 0; i < total; i++)
                                        addButton(i);
                                    return buttons;
                                }
                                addButton(0);
                                if (page > 2) addDots("dots-left");
                                const start = Math.max(1, page - 1);
                                const end = Math.min(total - 2, page + 1);
                                for (let i = start; i <= end; i++) addButton(i);
                                if (page < total - 3) addDots("dots-right");
                                addButton(total - 1);
                                return buttons;
                            })()}
                        </div>

                        <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            className='cursor-pointer flex items-center gap-1 text-xs sm:text-sm h-8 px-2 sm:px-3'
                        >
                            Next
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}