"use client";

import React, {
    useState,
    useMemo,
    useCallback,
    useRef,
    useEffect,
} from "react";
import { useRouter } from "next/navigation";
import { useBuckets } from "@/hooks/use-buckets";
import {
    useReactTable,
    getCoreRowModel,
    getPaginationRowModel,
    getFilteredRowModel,
    getSortedRowModel,
    flexRender,
    ColumnDef,
    SortingState,
    ColumnFiltersState,
} from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import {
    Database,
    Trash2,
    Tag,
    Settings,
    ChevronLeft,
    ChevronRight,
    Search,
    ChevronDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import CreateBucket from "@/components/buckets/create-bucket";
import { Skeleton } from "@/components/ui/skeleton";
import ManageBucketTags from "@/components/buckets/manage-bucket-tags";
import { useUserAccess } from "@/hooks/use-account-status";
import DeleteBucketDialog from "@/components/buckets/delete-bucket";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Bucket } from "@/types/bucket";

type BucketForTable = Bucket;

interface BucketsTableProps {
    userId: string;
    userPrefix: string;
    regions: string[];
}

type SortByOption =
    | "Sort"
    | "Name (A-Z)"
    | "Name (Z-A)"
    | "Date (Newest)"
    | "Date (Oldest)"
    | "Size (Largest)"
    | "Size (Smallest)";

type RegionFilterOption = "All" | "Indore" | "Mumbai";

const REGION_LABELS: Record<string, string> = {
    idr01: "Indore",
    bom01: "Mumbai",
};

const REGION_CODE_MAP: Record<string, string> = {
    Indore: "idr01",
    Mumbai: "bom01",
};

const SORT_OPTIONS: readonly SortByOption[] = [
    "Sort",
    "Name (A-Z)",
    "Name (Z-A)",
    "Date (Newest)",
    "Date (Oldest)",
    "Size (Largest)",
    "Size (Smallest)",
] as const;

const FILTER_OPTIONS: readonly RegionFilterOption[] = [
    "All",
    "Indore",
] as const;

const PAGE_SIZE = 5;

const getSizeInBytes = (size: string | undefined): number => {
    if (!size) return 0;

    const match = size.match(/[\d.]+/);
    if (!match) return 0;

    const value = parseFloat(match[0]);
    if (isNaN(value)) return 0;

    const unit = size.toUpperCase();

    if (unit.includes("TB")) return value * 1024 * 1024 * 1024 * 1024;
    if (unit.includes("GB")) return value * 1024 * 1024 * 1024;
    if (unit.includes("MB")) return value * 1024 * 1024;
    if (unit.includes("KB")) return value * 1024;

    return value;
};

export default function BucketsTable({
    userId,
    userPrefix,
    regions,
}: BucketsTableProps) {
    const router = useRouter();


    const { allowedRegions } = useUserAccess();
    const {
        data: buckets = [],
        isLoading,
        isFetching,
        error,
        refetch,
        isSuspended, 
    } = useBuckets(userId, regions);

    // Local state for refresh synchronization
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [createOpen, setCreateOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [bucketToDelete, setBucketToDelete] = useState<{
        name: string;
        region: string;
        objectCount: number;
    } | null>(null);

    // React Table state
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [globalFilter, setGlobalFilter] = useState("");

    const [tagsDialogOpen, setTagsDialogOpen] = useState(false);
    const [selectedBucket, setSelectedBucket] = useState<{
        name: string;
        region: string;
    } | null>(null);

    // Create bucket event listener
    useEffect(() => {
        const handler = () => setCreateOpen(true);
        window.addEventListener("open-create-bucket", handler);
        return () => window.removeEventListener("open-create-bucket", handler);
    }, []);

    // Refetch buckets with synchronized loading state
    useEffect(() => {
        const handler = async () => {
            if (isRefreshing) {
                return;
            }

            setIsRefreshing(true);
            await refetch();
            // Keep loading state for minimum duration to match animation
            setTimeout(() => {
                setIsRefreshing(false);
            }, 600); // Adjust to match your refresh animation duration
        };
        window.addEventListener("refetch-buckets", handler);
        return () => window.removeEventListener("refetch-buckets", handler);
    }, [refetch]);

    // Delete Dialog handlers
    const openDelete = useCallback(
        (name: string, region: string, objectCount: number) => {
            setBucketToDelete({ name, region, objectCount });
            setDeleteDialogOpen(true);
        },
        []
    );

    const handleTagsBucket = useCallback((name: string, region: string) => {
        setSelectedBucket({ name, region });
        setTagsDialogOpen(true);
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

    const columns = useMemo<ColumnDef<BucketForTable>[]>(
        () => [
            {
                id: "name",
                header: () => (
                    <div className='text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase pl-1 sm:pl-2'>
                        BUCKET NAME
                    </div>
                ),
                accessorKey: "name",
                cell: ({ getValue, row }) => {
                    const name = getValue() as string;
                    const { region } = row.original;

                    // Generate consistent color for each bucket
                    const colors = [
                        "text-blue-600",
                        "text-purple-600",
                        "text-green-600",
                        "text-orange-600",
                        "text-pink-600",
                        "text-indigo-600",
                        "text-teal-600",
                        "text-red-600",
                        "text-cyan-600",
                        "text-amber-600",
                    ];

                    const colorIndex =
                        name
                            .split("")
                            .reduce(
                                (acc, char) => acc + char.charCodeAt(0),
                                0
                            ) % colors.length;
                    const iconColor = colors[colorIndex];

                    return (
                        <button
                            className='cursor-pointer flex items-center justify-start gap-1 sm:gap-2 hover:text-blue-600 pl-1 sm:pl-2'
                            onClick={() =>
                                router.push(
                                    `/buckets/${encodeURIComponent(name)}/${encodeURIComponent(region)}`
                                )
                            }
                        >
                            <Database
                                className={`h-4 w-4 sm:h-5 sm:w-5 ${iconColor} flex-shrink-0`}
                            />
                            <span className='font-semibold text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'>
                                {name}
                            </span>
                        </button>
                    );
                },
                enableGlobalFilter: true,
                enableSorting: true,
                sortingFn: "alphanumeric",
                size: 200,
            },
            {
                id: "versioning",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                        VERSIONING
                    </div>
                ),
                accessorFn: row => row.stats?.versioning,
                cell: ({ getValue }) => {
                    const raw = getValue() as string | undefined;

                    // Handle null/undefined stats
                    if (!raw) {
                        return (
                            <div className='flex items-center justify-center'>
                                <span className='text-sm sm:text-base font-semibold text-gray-400'>
                                    -
                                </span>
                            </div>
                        );
                    }

                    const normalizedValue = raw.toLowerCase();

                    // Normalize backend → UI
                    let label: "Enabled" | "Disabled" | "Turned Off";

                    if (normalizedValue === "enabled") {
                        label = "Enabled";
                    } else if (normalizedValue === "disabled") {
                        label = "Disabled"; // never enabled
                    } else if (
                        normalizedValue === "suspended" ||
                        normalizedValue === "turned off"
                    ) {
                        label = "Turned Off"; // user explicitly turned it off
                    } else {
                        label = "Disabled"; // safe fallback
                    }

                    const colorClass =
                        label === "Enabled"
                            ? "text-green-600/90"
                            : label === "Turned Off"
                              ? "text-orange-600/90"
                              : "text-red-600/90";

                    return (
                        <div className='flex items-center justify-center'>
                            <span
                                className={`text-sm sm:text-base font-semibold ${colorClass}`}
                            >
                                {label}
                            </span>
                        </div>
                    );
                },
                enableGlobalFilter: false,
                enableSorting: true,
                sortingFn: "alphanumeric",
                size: 120,
            },

            {
                id: "objectCount",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                        OBJECTS
                    </div>
                ),
                accessorFn: row => row.stats?.objectCount,
                cell: ({ getValue }) => {
                    const value = getValue() as number | undefined;
                    return (
                        <span className='text-sm sm:text-base text-gray-600'>
                            {value !== undefined ? value : "-"}
                        </span>
                    );
                },
                enableGlobalFilter: false,
                enableSorting: true,
                sortingFn: "basic",
                size: 100,
            },
            {
                id: "bucketRegion", // Changed from "region" to avoid duplicate keys
                header: () => (
                    <div className='text-sm sm:text-base font-semibold text-[#23272E] uppercase tracking-normal leading-none'>
                        REGION
                    </div>
                ),
                accessorKey: "region",
                cell: ({ getValue }) => {
                    const code = getValue() as string;
                    return (
                        <span className='text-sm sm:text-base text-gray-600'>
                            {REGION_LABELS[code] ?? code}
                        </span>
                    );
                },
                enableGlobalFilter: false,
                enableSorting: true,
                filterFn: "equals",
                size: 120,
            },
            {
                id: "size",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold text-[#23272E] uppercase tracking-normal whitespace-nowrap'>
                        SIZE
                    </div>
                ),
                accessorFn: row => row.stats?.size,
                cell: ({ getValue }) => {
                    const value = getValue() as string | undefined;
                    return (
                        <span className='text-sm sm:text-base text-gray-600'>
                            {value || "-"}
                        </span>
                    );
                },
                enableGlobalFilter: false,
                enableSorting: true,
                sortingFn: (rowA, rowB, columnId) => {
                    const sizeA = getSizeInBytes(rowA.getValue(columnId));
                    const sizeB = getSizeInBytes(rowB.getValue(columnId));
                    return sizeA > sizeB ? 1 : sizeA < sizeB ? -1 : 0;
                },
                size: 100,
            },
            {
                id: "publicAccess",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold text-[#23272E] uppercase tracking-normal leading-none'>
                        PUBLIC ACCESS
                    </div>
                ),
                accessorKey: "publicAccess",
                cell: ({ getValue }) => (
                    <span className='text-sm sm:text-base text-gray-600'>
                        {getValue<string>()}
                    </span>
                ),
                enableGlobalFilter: false,
                enableSorting: true,
                size: 130,
            },
            {
                id: "creationDate",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold text-[#23272E] uppercase tracking-normal leading-none'>
                        CREATION DATE
                    </div>
                ),
                accessorKey: "creationDate",
                cell: ({ getValue }) => {
                    const d = new Date(getValue() as string);
                    return (
                        <span className='text-sm sm:text-base text-gray-600'>
                            <span className='hidden md:inline'>
                                {d.toLocaleDateString("en-GB")}{" "}
                                {d.toLocaleTimeString("en-GB")}
                            </span>
                            <span className='md:hidden'>
                                {d.toLocaleDateString("en-GB")}
                            </span>
                        </span>
                    );
                },
                enableGlobalFilter: false,
                enableSorting: true,
                sortingFn: "datetime",
                size: 180,
            },
            {
                id: "actions",
                header: () => (
                    <div className='text-sm sm:text-base font-semibold uppercase text-[#23272E] tracking-normal leading-none'>
                        ACTIONS
                    </div>
                ),
                cell: ({ row }) => {
                    const { name, region, stats } = row.original;
                    const objectCount = stats?.objectCount ?? 0;
                    return (
                        <div className='flex justify-center gap-1 -space-x-3.5'>
                            <Button
                                variant='ghost'
                                size='icon'
                                className='cursor-pointer h-7 w-7 sm:h-8 sm:w-8 p-0 text-gray-600 hover:text-gray-700 hover:bg-transparent'
                                onClick={() => handleTagsBucket(name, region)}
                                title='Manage Tags'
                            >
                                <Tag className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                            </Button>
                            <Button
                                variant='ghost'
                                size='icon'
                                className='cursor-pointer h-7 w-7 sm:h-8 sm:w-8 p-0 text-gray-600 hover:text-gray-700 hover:bg-transparent'
                                onClick={() =>
                                    router.push(
                                        `/buckets/${encodeURIComponent(name)}/${encodeURIComponent(region)}/settings`
                                    )
                                }
                                title='Bucket Settings'
                            >
                                <Settings className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                            </Button>
                            <Button
                                variant='ghost'
                                size='icon'
                                className='cursor-pointer h-7 w-7 sm:h-8 sm:w-8 p-0 text-red-600 hover:text-red-700 hover:bg-transparent'
                                onClick={e => {
                                    e.stopPropagation();
                                    openDelete(name, region, objectCount);
                                }}
                                title='Delete Bucket'
                            >
                                <Trash2 className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                            </Button>
                        </div>
                    );
                },
                enableSorting: false,
                enableGlobalFilter: false,
                size: 140,
            },
        ],
        [router, openDelete, handleTagsBucket]
    );

    // React Table instance
    const table = useReactTable({
        data: buckets as BucketForTable[],
        columns,
        state: {
            sorting,
            columnFilters,
            globalFilter,
        },
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        onGlobalFilterChange: setGlobalFilter,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        globalFilterFn: "includesString",
        initialState: {
            pagination: { pageSize: PAGE_SIZE },
        },
    });

    // Helper functions
    const currentRegionFilter = useMemo(() => {
        const regionFilter = columnFilters.find(
            filter => filter.id === "region"
        );
        if (!regionFilter) return "All";
        const regionCode = regionFilter.value as string;
        return (
            Object.entries(REGION_CODE_MAP).find(
                ([, code]) => code === regionCode
            )?.[0] || "All"
        );
    }, [columnFilters]);

    const currentSortOption = useMemo((): SortByOption => {
        if (sorting.length === 0) return "Sort";

        const sort = sorting[0];
        switch (sort.id) {
            case "name":
                return sort.desc ? "Name (Z-A)" : "Name (A-Z)";
            case "creationDate":
                return sort.desc ? "Date (Newest)" : "Date (Oldest)";
            case "size":
                return sort.desc ? "Size (Largest)" : "Size (Smallest)";
            default:
                return "Sort";
        }
    }, [sorting]);

    const handleRegionFilterChange = useCallback(
        (value: RegionFilterOption) => {
            if (value === "All") {
                setColumnFilters(prev =>
                    prev.filter(filter => filter.id !== "region")
                );
            } else {
                const regionCode = REGION_CODE_MAP[value];
                setColumnFilters(prev => [
                    ...prev.filter(filter => filter.id !== "region"),
                    { id: "region", value: regionCode },
                ]);
            }
        },
        []
    );

    const handleSortChange = useCallback((value: SortByOption) => {
        switch (value) {
            case "Sort":
                setSorting([]);
                break;
            case "Name (A-Z)":
                setSorting([{ id: "name", desc: false }]);
                break;
            case "Name (Z-A)":
                setSorting([{ id: "name", desc: true }]);
                break;
            case "Date (Newest)":
                setSorting([{ id: "creationDate", desc: true }]);
                break;
            case "Date (Oldest)":
                setSorting([{ id: "creationDate", desc: false }]);
                break;
            case "Size (Largest)":
                setSorting([{ id: "size", desc: true }]);
                break;
            case "Size (Smallest)":
                setSorting([{ id: "size", desc: false }]);
                break;
        }
    }, []);

    if (isLoading || isRefreshing || (isFetching && buckets.length === 0)) {
        return (
            <div className='space-y-0 font-montserrat'>
                <div className='bg-white rounded-t-lg border border-gray-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col'>
                    {/* Header */}
                    <div className='px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 bg-white gap-3 sm:gap-0'>
                        <Skeleton className='h-7 sm:h-8 w-40 sm:w-48' />
                        <Skeleton className='h-5 sm:h-6 w-32 sm:w-40' />
                    </div>

                    {/* Search / Filter / Sort */}
                    <div className='px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 bg-white border-b border-gray-200'>
                        <div className='flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:gap-4'>
                            <div className='relative flex-1 min-w-0 max-w-full sm:max-w-md'>
                                <Skeleton className='h-9 sm:h-10 w-full' />
                            </div>
                            <div className='flex flex-wrap items-center gap-2 sm:gap-3 lg:gap-4'>
                                <div className='flex items-center gap-1 sm:gap-2'>
                                    <Skeleton className='h-3 w-10' />
                                    <Skeleton className='h-8 sm:h-9 w-16 sm:w-[70px]' />
                                </div>
                                <div className='flex items-center gap-1 sm:gap-2'>
                                    <Skeleton className='h-3 w-8' />
                                    <Skeleton className='h-8 sm:h-9 w-24 sm:w-[130px]' />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Table Skeleton */}
                    <div className='overflow-x-auto flex-1 border-b border-gray-200'>
                        <table className='w-full'>
                            <thead className='bg-gray-50 border-b border-gray-200'>
                                <tr>
                                    {Array.from({ length: 8 }).map((_, i) => (
                                        <th
                                            key={i}
                                            className='py-3 sm:py-4 md:py-5 px-2 sm:px-3 md:px-4 text-center'
                                        >
                                            <Skeleton className='h-3 sm:h-4 w-16 sm:w-20 mx-auto' />
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className='bg-white divide-y divide-gray-200'>
                                {Array.from({ length: 5 }).map((_, rowIdx) => (
                                    <tr
                                        key={rowIdx}
                                        className='border-b border-gray-200'
                                    >
                                        {Array.from({ length: 8 }).map(
                                            (_, colIdx) => (
                                                <td
                                                    key={colIdx}
                                                    className='py-4 sm:py-5 md:py-6 px-2 sm:px-3 md:px-4 text-center'
                                                >
                                                    <Skeleton
                                                        className={`h-3 sm:h-4 mx-auto ${
                                                            colIdx === 0
                                                                ? "w-5"
                                                                : colIdx === 1
                                                                  ? "w-24 sm:w-32"
                                                                  : colIdx === 7
                                                                    ? "w-16 sm:w-20"
                                                                    : "w-16 sm:w-20"
                                                        }`}
                                                    />
                                                </td>
                                            )
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination Skeleton */}
                    <div className='flex flex-col sm:flex-row items-center justify-between bg-white rounded-b-lg border-t border-gray-200 px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5 gap-3 sm:gap-0'>
                        <Skeleton className='h-4 sm:h-5 w-40 sm:w-48' />
                        <div className='flex items-center gap-2'>
                            <Skeleton className='h-8 sm:h-9 w-20 sm:w-24' />
                            <div className='flex items-center gap-1'>
                                {Array.from({ length: 3 }).map((_, i) => (
                                    <Skeleton
                                        key={i}
                                        className='h-8 sm:h-9 w-8 sm:w-10'
                                    />
                                ))}
                            </div>
                            <Skeleton className='h-8 sm:h-9 w-20 sm:w-24' />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Suspended State - Add this check before rendering the main table
    if (isSuspended) {
        return (
            <div className='space-y-0 font-montserrat'>
                <div className='bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col'>
                    {/* Header */}
                    <div className='px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 bg-white gap-2 sm:gap-0 md:ml-[-10px] md:-ml-2.5'>
                        <h2 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                            Bucket List
                        </h2>
                    </div>

                    {/* Suspended Message */}
                    <div className='flex-1 flex items-center justify-center p-12'>
                        <div className='text-center max-w-sm mx-auto'>
                            <div className='h-20 w-20 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-4'>
                                <Database className='h-10 w-10 text-blue-500' />
                            </div>
                            <h3 className='text-lg font-semibold text-gray-700 mb-2'>
                                Your account is inactive
                            </h3>
                            <p>
                                Please complete the payment process to activate
                                your account and access your buckets.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Error State
    if (error) {
        // Don't show error UI for session issues - the modal will handle it
        if (isSessionError(error)) {
            return (
                <div className='p-6 sm:p-8 md:p-10 text-center'>
                    <p className='text-gray-600 text-lg font-medium'>
                        No valid session
                    </p>
                </div>
            );
        }

        // Show error UI only for real errors
        return (
            <div className='p-6 sm:p-8 md:p-10 text-center'>
                <p className='mb-4 text-red-600 text-sm sm:text-base'>
                    {error instanceof Error
                        ? error.message
                        : "An error occurred"}
                </p>
                <Button onClick={() => refetch()}>Retry</Button>
            </div>
        );
    }

    

    const pageCount = table.getPageCount();
    const currentPage = table.getState().pagination.pageIndex + 1;
    const filteredCount = table.getFilteredRowModel().rows.length;

    return (
        <div className='space-y-0 font-montserrat'>
            {/* Header and Table Container */}
            <div
                className={`bg-white ${filteredCount > 0 ? "rounded-t-lg border-b-0" : "rounded-lg"} border border-gray-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col`}
            >
                {/* Header */}
                <div className='px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 bg-white gap-2 sm:gap-0 md:ml-[-10px] md:-ml-2.5'>
                    <h2 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                        Bucket List
                    </h2>
                    <div className='text-sm sm:text-base font-medium text-gray-600'>
                        {buckets.length} buckets
                    </div>
                </div>

                {/* Search, Filter, and Sort Bar */}
                <div className='py-3 sm:py-4 bg-white border-b border-gray-200'>
                    <div className='px-3 sm:px-4 md:px-6 lg:px-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:gap-4'>
                        {/* Search Input */}
                        <div className='relative flex-1 min-w-0 max-w-full sm:max-w-md md:-ml-3 md:ml-0 lg:-ml-3'>
                            <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-3.5 sm:h-4 w-3.5 sm:w-4 text-gray-400' />
                            <Input
                                type='text'
                                placeholder='Search buckets...'
                                value={globalFilter}
                                onChange={e => setGlobalFilter(e.target.value)}
                                disabled={isSuspended}
                                className='pl-9 sm:pl-10 h-9 sm:h-10 text-sm'
                            />
                        </div>
                        {/* Filter and Sort Dropdowns */}
                        <div className='flex flex-wrap items-center gap-2 sm:gap-3 lg:gap-4'>
                            {/* Filter */}
                            <div className='flex items-center gap-1 sm:gap-2'>
                                <span className='text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap'>
                                    Filter :
                                </span>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant='outline'
                                            size='sm'
                                            disabled={isSuspended}
                                            className='cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                                        >
                                            {currentRegionFilter}
                                            <ChevronDown className='ml-2 h-4 w-4' />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align='start'>
                                        {FILTER_OPTIONS.map(option => (
                                            <DropdownMenuItem
                                                className='cursor-pointer'
                                                key={option}
                                                disabled={isSuspended}
                                                onClick={() =>
                                                    !isSuspended &&
                                                    handleRegionFilterChange(
                                                        option
                                                    )
                                                }
                                            >
                                                {option}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            {/* Sort */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        variant='outline'
                                        size='sm'
                                        disabled={isSuspended}
                                        className='cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'
                                    >
                                        {currentSortOption}
                                        <ChevronDown className='ml-2 h-4 w-4' />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align='start'>
                                    {SORT_OPTIONS.map(option => (
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            key={option}
                                            disabled={isSuspended}
                                            onClick={() =>
                                                !isSuspended &&
                                                handleSortChange(option)
                                            }
                                        >
                                            {option}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div
                    className={`overflow-x-auto flex-1 ${filteredCount > 0 ? "border-b border-gray-200" : ""}`}
                >
                    <table className='w-full'>
                        <thead className='bg-gray-50 border-b border-gray-200'>
                            {table.getHeaderGroups().map(hg => (
                                <tr key={hg.id}>
                                    {hg.headers.map(h => (
                                        <th
                                            key={h.id}
                                            style={{ width: h.getSize() }}
                                            className='py-3 sm:py-4 md:py-5 px-2 sm:px-3 md:px-4 text-center text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider'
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
                        <tbody className='bg-white divide-y divide-gray-200'>
                            {filteredCount > 0 ? (
                                table.getRowModel().rows.map(row => (
                                    <tr
                                        key={row.id}
                                        className='hover:bg-gray-50/70 transition-colors'
                                    >
                                        {row.getVisibleCells().map(cell => (
                                            <td
                                                key={cell.id}
                                                style={{
                                                    width: cell.column.columnDef
                                                        .size,
                                                }}
                                                className='py-4 sm:py-5 md:py-6 px-2 sm:px-3 md:px-4 text-center text-xs sm:text-sm md:text-base font-medium text-gray-900'
                                            >
                                                {flexRender(
                                                    cell.column.columnDef.cell,
                                                    cell.getContext()
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className='pt-8 sm:pt-12 md:pt-20 py-12 sm:py-16 md:py-20 text-center px-3 sm:px-4'
                                    >
                                        <div className='flex flex-col items-center justify-center mt-16 sm:mt-14 md:mt-8'>
                                            <div className='relative mb-3 sm:mb-4'>
                                                <div className='h-20 w-20 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-2'>
                                                    <Database className='h-12 w-12 text-blue-500' />
                                                </div>
                                            </div>

                                            <p className='text-base sm:text-lg font-semibold text-gray-700 mb-1'>
                                                {buckets.length === 0
                                                    ? "Create your first bucket!"
                                                    : "No buckets found in this region"}
                                            </p>
                                            <p className='text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 max-w-xs sm:max-w-sm'>
                                                {buckets.length === 0
                                                    ? "You don't have any buckets yet."
                                                    : `You don't have any buckets yet for this region ${
                                                          currentRegionFilter !==
                                                          "All"
                                                              ? `"${currentRegionFilter}"`
                                                              : "selected"
                                                      }.`}
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination */}
            {filteredCount > 0 && buckets.length > 0 && (
                <div
                    className={`flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-0 bg-white rounded-b-lg border border-gray-200 px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5`}
                >
                    <div className='text-xs sm:text-sm font-medium text-gray-600 order-2 sm:order-1'>
                        Showing{" "}
                        {table.getRowModel().rows.length > 0
                            ? table.getState().pagination.pageIndex *
                                  PAGE_SIZE +
                              1
                            : 0}
                        –
                        {Math.min(
                            (table.getState().pagination.pageIndex + 1) *
                                PAGE_SIZE,
                            filteredCount
                        )}{" "}
                        of {filteredCount} buckets
                    </div>

                    <div className='flex items-center gap-1 sm:gap-2 order-1 sm:order-2'>
                        <Button
                            variant='outline'
                            size='sm'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            className='cursor-pointer flex items-center gap-0.5 sm:gap-1 text-xs sm:text-sm h-8 sm:h-9'
                        >
                            <ChevronLeft className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                            <span className='hidden sm:inline'>Previous</span>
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
                                                `cursor-pointer font-medium text-xs sm:text-sm h-8 sm:h-9 w-8 sm:w-10 ` +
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
                            className='cursor-pointer flex items-center gap-0.5 sm:gap-1 text-xs sm:text-sm h-8 sm:h-9'
                        >
                            <span className='hidden sm:inline'>Next</span>
                            <ChevronRight className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                        </Button>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            {bucketToDelete && (
                <DeleteBucketDialog
                    bucketName={bucketToDelete.name}
                    region={bucketToDelete.region}
                    userId={userId}
                    objectCount={bucketToDelete.objectCount}
                    open={deleteDialogOpen}
                    onOpenChange={setDeleteDialogOpen}
                    onSuccess={() => {
                        refetch();
                        setBucketToDelete(null);
                    }}
                    redirectOnSuccess={false}
                />
            )}

            {/* Manage Tags */}
            {selectedBucket && (
                <ManageBucketTags
                    open={tagsDialogOpen}
                    onOpenChange={setTagsDialogOpen}
                    userId={userId}
                    bucketName={selectedBucket.name}
                    region={selectedBucket.region}
                />
            )}

            {/* Create Bucket */}
            <CreateBucket
                open={createOpen}
                onOpenChange={setCreateOpen}
                userId={userId}
                userPrefix={userPrefix}
                regions={regions}
                allowedRegions={allowedRegions}
                accountStatus={isSuspended ? "suspended" : "active"}
            />
        </div>
    );
}
