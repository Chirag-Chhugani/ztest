"use client";

import { useState, useEffect } from "react";
import { useSubusers, useInvalidateSubusers } from "@/hooks/use-subusers";
import type { RawSubuserResponse, SubuserStatus } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import { useBuckets } from "@/hooks/use-buckets";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Search, MoreVertical, User, CircleAlert } from "lucide-react";
import { CreateSubuserDialog } from "./create-subuser";
import { DeleteSubuserDialog } from "./delete-subuser";
import { SuspendSubuserDialog } from "./suspend-subuser";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

interface SubusersTableProps {
    userId: string;
    initialData?: {
        count: number;
        subusers: RawSubuserResponse[];
    };
}

// Skeleton Loading Component
function SubusersTableSkeleton() {
    return (
        <div className='space-y-4'>
            {/* Filters Skeleton */}
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-lg border'>
                <Skeleton className='h-10 sm:col-span-2 lg:col-span-1' />
                <Skeleton className='h-10' />
                <Skeleton className='h-10' />
                <Skeleton className='h-10' />
            </div>

            {/* Desktop Table Skeleton (hidden on mobile) */}
            <div className='hidden lg:block rounded-lg border overflow-x-auto'>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className='py-3 px-6'>
                                <Skeleton className='h-4 w-20' />
                            </TableHead>
                            <TableHead className='py-3 pl-1'>
                                <Skeleton className='h-4 w-32' />
                            </TableHead>
                            <TableHead className='py-3 px-6'>
                                <Skeleton className='h-4 w-24' />
                            </TableHead>
                            <TableHead className='py-3 px-4'>
                                <Skeleton className='h-4 w-16' />
                            </TableHead>
                            <TableHead className='py-3 px-4'>
                                <Skeleton className='h-4 w-24' />
                            </TableHead>
                            <TableHead className='py-3 px-6'>
                                <Skeleton className='h-4 w-16' />
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {[1, 2, 3].map(i => (
                            <TableRow key={i}>
                                <TableCell>
                                    <div className='flex items-center gap-3'>
                                        <Skeleton className='h-9 w-9 rounded-full' />
                                        <div className='flex flex-col gap-2'>
                                            <Skeleton className='h-4 w-32' />
                                            <Skeleton className='h-3 w-40' />
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Skeleton className='h-4 w-24' />
                                </TableCell>
                                <TableCell>
                                    <Skeleton className='h-6 w-20 rounded-md' />
                                </TableCell>
                                <TableCell>
                                    <Skeleton className='h-6 w-16 rounded-md' />
                                </TableCell>
                                <TableCell>
                                    <Skeleton className='h-4 w-28' />
                                </TableCell>
                                <TableCell>
                                    <Skeleton className='h-8 w-8 rounded' />
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {/* Mobile Card Skeleton (visible only on mobile) */}
            <div className='lg:hidden space-y-3 mb-4'>
                {[1, 2, 3].map(i => (
                    <div
                        key={i}
                        className='rounded-lg border bg-card p-4 space-y-3'
                    >
                        {/* Header */}
                        <div className='flex items-start justify-between gap-3'>
                            <div className='flex items-center gap-3 min-w-0 flex-1'>
                                <Skeleton className='h-10 w-10 rounded-full shrink-0' />
                                <div className='flex flex-col gap-2 min-w-0 flex-1'>
                                    <Skeleton className='h-4 w-24' />
                                    <Skeleton className='h-3 w-32' />
                                </div>
                            </div>
                            <Skeleton className='h-8 w-8 rounded shrink-0' />
                        </div>

                        {/* Details Grid */}
                        <div className='pt-2 border-t'>
                            <div className='grid grid-cols-2 gap-6'>
                                {/* LEFT COLUMN */}
                                <div className='space-y-3'>
                                    <div>
                                        <Skeleton className='h-3 w-24 mb-2' />
                                        <Skeleton className='h-4 w-20' />
                                    </div>
                                    <div>
                                        <Skeleton className='h-3 w-16 mb-2' />
                                        <Skeleton className='h-6 w-16 rounded-md' />
                                    </div>
                                </div>
                                {/* RIGHT COLUMN */}
                                <div className='space-y-3 text-right'>
                                    <div>
                                        <Skeleton className='h-3 w-20 mb-2 ml-auto' />
                                        <Skeleton className='h-6 w-20 rounded-md ml-auto' />
                                    </div>
                                    <div>
                                        <Skeleton className='h-3 w-20 mb-2 ml-auto' />
                                        <Skeleton className='h-4 w-24 ml-auto' />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

export function SubusersTable({ userId, initialData }: SubusersTableProps) {
    const router = useRouter();
    const invalidateSubusers = useInvalidateSubusers();

    const [searchQuery, setSearchQuery] = useState("");
    const [bucketSearch, setBucketSearch] = useState("");
    const [accessTypeFilter, setAccessTypeFilter] = useState("all");
    const [statusFilter, setStatusFilter] = useState<
        SubuserStatus | undefined
    >();

    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [deleteDialogSubuser, setDeleteDialogSubuser] = useState<{
        KC_id: string;
        username: string;
        email: string;
    } | null>(null);
    const [suspendDialogSubuser, setSuspendDialogSubuser] = useState<{
        KC_id: string;
        username: string;
        email: string;
        status: "active" | "suspended" | "deleted";
    } | null>(null);

    const regions = ["idr01"];

    const { data, isLoading, isError, error, refetch } = useSubusers({
        userId,
        status: statusFilter,
        initialData,
    });

    const { data: buckets = [], isLoading: bucketsLoading } = useBuckets(
        userId,
        regions
    );




    // 🔹 Open create dialog from header event
    useEffect(() => {
        const handler = () => setIsCreateDialogOpen(true);
        window.addEventListener("subusers.openCreateDialog", handler);
        return () =>
            window.removeEventListener("subusers.openCreateDialog", handler);
    }, []);

    // Handle successful subuser creation
    const handleSubuserCreated = () => {
        void refetch();
    };

    // Handle successful subuser deletion
    const handleSubuserDeleted = () => {
        void refetch();
    };

    // Handle successful subuser suspension/activation
    const handleSubuserUpdated = async () => {
        invalidateSubusers(userId);
    };



    const allBucketNames = buckets.map(b => b.name.toLowerCase());

    const isValidBucketSearch =
        bucketSearch === "" ||
        allBucketNames.some(name => name.includes(bucketSearch.toLowerCase()));

    // 🔹 FILTER LOGIC (FINAL)
    const filteredSubusers =
        data?.subusers?.filter(subuser => {
            const matchesSearch =
                searchQuery === "" ||
                subuser.username
                    .toLowerCase()
                    .includes(searchQuery.toLowerCase()) ||
                subuser.email.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesAccessType =
                accessTypeFilter === "all" ||
                (accessTypeFilter === "read-write" &&
                    subuser.op_mask?.includes("read") &&
                    subuser.op_mask?.includes("write")) ||
                (accessTypeFilter === "read-only" &&
                    subuser.op_mask?.includes("read") &&
                    !subuser.op_mask?.includes("write")) ||
                (accessTypeFilter === "write-only" &&
                    !subuser.op_mask?.includes("read") &&
                    subuser.op_mask?.includes("write"));

            const matchesBucket =
                bucketSearch === "" ||
                (subuser.shared_buckets &&
                    subuser.shared_buckets.length > 0 &&
                    subuser.shared_buckets.some(b =>
                        b.bucket
                            .toLowerCase()
                            .includes(bucketSearch.toLowerCase())
                    ));
            return matchesSearch && matchesAccessType && matchesBucket;
        }) || [];





    const getAccessType = (opMask?: string) => {
        if (!opMask) return { label: "Custom", variant: "secondary" as const };
        const r = opMask.includes("read");
        const w = opMask.includes("write");
        if (r && w) return { label: "Read-Write", variant: "default" as const };
        if (r) return { label: "Read-Only", variant: "secondary" as const };
        if (w) return { label: "Write-Only", variant: "outline" as const };
        return { label: "Custom", variant: "secondary" as const };
    };

    // 🔹 FIX: Helper function to render bucket display with correct count
    const renderBucketDisplay = (
        sharedBuckets: { bucket: string }[],
        totalCount: number,
        mobileZeroMargin?: string
    ) => {
        if (!sharedBuckets || sharedBuckets.length === 0) {
            return (
                <span
                    className={`text-sm sm:text-base text-gray-600 ${mobileZeroMargin || ""}`}
                >
                    0
                </span>
            );
        }

        // Get unique bucket names
        const uniqueBuckets = Array.from(
            new Set(sharedBuckets.map(b => b.bucket))
        );

        const displayBuckets = uniqueBuckets.slice(0, 2).join(", ");
        const remaining = uniqueBuckets.length - 2;

        return (
            <>
                {displayBuckets}
                {remaining > 0 && (
                    <span className='text-sm sm:text-base text-gray-600'>
                        {" "}
                        +{remaining}
                    </span>
                )}
            </>
        );
    };

    if (isLoading) {
        return <SubusersTableSkeleton />;
    }

    if (isError) {
        return (
            <div className='rounded-lg bg-destructive/10 p-6 m-4'>
                <p className='text-destructive'>
                    {error?.message || "Failed to load subusers"}
                </p>
            </div>
        );
    }

    return (
        <div className='space-y-4'>
            {/* Filters - Responsive Grid */}
            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-lg border'>
                <div className='relative sm:col-span-2 lg:col-span-1'>
                    <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                    <Input
                        placeholder='Search by name or email'
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className='pl-10'
                    />
                </div>

                <Input
                    placeholder='Search by bucket name'
                    value={bucketSearch}
                    onChange={e => setBucketSearch(e.target.value)}
                    className='w-full'
                    disabled={bucketsLoading}
                />

                {/* <Select
                    value={accessTypeFilter}
                    onValueChange={setAccessTypeFilter}
                >
                    <SelectTrigger className='w-full'>
                        <SelectValue placeholder='All Access Types' />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value='all'>All Access Types</SelectItem>
                        <SelectItem value='read-only'>Read-Only</SelectItem>
                        <SelectItem value='write-only'>Write-Only</SelectItem>
                        <SelectItem value='read-write'>Read-Write</SelectItem>
                    </SelectContent>
                </Select> */}

                <Select
                    value={statusFilter || "all"}
                    onValueChange={v =>
                        setStatusFilter(
                            v === "all" ? undefined : (v as SubuserStatus)
                        )
                    }
                >
                    <SelectTrigger className='w-40'>
                        <SelectValue placeholder='All Statuses' />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value='all'>All Statuses</SelectItem>
                        <SelectItem value='active'>Active</SelectItem>
                        <SelectItem value='suspended'>Suspended</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {!isValidBucketSearch && (
                <p className='text-sm text-muted-foreground px-4'>
                    No such bucket exists
                </p>
            )}

            {/* Tablet Table View (1024-1280px) - All columns with consistent styling */}
            <div className='hidden lg:block xl:hidden rounded-lg border overflow-x-auto'>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Subuser
                            </TableHead>
                            <TableHead className='py-3 pl-1 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Assigned Buckets
                            </TableHead>
                            {/* <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Access Type
                            </TableHead> */}
                            <TableHead className='py-3 px-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Status
                            </TableHead>
                            <TableHead className='py-3 px-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Last Active
                            </TableHead>
                            <TableHead className='w-[50px] py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSubusers.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className='h-36 text-center font-semibold text-base sm:text-lg text-gray-600'
                                >
                                    No subusers found
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredSubusers.map(subuser => {
                                const accessType = getAccessType(
                                    subuser.op_mask
                                );
                                return (
                                    <TableRow key={subuser.KC_id}>
                                        <TableCell
                                            onClick={() =>
                                                router.push(
                                                    `/subusers/${subuser.username}`
                                                )
                                            }
                                            className='cursor-pointer'
                                        >
                                            <div className='flex items-center gap-3'>
                                                {/* Icon */}
                                                <div className='h-9 w-9 rounded-full border border-blue-200 bg-blue-50 flex items-center justify-center shrink-0'>
                                                    <User className='h-5 w-5 text-blue-500' />
                                                </div>

                                                {/* Text */}
                                                <div className='flex flex-col min-w-0'>
                                                    <span className='font-semibold text-sm sm:text-base text-[#5B5B5B] truncate hover:underline'>
                                                        {subuser.username}
                                                    </span>
                                                    <span className='text-sm sm:text-base text-gray-600'>
                                                        {subuser.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className='text-sm'>
                                                {renderBucketDisplay(
                                                    subuser.shared_buckets,
                                                    subuser.shared_buckets_count,
                                                    "ml-4"
                                                )}
                                            </div>
                                        </TableCell>
                                        {/* <TableCell>
                                            <Badge
                                                className={`text-white ${
                                                    accessType.label ===
                                                    "Read-Only"
                                                        ? "bg-blue-600"
                                                        : accessType.label ===
                                                            "Write-Only"
                                                          ? "bg-amber-500"
                                                          : accessType.label ===
                                                              "Read-Write"
                                                            ? "bg-emerald-600"
                                                            : "bg-gray-500"
                                                }`}
                                            >
                                                {accessType.label}
                                            </Badge>
                                        </TableCell> */}

                                        <TableCell>
                                            <span
                                                className={`font-medium text-white px-3 py-1 rounded-md text-xs ${subuser.status === "active"
                                                        ? "bg-emerald-500"
                                                        : "bg-red-500 -ml-3"
                                                    }`}
                                            >
                                                {subuser.status === "active"
                                                    ? "Active"
                                                    : "Suspended"}
                                            </span>
                                        </TableCell>


                                        <TableCell className='text-sm sm:text-base text-gray-600'>
                                            {subuser.updatedAt
                                                ? new Date(
                                                    subuser.updatedAt
                                                ).toLocaleString()
                                                : "-"}
                                        </TableCell>

                                        <TableCell>
                                            <div className='ml-6'>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            variant='ghost'
                                                            size='icon'
                                                        >
                                                            <MoreVertical className='h-4 w-4' />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align='end'>
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                setSuspendDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                        status: subuser.status,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            {subuser.status ===
                                                                "suspended"
                                                                ? "Activate"
                                                                : "Suspend"}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className='text-destructive hover:text-destructive focus:text-destructive'
                                                            onClick={() =>
                                                                setDeleteDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Desktop Table View (1280-1536px) - Visible from xl to 2xl */}
            <div className='hidden xl:block 2xl:hidden rounded-lg border overflow-x-auto'>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Subuser
                            </TableHead>
                            <TableHead className='py-3 pl-1 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Assigned Buckets
                            </TableHead>
                            {/* <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Access Type
                            </TableHead> */}
                            <TableHead className='py-3 px-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Status
                            </TableHead>
                            <TableHead className='py-3 px-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Last Active
                            </TableHead>
                            <TableHead className='w-[50px] py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSubusers.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className='h-40 text-center font-semibold text-base sm:text-lg text-gray-600'
                                >
                                    No subusers found
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredSubusers.map(subuser => {
                                const accessType = getAccessType(
                                    subuser.op_mask
                                );
                                return (
                                    <TableRow key={subuser.KC_id}>
                                        <TableCell
                                            onClick={() =>
                                                router.push(
                                                    `/subusers/${subuser.username}`
                                                )
                                            }
                                            className='cursor-pointer'
                                        >
                                            <div className='flex items-center gap-3'>
                                                {/* Icon */}
                                                <div className='h-9 w-9 rounded-full border border-blue-200 bg-blue-50 flex items-center justify-center shrink-0'>
                                                    <User className='h-5 w-5 text-blue-500' />
                                                </div>

                                                {/* Text */}
                                                <div className='flex flex-col min-w-0'>
                                                    <span className='font-semibold text-sm sm:text-base text-[#5B5B5B] truncate hover:underline'>
                                                        {subuser.username}
                                                    </span>
                                                    <span className='text-sm sm:text-base text-gray-600'>
                                                        {subuser.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div className='text-sm'>
                                                {renderBucketDisplay(
                                                    subuser.shared_buckets,
                                                    subuser.shared_buckets_count,
                                                    "ml-6"
                                                )}
                                            </div>
                                        </TableCell>


                                        {/* <TableCell>
                                            <Badge
                                                className={`text-white ${
                                                    accessType.label ===
                                                    "Read-Only"
                                                        ? "bg-blue-600"
                                                        : accessType.label ===
                                                            "Write-Only"
                                                          ? "bg-amber-500"
                                                          : accessType.label ===
                                                              "Read-Write"
                                                            ? "bg-emerald-600"
                                                            : "bg-gray-500"
                                                }`}
                                            >
                                                {accessType.label}
                                            </Badge>
                                        </TableCell> */}

                                        <TableCell>
                                            <span
                                                className={`font-medium text-white px-3 py-1 rounded-md text-xs ${subuser.status === "active"
                                                        ? "bg-emerald-500"
                                                        : "bg-red-500 -ml-3"
                                                    }`}
                                            >
                                                {subuser.status === "active"
                                                    ? "Active"
                                                    : "Suspended"}
                                            </span>
                                        </TableCell>


                                        <TableCell className='text-sm sm:text-base text-gray-600'>
                                            {subuser.updatedAt
                                                ? new Date(
                                                    subuser.updatedAt
                                                ).toLocaleString()
                                                : "-"}
                                        </TableCell>

                                        <TableCell>
                                            <div className='ml-6'>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            className='cursor-pointer'
                                                            variant='ghost'
                                                            size='icon'
                                                        >
                                                            <MoreVertical className='h-4 w-4' />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align='end'>
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                setSuspendDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                        status: subuser.status,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            {subuser.status ===
                                                                "suspended"
                                                                ? "Activate"
                                                                : "Suspend"}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className='text-destructive hover:text-destructive focus:text-destructive'
                                                            onClick={() =>
                                                                setDeleteDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Large Desktop Table View (1536px+) - Full layout with -ml-3 for suspended */}
            <div className='hidden 2xl:block rounded-lg border overflow-x-auto'>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className='py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Subuser
                            </TableHead>
                            <TableHead className='py-3 pl-1 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Assigned Buckets
                            </TableHead>
                            {/* <TableHead className='py-3 pl-1 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Access Type
                            </TableHead> */}
                            <TableHead className='py-3 px-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Status
                            </TableHead>
                            <TableHead className='py-3 px-10 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Last Active
                            </TableHead>
                            <TableHead className='w-[50px] py-3 px-6 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                Actions
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredSubusers.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={6}
                                    className='h-50 text-center font-semibold text-base sm:text-lg text-gray-600'
                                >
                                    No subusers found
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredSubusers.map(subuser => {
                                const accessType = getAccessType(
                                    subuser.op_mask
                                );

                                const uniqueBuckets = subuser.shared_buckets
                                    ? Array.from(
                                        new Set(
                                            subuser.shared_buckets.map(
                                                b => b.bucket
                                            )
                                        )
                                    )
                                    : [];
                                const bucketCount = uniqueBuckets.length;

                                return (
                                    <TableRow key={subuser.KC_id}>
                                        <TableCell
                                            onClick={() =>
                                                router.push(
                                                    `/subusers/${subuser.username}`
                                                )
                                            }
                                            className='cursor-pointer'
                                        >
                                            <div className='flex items-center gap-3'>
                                                {/* Icon */}
                                                <div className='h-9 w-9 rounded-full border border-blue-200 bg-blue-50 flex items-center justify-center shrink-0'>
                                                    <User className='h-5 w-5 text-blue-500' />
                                                </div>

                                                {/* Text */}
                                                <div className='flex flex-col min-w-0'>
                                                    <span className='font-semibold text-sm sm:text-base text-[#5B5B5B] truncate hover:underline'>
                                                        {subuser.username}
                                                    </span>
                                                    <span className='text-sm sm:text-base text-gray-600'>
                                                        {subuser.email}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell>
                                            <div
                                                className={`text-sm ${bucketCount === 0
                                                        ? "ml-16"
                                                        : bucketCount === 1
                                                            ? "ml-8"
                                                            : ""
                                                    }`}
                                            >
                                                {renderBucketDisplay(
                                                    subuser.shared_buckets,
                                                    subuser.shared_buckets_count
                                                )}
                                            </div>
                                        </TableCell>
                                        {/* <TableCell>
                                            <Badge
                                                className={`text-white ${
                                                    accessType.label ===
                                                    "Read-Only"
                                                        ? "bg-blue-600"
                                                        : accessType.label ===
                                                            "Write-Only"
                                                          ? "bg-amber-500"
                                                          : accessType.label ===
                                                              "Read-Write"
                                                            ? "bg-emerald-600"
                                                            : "bg-gray-500"
                                                }`}
                                            >
                                                {accessType.label}
                                            </Badge>
                                        </TableCell> */}

                                        <TableCell>
                                            <span
                                                className={`font-medium text-white px-3 py-1 rounded-md text-xs ${subuser.status === "active"
                                                        ? "bg-emerald-500"
                                                        : "bg-red-500 -ml-3"
                                                    }`}
                                            >
                                                {subuser.status === "active"
                                                    ? "Active"
                                                    : "Suspended"}
                                            </span>
                                        </TableCell>
                                        <TableCell className='text-sm sm:text-base text-gray-600'>
                                            {subuser.updatedAt
                                                ? new Date(
                                                    subuser.updatedAt
                                                ).toLocaleString()
                                                : "-"}
                                        </TableCell>

                                        <TableCell>
                                            <div className='ml-6'>
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger
                                                        asChild
                                                    >
                                                        <Button
                                                            className='cursor-pointer'
                                                            variant='ghost'
                                                            size='icon'
                                                        >
                                                            <MoreVertical className='h-4 w-4' />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align='end'>
                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                setSuspendDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                        status: subuser.status,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            {subuser.status ===
                                                                "suspended"
                                                                ? "Activate"
                                                                : "Suspend"}
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem
                                                            className='text-destructive hover:text-destructive focus:text-destructive'
                                                            onClick={() =>
                                                                setDeleteDialogSubuser(
                                                                    {
                                                                        KC_id: subuser.KC_id,
                                                                        username:
                                                                            subuser.username,
                                                                        email: subuser.email,
                                                                    }
                                                                )
                                                            }
                                                        >
                                                            Delete
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Mobile Card View - Visible only on mobile/tablet */}
            <div className='lg:hidden space-y-3 mb-4'>
                {filteredSubusers.length === 0 ? (
                    <div className='rounded-lg border bg-card p-8 text-center font-semibold text-base sm:text-lg text-gray-600'>
                        No subusers found
                    </div>
                ) : (
                    filteredSubusers.map(subuser => {
                        const accessType = getAccessType(subuser.op_mask);
                        return (
                            <div
                                key={subuser.KC_id}
                                className='rounded-lg border bg-card p-4 space-y-3'
                                onClick={() =>
                                    router.push(`/subusers/${subuser.username}`)
                                }
                            >
                                {/* Header - User Info */}
                                <div className='flex items-start justify-between gap-3'>
                                    <div className='flex items-center gap-3 min-w-0 flex-1'>
                                        <div className='h-10 w-10 rounded-full border border-blue-200 bg-blue-50 flex items-center justify-center shrink-0'>
                                            <User className='h-5 w-5 text-blue-500' />
                                        </div>
                                        <div className='flex flex-col min-w-0 flex-1'>
                                            <span className='font-semibold text-base text-[#5B5B5B] truncate'>
                                                {subuser.username}
                                            </span>
                                            <span className='text-sm text-gray-600 truncate'>
                                                {subuser.email}
                                            </span>
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant='ghost'
                                                size='icon'
                                                className='shrink-0'
                                                onClick={e =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <MoreVertical className='h-4 w-4' />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align='end'>
                                            <DropdownMenuItem
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setSuspendDialogSubuser({
                                                        KC_id: subuser.KC_id,
                                                        username:
                                                            subuser.username,
                                                        email: subuser.email,
                                                        status: subuser.status,
                                                    });
                                                }}
                                            >
                                                {subuser.status === "suspended"
                                                    ? "Activate"
                                                    : "Suspend"}
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                className='text-destructive hover:text-destructive focus:text-destructive'
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setDeleteDialogSubuser({
                                                        KC_id: subuser.KC_id,
                                                        username:
                                                            subuser.username,
                                                        email: subuser.email,
                                                    });
                                                }}
                                            >
                                                Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                                {/* Details Grid */}
                                <div className='pt-2 border-t'>
                                    <div className='grid grid-cols-2 gap-6'>
                                        {/* LEFT COLUMN */}
                                        <div className='space-y-3'>
                                            {/* Assigned Buckets */}
                                            <div>
                                                <p className='text-xs font-medium text-gray-500 uppercase mb-1'>
                                                    Assigned Buckets
                                                </p>
                                                <div className='text-sm text-gray-900'>
                                                    {renderBucketDisplay(
                                                        subuser.shared_buckets,
                                                        subuser.shared_buckets_count,
                                                        "ml-2"
                                                    )}
                                                </div>
                                            </div>

                                            {/* Status */}
                                            <div>
                                                <p className='text-xs font-medium text-gray-500 uppercase mb-1'>
                                                    Status
                                                </p>
                                                <span
                                                    className={`inline-block font-medium text-white px-2 py-1 rounded-md text-xs ${subuser.status ===
                                                            "active"
                                                            ? "bg-emerald-500"
                                                            : "bg-red-500"
                                                        }`}
                                                >
                                                    {subuser.status === "active"
                                                        ? "Active"
                                                        : "Suspended"}
                                                </span>
                                            </div>
                                        </div>

                                        {/* RIGHT COLUMN */}
                                        <div className='space-y-3 text-right'>
                                            {/* Access Type */}
                                            {/* <div>
                                                <p className='text-xs font-medium text-gray-500 uppercase mb-1'>
                                                    Access Type
                                                </p>
                                                <Badge
                                                    className={`text-white text-xs ${
                                                        accessType.label ===
                                                        "Read-Only"
                                                            ? "bg-blue-600"
                                                            : accessType.label ===
                                                                "Write-Only"
                                                              ? "bg-amber-500"
                                                              : accessType.label ===
                                                                  "Read-Write"
                                                                ? "bg-emerald-600"
                                                                : "bg-gray-500"
                                                    }`}
                                                >
                                                    {accessType.label}
                                                </Badge>
                                            </div> */}

                                            {/* Last Active */}
                                            <div>
                                                <p className='text-xs font-medium text-gray-500 uppercase mb-1'>
                                                    Last Active
                                                </p>
                                                <p className='text-sm text-gray-900'>
                                                    {subuser.updatedAt
                                                        ? new Date(
                                                            subuser.updatedAt
                                                        ).toLocaleDateString()
                                                        : "-"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className='rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-4 sm:px-5'>
                <div className='flex items-center gap-4'>
                    <CircleAlert className='mt-0.5 h-5 w-5 shrink-0 text-blue-600' />
                    <div className='space-y-1'>
                        <p className='text-sm font-semibold text-slate-600 sm:text-base'>
                            Click on a subuser to manage and assign bucket permissions
                        </p>
                        {/* <p className='text-sm text-blue-700 sm:text-[15px]'>
                            Configure bucket access and shared
                            bucket assignments for each subuser.
                        </p> */}
                    </div>
                </div>
            </div>

            {/* Create Subuser Dialog */}
            <CreateSubuserDialog
                userId={userId}
                userPrefix={`sub${userId.slice(-4)}-`}
                open={isCreateDialogOpen}
                onOpenChange={setIsCreateDialogOpen}
                onSubuserCreated={handleSubuserCreated}
            />

            {/* Delete Subuser Dialog */}
            <DeleteSubuserDialog
                open={deleteDialogSubuser !== null}
                onOpenChange={open => !open && setDeleteDialogSubuser(null)}
                subuser={deleteDialogSubuser}
                onSubuserDeleted={handleSubuserDeleted}
            />

            {/* Suspend/Activate Subuser Dialog */}
            <SuspendSubuserDialog
                open={suspendDialogSubuser !== null}
                onOpenChange={open => !open && setSuspendDialogSubuser(null)}
                subuser={suspendDialogSubuser}
                onSubuserUpdated={handleSubuserUpdated}
            />
        </div>
    );
}
