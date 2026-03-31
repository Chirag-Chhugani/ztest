// components/buckets/object-table.tsx

"use client";
import React, { useMemo, useState } from "react";
import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    ColumnDef,
    flexRender,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    FolderIcon,
    FileIcon,
    MoreVertical,
    Link2,
    Download,
    Trash2,
    X,
    Pencil,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { BucketObject } from "@/hooks/use-buckets";
import type { SortingState, ColumnFiltersState } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import {
    BulkDeleteDialog,
    BulkDownloadDialog,
} from "@/components/buckets/bulk-delete-download";
import { RenameObjectDialog } from "@/components/buckets/rename-object";

export type BucketRow = BucketObject & { fileType?: string };

export type ObjectTableProps = {
    items: BucketRow[];
    prefix: string;
    searchQuery: string;
    setSearchQuery: (v: string) => void;
    fileTypeFilter: string;
    sorting: SortingState;
    columnFilters: ColumnFiltersState;
    pagination: { pageIndex: number; pageSize: number };
    actionLoading: string | null;
    onDownload: (key: string, name: string) => Promise<void>;
    onShare: (key: string, versionId?: string) => void;
    onOpenFolder: (key: string) => void;
    onOpenDeleteFolderDialog: (key: string) => void;
    onOpenDeleteFileDialog: (key: string) => void;
    onBulkDelete: (files: string[], folders: string[]) => Promise<void>;
    onBulkDownload: (
        files: Array<{ key: string; name: string }>
    ) => Promise<void>;
    onPaginationChange: (p: { pageIndex: number; pageSize: number }) => void;
    onSortingChange: (s: SortingState) => void;
    onColumnFiltersChange: (f: ColumnFiltersState) => void;
    onRename: (sourceKey: string, destinationKey: string) => Promise<void>;
};

export default function ObjectTable({
    items,
    prefix,
    searchQuery,
    setSearchQuery,
    fileTypeFilter,
    actionLoading,
    onDownload,
    onShare,
    onOpenFolder,
    onOpenDeleteFolderDialog,
    onOpenDeleteFileDialog,
    onBulkDelete,
    onBulkDownload,
    onRename,
}: ObjectTableProps) {
    const [rowSelection, setRowSelection] = useState<Record<string, boolean>>(
        {}
    );
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [bulkDownloadOpen, setBulkDownloadOpen] = useState(false);
    const [renameOpen, setRenameOpen] = useState(false);
    const [renameTarget, setRenameTarget] = useState<{
        key: string;
        name: string;
    } | null>(null);
    const [isRenaming, setIsRenaming] = useState(false);

    const extendedItems = useMemo(() => {
        return items
            .filter(item => {
                if (
                    item.isFolder === false &&
                    item.size === 0 &&
                    item.key.endsWith("/") &&
                    item.key === prefix
                ) {
                    return false;
                }
                return true;
            })
            .map(i => ({
                ...i,
                fileType: i.isFolder
                    ? "Folder"
                    : (i.name?.split(".").pop() ?? ""),
            }));
    }, [items, prefix]);

    const columns = useMemo<ColumnDef<BucketRow>[]>(
        () => [
            {
                id: "select",
                header: ({ table }) => {
                    const isAllChecked = table.getIsAllPageRowsSelected();
                    const isSomeChecked = table.getIsSomePageRowsSelected();

                    return (
                        <div className='flex items-center justify-center'>
                            <Checkbox
                                checked={isAllChecked}
                                onCheckedChange={checked => {
                                    table.toggleAllRowsSelected(!!checked);
                                }}
                                aria-label='Select all rows on this page'
                                className={cn(
                                    "cursor-pointer",
                                    isSomeChecked &&
                                        !isAllChecked &&
                                        "bg-blue-100 border-blue-400"
                                )}
                            />
                        </div>
                    );
                },
                cell: ({ row }) => (
                    <div className='flex items-center justify-center'>
                        <Checkbox
                            checked={row.getIsSelected()}
                            onCheckedChange={row.getToggleSelectedHandler()}
                            disabled={!row.getCanSelect()}
                            aria-label={`Select ${row.original.name}`}
                            className='cursor-pointer'
                        />
                    </div>
                ),
                size: 60,
                enableSorting: false,
                enableColumnFilter: false,
            },
            {
                header: () => (
                    <div className='text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                        FILE NAME
                    </div>
                ),
                accessorKey: "name",
                cell: ({ getValue, row }) => (
    <div className='flex items-center gap-2 sm:gap-3 min-w-0'>
        {row.original.isFolder ? (
            <FolderIcon className='h-4 w-4 sm:h-5 sm:w-5 text-blue-500 shrink-0' />
        ) : (
            <FileIcon className='h-4 w-4 sm:h-5 sm:w-5 text-blue-500 shrink-0' />
        )}
        <button
            onClick={e => {
                e.stopPropagation();
                if (row.original.isFolder)
                    onOpenFolder(row.original.key);
            }}
            disabled={!row.original.isFolder}
            title={String(getValue())}
            className={cn(
                "font-normal text-xs sm:text-sm text-left min-w-0 block max-w-[150px]",
                row.original.isFolder
                    ? "text-gray-900 cursor-pointer hover:text-blue-600 truncate"
                    : "text-gray-900 cursor-default"
            )}
        >
            {row.original.isFolder
    ? (() => {
        const name = String(getValue());
        const maxLen = 18;
        if (name.length <= maxLen) return `${name}/`;
        return (
            <span className="flex items-center min-w-0">
                <span className="truncate min-w-0">{name}</span>
                <span className="shrink-0">/</span>
            </span>
        );
      })()
    : (() => {
        const full = String(getValue());
        const dotIdx = full.lastIndexOf(".");
        if (dotIdx <= 0) return <span className="truncate block">{full}</span>;
        const stem = full.slice(0, dotIdx);
        const ext  = full.slice(dotIdx);
        const maxStem = 18;
        if (stem.length <= maxStem) return full;
        return (
            <span className="flex items-baseline min-w-0">
                <span className="truncate min-w-0">{stem}</span>
                <span className="shrink-0 whitespace-nowrap">{ext}</span>
            </span>
        );
      })()
}
        </button>
    </div>
),
                // size still used for th width
                size: 300,
            },
            {
                header: () => (
                    <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase -ml-5 sm:-ml-2 2xl:-ml-5'>
                        FILE TYPE
                    </div>
                ),
                accessorFn: row => (row.isFolder ? "Folder" : row.fileType),
                id: "fileType",
                cell: ({ row }) => (
                    <span className='font-normal text-xs sm:text-sm text-gray-700'>
                        {row.original.isFolder
                            ? "Folder"
                            : row.original.fileType || "-"}
                    </span>
                ),
                size: 120,
            },
            {
                header: () => (
                    <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                        SIZE
                    </div>
                ),
                accessorKey: "size",
                cell: ({ getValue, row }) => {
                    if (row.original.isFolder)
                        return (
                            <span className='font-normal text-xs sm:text-sm text-gray-600'>
                                -
                            </span>
                        );
                    const size = Number(getValue());
                    if (!size)
                        return (
                            <span className='font-normal text-xs sm:text-sm text-gray-600'>
                                0 B
                            </span>
                        );
                    if (size < 1024)
                        return (
                            <span className='font-normal text-xs sm:text-sm text-gray-600'>
                                {size} B
                            </span>
                        );
                    if (size < 1024 * 1024)
                        return (
                            <span className='font-normal text-xs sm:text-sm text-gray-600'>
                                {(size / 1024).toFixed(1)} KB
                            </span>
                        );
                    return (
                        <span className='font-normal text-xs sm:text-sm text-gray-600'>
                            {(size / (1024 * 1024)).toFixed(2)} MB
                        </span>
                    );
                },
                size: 110,
            },
            {
                header: () => (
                    <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                        LAST UPDATED
                    </div>
                ),
                accessorKey: "lastModified",
                cell: ({ getValue, row }) => {
                    if (row.original.isFolder)
                        return (
                            <span className='font-normal text-xs sm:text-sm text-gray-600'>
                                N/A
                            </span>
                        );
                    const v = getValue() as string;
                    const d = v ? new Date(v) : null;
                    return (
                        <span className='font-normal text-xs sm:text-sm text-gray-600'>
                            {d ? d.toLocaleString("en-IN") : "-"}
                        </span>
                    );
                },
                size: 190,
            },
            {
                id: "actions",
                header: () => (
                    <div className='flex justify-center '>
                        <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                            ACTIONS
                        </div>
                    </div>
                ),
                enableSorting: false,
                enableColumnFilter: false,
                cell: ({ row }) => (
                    <div className='flex items-center justify-center'>
                        {row.original.isFolder ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant='ghost'
                                        size='sm'
                                        className='cursor-pointer h-8 w-8 p-0'
                                        onClick={e => e.stopPropagation()}
                                        aria-label={`Actions for folder ${row.original.name}`}
                                    >
                                        <MoreVertical className='h-4 w-4 text-gray-600' />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align='end'
                                    className='w-40 sm:w-48'
                                >
                                    <DropdownMenuItem
                                        onClick={e => {
                                            e.stopPropagation();
                                            onOpenDeleteFolderDialog(
                                                row.original.key
                                            );
                                        }}
                                        className='flex items-center gap-2 cursor-pointer text-red-600 text-sm hover:text-red-700 focus:text-red-700'
                                    >
                                        <Trash2 className='h-4 w-4 text-red-600 group-hover:text-red-700' />
                                        <span>Delete</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant='ghost'
                                        size='sm'
                                        className='cursor-pointer h-8 w-8 p-0'
                                        onClick={e => e.stopPropagation()}
                                        aria-label={`Actions for file ${row.original.name}`}
                                    >
                                        <MoreVertical className='h-4 w-4 text-gray-600' />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                    align='end'
                                    className='w-40 sm:w-48'
                                >
                                    <DropdownMenuItem
                                        onClick={e => {
                                            e.stopPropagation();
                                            onShare(row.original.key);
                                        }}
                                        className='flex items-center gap-2 cursor-pointer text-sm'
                                    >
                                        <Link2 className='h-4 w-4 text-green-600' />
                                        <span className="text-green-600">Share</span>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                        onClick={async e => {
                                            e.stopPropagation();
                                            await onDownload(
                                                row.original.key,
                                                row.original.name
                                            );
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

                                    <DropdownMenuItem
                                        onClick={e => {
                                            e.stopPropagation();
                                            setRenameTarget({
                                                key: row.original.key,
                                                name: row.original.name,
                                            });
                                            setRenameOpen(true);
                                        }}
                                        className='flex items-center gap-2 cursor-pointer text-sm'
                                    >
                                        <Pencil className='h-4 w-4 text-blue-600' />
                                        <span className="text-blue-600">Rename</span>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                        onClick={e => {
                                            e.stopPropagation();
                                            onOpenDeleteFileDialog(
                                                row.original.key
                                            );
                                        }}
                                        className='flex items-center gap-2 cursor-pointer text-red-600 text-sm hover:text-red-700 focus:text-red-700'
                                    >
                                        <Trash2 className='h-4 w-4 text-red-600 group-hover:text-red-700' />
                                        <span>Delete</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}
                    </div>
                ),
                size: 100,
            },
        ],
        [
            onOpenFolder,
            onOpenDeleteFolderDialog,
            onOpenDeleteFileDialog,
            onDownload,
            onShare,
            actionLoading,
        ]
    );

    const table = useReactTable({
        data: extendedItems,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        state: {
            globalFilter: searchQuery,
            rowSelection,
        },
        enableRowSelection: true,
        onRowSelectionChange: setRowSelection,
        onGlobalFilterChange: setSearchQuery,
    });

    // Get selected rows
    const selectedRows = table.getSelectedRowModel().rows;
    const selectedCount = selectedRows.length;
    const selectedItems = selectedRows.map(row => row.original);

    // Separate files and folders
    const selectedFiles = selectedItems.filter(item => !item.isFolder);
    const selectedFolders = selectedItems.filter(item => item.isFolder);

    return (
        <div className='rounded-lg bg-white mb-6 sm:mb-10 flex flex-col justify-between min-h-[500px] sm:min-h-[632px] shadow-sm border border-gray-200'>
            {/* Bulk Action Toolbar */}
            {selectedCount > 0 && (
                <div className='rounded-lg bg-blue-50 border-b border-blue-200 px-4 sm:px-8 py-3 sm:py-4 flex items-center justify-between'>
                    {/* LEFT SIDE: Selected info */}
                    <div className='flex items-center gap-2 sm:gap-3'>
                        <span className='text-sm sm:text-base font-medium text-blue-900'>
                            {selectedCount} item{selectedCount !== 1 ? "s" : ""}{" "}
                            selected
                        </span>

                        {selectedFiles.length > 0 &&
                            selectedFolders.length > 0 && (
                                <span className='text-xs sm:text-sm text-blue-700'>
                                    ({selectedFiles.length} file
                                    {selectedFiles.length !== 1 ? "s" : ""},
                                    {selectedFolders.length} folder
                                    {selectedFolders.length !== 1 ? "s" : ""})
                                </span>
                            )}
                    </div>

                    {/* RIGHT SIDE: ICON BUTTONS */}
                    <div className='flex items-center gap-1 sm:gap-1.5'>
                        {/* Download (only if selected files exist) */}
                        {selectedFiles.length > 0 && (
                            <Button
                                variant='outline'
                                size='sm'
                                className='
                                    cursor-pointer h-8 w-8 p-0 border-0 bg-transparent rounded-md
                                    text-amber-600 hover:text-amber-600
                                '
                                onClick={() => setBulkDownloadOpen(true)}
                            >
                                <Download className='h-4 w-4' />
                            </Button>
                        )}

                        {/* Delete (for files + folders) */}
                        <Button
                            variant='outline'
                            size='sm'
                            className='
                            cursor-pointer h-8 w-8 p-0 border-0 bg-transparent rounded-md
                            text-red-600 hover:text-red-600
                           '
                            onClick={() => setBulkDeleteOpen(true)}
                        >
                            <Trash2 className='h-4 w-4' />
                        </Button>

                        {/* Clear Selection */}
                        <Button
                            variant='outline'
                            size='sm'
                            onClick={() => setRowSelection({})}
                            className='
                                    cursor-pointer h-8 w-8 p-0 border-0 bg-transparent rounded-md
                                    text-blue-600 hover:text-blue-600
                                '
                        >
                            <X className='h-4 w-4' />
                        </Button>
                    </div>
                </div>
            )}

            {renameTarget && (
                <RenameObjectDialog
                    open={renameOpen}
                    onOpenChange={setRenameOpen}
                    originalName={renameTarget.name}
                    isRenaming={isRenaming}
                    onConfirm={async newName => {
                        const basePath = renameTarget.key.substring(
                            0,
                            renameTarget.key.lastIndexOf("/") + 1
                        );

                        const destinationKey = `${basePath}${newName}`;

                        try {
                            setIsRenaming(true);
                            await onRename(renameTarget.key, destinationKey);
                            setRenameOpen(false);
                            setRenameTarget(null);
                        } catch {
                            alert("Failed to rename file");
                        } finally {
                            setIsRenaming(false);
                        }
                    }}
                />
            )}

            {/* Scrollable table content */}
            <div className='overflow-x-auto flex-grow rounded-t-lg'>
                <table className='w-full border-collapse min-w-[800px]'>
                    <thead className='bg-gray-50 border-b border-gray-100'>
                        {table.getHeaderGroups().map(hg => (
                            <tr key={hg.id}>
                                {hg.headers.map(h => (
                                    <th
                                        key={h.id}
                                        style={{ width: h.getSize() }}
                                        className='py-3 sm:py-4 px-2 sm:px-4 text-left first:pl-4 sm:first:pl-6 font-semibold text-gray-600 uppercase text-xs tracking-wider'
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
                                    className={cn(
                                        "hover:bg-gray-50 transition-colors",
                                        row.getIsSelected() && "bg-blue-50"
                                    )}
                                >
                                    {row.getVisibleCells().map(cell => (
                                        <td
                                            key={cell.id}
                                            style={{
                                                width: cell.column.columnDef
                                                    .size,
                                            }}
                                            className='py-2 sm:py-3 px-2 sm:px-4 first:pl-4 sm:first:pl-6'
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : searchQuery.trim() !== "" ||
                          fileTypeFilter !== "All Types" ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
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
                                                setSearchQuery("");
                                                if (
                                                    fileTypeFilter !==
                                                    "All Types"
                                                ) {
                                                    const evt = new CustomEvent(
                                                        "reset-file-filter"
                                                    );
                                                    window.dispatchEvent(evt);
                                                }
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
                                    colSpan={columns.length}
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

            {/* Responsive Pagination */}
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
                                objects
                            </>
                        ) : (
                            "No objects to display"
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

            {/* Bulk Delete Dialog */}
            <BulkDeleteDialog
                open={bulkDeleteOpen}
                onOpenChange={setBulkDeleteOpen}
                selectedCount={selectedCount}
                fileCount={selectedFiles.length}
                folderCount={selectedFolders.length}
                onConfirm={() => {
                    setBulkDeleteOpen(false);

                    onBulkDelete(
                        selectedFiles.map(f => f.key),
                        selectedFolders.map(f => f.key)
                    ).then(() => {
                        setRowSelection({});
                    });
                }}
                isDeleting={false}
            />

            {/* Bulk Download Dialog */}
            <BulkDownloadDialog
                open={bulkDownloadOpen}
                onOpenChange={setBulkDownloadOpen}
                selectedCount={selectedFiles.length}
                fileCount={selectedFiles.length}
                onConfirm={() => {
                    setBulkDownloadOpen(false);

                    onBulkDownload(
                        selectedFiles.map(f => ({
                            key: f.key,
                            name: f.name,
                        }))
                    ).then(() => {
                        setRowSelection({});
                    });
                }}
                isDownloading={false}
            />
        </div>
    );
}
