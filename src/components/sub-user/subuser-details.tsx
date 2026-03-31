"use client";

import { useState, useMemo, useEffect } from "react";
import {
    ArrowLeft,
    Shield,
    Database,
    Trash2,
    Ban,
    Loader2,
    ChevronRight,
    CheckCircle2,
    AlertCircle,
    Plus,
    Calendar,
    Clock,
    MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { useSubusers } from "@/hooks/use-subusers";
import { useBuckets } from "@/hooks/use-buckets";
import {
    updateSubuser,
    getSubuserAccessRules,
    type SubuserAccessResponse,
} from "@/lib/api";
import { toast } from "sonner";
import { DeleteSubuserDialog } from "@/components/sub-user/delete-subuser";
import { SuspendSubuserDialog } from "@/components/sub-user/suspend-subuser";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";

interface SubuserDetailsProps {
    userId: string;
    subuserUsername: string;
}


// Skeleton Loading Component
function SubuserDetailsSkeleton() {
    return (
        <div className='w-full'>
            {/* Header Skeleton */}
            <div className='mb-6'>
                <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-4'>
                        <Skeleton className='h-10 w-10 rounded-full flex-shrink-0' />
                        <div className='space-y-2'>
                            <div className='flex items-center gap-3'>
                                <Skeleton className='h-6 sm:h-7 md:h-8 w-32 sm:w-40' />
                                <Skeleton className='h-5 w-20 rounded-full' />
                            </div>
                            <Skeleton className='h-4 w-48 sm:w-64' />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid Skeleton */}
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6 lg:items-stretch'>
                {/* Left Column - Bucket Management */}
                <div className='lg:col-span-2 flex flex-col'>
                    {/* Bucket Card Skeleton */}
                    <Card className='border-2 shadow-lg overflow-hidden p-0 flex flex-col flex-1'>
                        <CardHeader className='bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/50 border-b'>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-3 mt-4'>
                                    <Skeleton className='h-10 w-10 rounded-lg flex-shrink-0' />
                                    <div className='space-y-2'>
                                        <Skeleton className='h-5 sm:h-6 md:h-7 w-48 sm:w-64' />
                                        <Skeleton className='h-4 w-40 sm:w-52' />
                                    </div>
                                </div>
                                <Skeleton className='h-4 w-24' />
                            </div>
                        </CardHeader>
                        <CardContent className='p-6 pt-4 flex flex-col flex-1'>
                            {/* Assign New Bucket Skeleton */}
                            <div className='mb-6'>
                                <Skeleton className='h-14 w-full' />
                            </div>

                            {/* Bucket List Skeleton */}
                            <div className='space-y-3'>
                                <Skeleton className='h-24 w-full rounded-xl' />
                                <Skeleton className='h-24 w-full rounded-xl' />
                            </div>

                            {/* Info Banner Skeleton */}
                            <div className='mt-auto pt-6'>
                                <Skeleton className='h-20 w-full rounded-lg' />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Account Info + Danger Zone */}
                <div className='space-y-6'>
                    {/* Account Info Skeleton */}
                    <Card className='border-2'>
                        <CardHeader>
                            <div className='flex items-center gap-2'>
                                <Skeleton className='h-5 w-5' />
                                <Skeleton className='h-5 w-40' />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className='flex flex-col gap-4'>
                                <Skeleton className='h-24 w-full rounded-lg' />
                                <Skeleton className='h-24 w-full rounded-lg' />
                                <Skeleton className='h-24 w-full rounded-lg' />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Danger Zone Skeleton */}
                    <Card className='border-2 border-destructive/20 h-fit'>
                        <CardHeader>
                            <div className='flex items-start gap-2'>
                                <Skeleton className='h-6 w-6' />
                                <div className='space-y-2'>
                                    <Skeleton className='h-5 sm:h-6 w-24 sm:w-32' />
                                    <Skeleton className='h-4 w-44 sm:w-52' />
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className='space-y-3'>
                            <Skeleton className='h-14 w-full rounded-lg' />
                            <Skeleton className='h-14 w-full rounded-lg' />
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export default function SubuserDetails({
    userId,
    subuserUsername,
}: SubuserDetailsProps) {
    const router = useRouter();

    // Region mapping function
    const getRegionDisplayName = (regionCode: string): string => {
        const regionMap: Record<string, string> = {
            idr01: "Indore",
            bom01: "Mumbai",
        };
        return regionMap[regionCode] || regionCode;
    };

    // Fetch all subusers
    const { data, isLoading, isError, error, refetch } = useSubusers({
        userId,
    });

    // Find the specific subuser by username
    const subuserData = useMemo(() => {
        return data?.subusers?.find(
            subuser => subuser.username === subuserUsername
        );
    }, [data?.subusers, subuserUsername]);

    console.log("Subuser Data:", subuserData);

    // State for editable fields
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

    // Bucket selection state
    const [selectedBuckets, setSelectedBuckets] = useState<
        Array<{
            bucket: string;
            region: string;
            ruleId?: string;
        }>
    >([]);
    const [assignPickerOpen, setAssignPickerOpen] = useState(false);

    // State for access rules
    const [accessRules, setAccessRules] =
        useState<SubuserAccessResponse | null>(null);
    const [loadingAccessRules, setLoadingAccessRules] = useState(false);

    const regions = ["idr01"];

    // Fetch buckets
    const { data: bucketsData = [], isLoading: bucketsLoading } = useBuckets(
        userId,
        regions
    );

    // Fetch access rules when subuserData is available
    useEffect(() => {
        const fetchAccessRules = async () => {
            if (!subuserData?.KC_id) return;

            setLoadingAccessRules(true);
            try {
                const rules = await getSubuserAccessRules(subuserData.KC_id);
                setAccessRules(rules);

                // Group rules by bucket to get unique buckets only
                const uniqueBuckets = new Map<
                    string,
                    { bucket: string; region: string }
                >();

                rules.rules.forEach(rule => {
                    if (!uniqueBuckets.has(rule.bucket_name)) {
                        uniqueBuckets.set(rule.bucket_name, {
                            bucket: rule.bucket_name,
                            region: rule.bucket_region,
                        });
                    }
                });

                // Convert to array for selectedBuckets state
                const bucketsFromRules = Array.from(uniqueBuckets.values());
                setSelectedBuckets(bucketsFromRules);
            } catch (error) {
                console.error("Error fetching access rules:", error);
                toast.error("Failed to load bucket access rules");
            } finally {
                setLoadingAccessRules(false);
            }
        };

        fetchAccessRules();
    }, [subuserData?.KC_id]);

    // Format date
    const formatDate = (dateString?: string) => {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    // Calculate last active time
    const getLastActive = (updatedAt?: string) => {
        if (!updatedAt) return "Never";
        const now = new Date();
        const updated = new Date(updatedAt);
        const diffMs = now.getTime() - updated.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffHours < 1) return "Less than an hour ago";
        if (diffHours < 24) return `${diffHours} hours ago`;
        if (diffDays === 1) return "Yesterday";
        return `${diffDays} days ago`;
    };

    // Filter out already selected buckets using access rules
    const availableBucketsToAdd = useMemo(() => {
        // Get unique bucket names from all selected buckets
        const selectedBucketNames = new Set(selectedBuckets.map(b => b.bucket));

        return bucketsData.filter(
            bucket => !selectedBucketNames.has(bucket.name)
        );
    }, [bucketsData, selectedBuckets]);

    const handleSubuserDeleted = () => {
        router.push("/subusers");
    };

    const handleSubuserUpdated = async () => {
        await refetch();
    };

    const handleDelete = () => {
        if (!subuserData) return;
        setDeleteDialogSubuser({
            KC_id: subuserData.KC_id,
            username: subuserData.username,
            email: subuserData.email,
        });
    };

    const handleToggleStatus = () => {
        if (!subuserData) return;
        setSuspendDialogSubuser({
            KC_id: subuserData.KC_id,
            username: subuserData.username,
            email: subuserData.email,
            status: subuserData.status,
        });
    };

    // Loading state - Show skeleton
    if (isLoading || loadingAccessRules) {
        return <SubuserDetailsSkeleton />;
    }

    // Error state
    if (isError) {
        return (
            <div className='w-full px-4 sm:px-6 py-6'>
                <div className='rounded-lg bg-destructive/10 p-6'>
                    <p className='text-destructive'>
                        {error?.message || "Failed to load subuser data"}
                    </p>
                </div>
            </div>
        );
    }

    // Subuser not found
    if (!subuserData) {
        return (
            <div className='w-full px-4 sm:px-6 py-6'>
                <div className='rounded-lg bg-destructive/10 p-6'>
                    <p className='text-destructive'>
                        {`Subuser "${subuserUsername}" not found`}
                    </p>

                    <Button
                        variant='outline'
                        className='mt-4'
                        onClick={() => router.push("/subusers")}
                    >
                        <ArrowLeft className='mr-2 h-4 w-4' />
                        Back to Subusers
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className='w-full'>
            {/* Header */}
            <div className='mb-6'>
                <div className='flex items-center justify-between'>
                    <div className='flex items-center gap-4'>
                        <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => router.push("/subusers")}
                            className='rounded-full hover:bg-accent cursor-pointer'
                        >
                            <ArrowLeft className='h-5 w-5' />
                        </Button>
                        <div>
                            <div className='flex items-center gap-3'>
                                <h1 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                    {subuserData.username}
                                </h1>
                                <Badge
                                    className={`gap-1.5 ${subuserData.status === "active"
                                        ? "bg-emerald-500 hover:bg-emerald-600"
                                        : "bg-red-500 hover:bg-red-600"
                                        }`}
                                >
                                    <span className='h-2 w-2 rounded-full bg-white' />
                                    {subuserData.status
                                        .charAt(0)
                                        .toUpperCase() +
                                        subuserData.status.slice(1)}
                                </Badge>
                            </div>
                            <p className='text-sm sm:text-base text-gray-600'>
                                {subuserData.email}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Content Grid */}
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6 pb-6 lg:items-stretch'>
                {/* Left Column - Bucket Management (2/3 width) */}
                <div className='lg:col-span-2 flex flex-col'>
                    {/* Assigned Buckets Card */}
                    <Card className='border-2 shadow-lg overflow-hidden p-0 flex flex-col flex-1'>
                        <CardHeader className='bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/50 dark:to-indigo-950/50 border-b'>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-3 mt-4'>
                                    <div className='h-10 w-10 rounded-lg bg-blue-500 flex items-center justify-center'>
                                        <Database className='h-5 w-5 text-white' />
                                    </div>
                                    <div>
                                        <CardTitle className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                            Bucket Access Management
                                        </CardTitle>
                                        <CardDescription className='text-sm sm:text-base text-gray-600'>
                                            Manage storage buckets and access
                                            permissions
                                        </CardDescription>
                                    </div>
                                </div>
                                <div className='flex items-center'>
                                    <p className='text-sm sm:text-base text-gray-600'>
                                        {selectedBuckets.length} Assigned
                                    </p>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className='p-6 pt-4 flex flex-col flex-1'>
                            {/* Assign New Bucket Section */}
                            <div className='mb-6'>
                                <Popover
                                    open={assignPickerOpen}
                                    onOpenChange={setAssignPickerOpen}
                                >
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant='outline'
                                            className='w-full border-dashed border-2 h-14 hover:bg-blue-50 hover:border-blue-300 dark:hover:bg-blue-950/30 transition-all duration-200 cursor-pointer'
                                            disabled={
                                                bucketsLoading ||
                                                availableBucketsToAdd.length ===
                                                0
                                            }
                                        >
                                            <div className='flex items-center gap-3'>
                                                <div className='h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center'>
                                                    <Plus className='h-4 w-4 text-blue-600 dark:text-blue-400' />
                                                </div>
                                                <div className='flex items-center gap-1 text-sm sm:text-base text-gray-600'>
                                                    <span>
                                                        Assign New Bucket
                                                    </span>
                                                    <span>
                                                        (
                                                        {
                                                            availableBucketsToAdd.length
                                                        }{" "}
                                                        available)
                                                    </span>
                                                </div>
                                            </div>
                                        </Button>
                                    </PopoverTrigger>

                                    <PopoverContent
                                        className='w-[calc(100vw-2rem)] sm:w-96 p-0'
                                        align='start'
                                    >
                                        <Command>
                                            <CommandInput placeholder='Search buckets...' />
                                            <CommandList>
                                                <CommandEmpty>
                                                    No buckets available
                                                </CommandEmpty>

                                                <CommandGroup heading='Available Buckets'>
                                                    {availableBucketsToAdd.map(
                                                        bucket => (
                                                            <CommandItem
                                                                key={
                                                                    bucket.name
                                                                }
                                                                onSelect={() => {
                                                                    setAssignPickerOpen(
                                                                        false
                                                                    );
                                                                    router.push(
                                                                        `/subusers/${subuserUsername}/buckets/${bucket.name}/${bucket.region}`
                                                                    );
                                                                }}
                                                                className='cursor-pointer'
                                                            >
                                                                <Database className='mr-2 h-4 w-4 text-blue-500 flex-shrink-0' />
                                                                <span className='font-medium truncate'>
                                                                    {
                                                                        bucket.name
                                                                    }
                                                                </span>
                                                                <span className='ml-auto text-xs text-muted-foreground flex-shrink-0'>
                                                                    {getRegionDisplayName(
                                                                        bucket.region
                                                                    )}
                                                                </span>
                                                            </CommandItem>
                                                        )
                                                    )}
                                                </CommandGroup>
                                            </CommandList>
                                        </Command>
                                    </PopoverContent>
                                </Popover>
                            </div>

                            {/* Bucket List */}
                            {selectedBuckets.length > 0 ? (
                                <div className='space-y-3'>
                                    {(() => {
                                        // Guard against null accessRules
                                        if (!accessRules) {
                                            return selectedBuckets.map(
                                                bucket => (
                                                    <div
                                                        key={bucket.bucket}
                                                        onClick={() =>
                                                            router.push(
                                                                `/subusers/${subuserUsername}/buckets/${bucket.bucket}/${bucket.region}`
                                                            )
                                                        }
                                                        className='group flex items-center justify-between p-4 border-2 rounded-xl hover:border-blue-300 hover:shadow-md cursor-pointer transition-all duration-200 bg-white dark:bg-gray-950'
                                                    >
                                                        <div className='flex items-center gap-3 flex-1'>
                                                            <div className='h-10 w-10 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 flex items-center justify-center'>
                                                                <Database className='h-5 w-5 text-blue-600 dark:text-blue-400' />
                                                            </div>
                                                            <div className='flex-1'>
                                                                <div className='font-semibold text-base'>
                                                                    {
                                                                        bucket.bucket
                                                                    }
                                                                </div>
                                                                <div className='text-sm text-muted-foreground'>
                                                                    Region:{" "}
                                                                    {getRegionDisplayName(
                                                                        bucket.region
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <ChevronRight className='h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform' />
                                                    </div>
                                                )
                                            );
                                        }

                                        // Group rules by bucket name
                                        const bucketGroups = new Map<
                                            string,
                                            {
                                                bucket: string;
                                                region: string;
                                                rules: typeof accessRules.rules;
                                            }
                                        >();

                                        selectedBuckets.forEach(bucket => {
                                            if (
                                                !bucketGroups.has(bucket.bucket)
                                            ) {
                                                const bucketRules =
                                                    accessRules.rules.filter(
                                                        rule =>
                                                            rule.bucket_name ===
                                                            bucket.bucket
                                                    );

                                                bucketGroups.set(
                                                    bucket.bucket,
                                                    {
                                                        bucket: bucket.bucket,
                                                        region: bucket.region,
                                                        rules: bucketRules,
                                                    }
                                                );
                                            }
                                        });

                                        return Array.from(
                                            bucketGroups.values()
                                        ).map(({ bucket, region, rules }) => {
                                            const rulesCount = rules.length;

                                            // Get unique permissions and scopes
                                            const permissions = [
                                                ...new Set(
                                                    rules.map(
                                                        r =>
                                                            r.permission_display
                                                    )
                                                ),
                                            ];
                                            const scopes = [
                                                ...new Set(
                                                    rules.map(
                                                        r => r.scope_display
                                                    )
                                                ),
                                            ];

                                            // Create summary text
                                            let permissionSummary = "";
                                            let scopeSummary = "";

                                            if (rulesCount === 1) {
                                                permissionSummary =
                                                    permissions[0];
                                                scopeSummary = scopes[0];
                                            } else {
                                                permissionSummary = `${rulesCount} rules`;
                                                scopeSummary =
                                                    permissions.length > 1
                                                        ? "Multiple permissions"
                                                        : permissions[0];
                                            }

                                            return (
                                                <div
                                                    key={bucket}
                                                    onClick={() =>
                                                        router.push(
                                                            `/subusers/${subuserUsername}/buckets/${bucket}/${region}`
                                                        )
                                                    }
                                                    className='group flex items-center justify-between p-4 border-2 rounded-xl hover:border-blue-300 hover:shadow-md cursor-pointer transition-all duration-200 bg-white dark:bg-gray-950'
                                                >
                                                    <div className='flex items-center gap-3 flex-1'>
                                                        <div className='h-10 w-10 rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900 dark:to-indigo-900 flex items-center justify-center'>
                                                            <Database className='h-5 w-5 text-blue-600 dark:text-blue-400' />
                                                        </div>
                                                        <div className='flex-1'>
                                                            <div className='flex items-center gap-2 mb-1'>
                                                                <span className='font-semibold text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'>
                                                                    {bucket}
                                                                </span>
                                                                {rulesCount >
                                                                    1 && (
                                                                        <Badge
                                                                            variant='secondary'
                                                                            className='text-xs'
                                                                        >
                                                                            {
                                                                                rulesCount
                                                                            }{" "}
                                                                            rules
                                                                        </Badge>
                                                                    )}
                                                            </div>
                                                            <div className='flex items-center gap-2 flex-wrap'>
                                                                <span className='text-sm sm:text-base text-gray-600'>
                                                                    📍{" "}
                                                                    {getRegionDisplayName(
                                                                        region
                                                                    )}
                                                                </span>

                                                                <span className='text-sm sm:text-base text-gray-600'>
                                                                    •
                                                                </span>

                                                                <span className='text-sm sm:text-base text-gray-600'>
                                                                    {
                                                                        permissionSummary
                                                                    }
                                                                </span>

                                                                {rulesCount ===
                                                                    1 && (
                                                                        <>
                                                                            <span className='text-sm sm:text-base text-gray-600'>
                                                                                •
                                                                            </span>
                                                                            <span className='text-sm sm:text-base text-gray-600'>
                                                                                {
                                                                                    scopeSummary
                                                                                }
                                                                            </span>
                                                                        </>
                                                                    )}

                                                                {rulesCount >
                                                                    1 && (
                                                                        <>
                                                                            <span className='text-sm sm:text-base text-gray-600'>
                                                                                •
                                                                            </span>
                                                                            <span className='text-sm sm:text-base text-blue-600 dark:text-blue-400 font-medium'>
                                                                                Click
                                                                                to
                                                                                manage
                                                                            </span>
                                                                        </>
                                                                    )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <ChevronRight className='h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform' />
                                                </div>
                                            );
                                        });
                                    })()}
                                </div>
                            ) : (
                                <div className='text-center py-10 px-4 border-2 border-dashed rounded-xl bg-muted/30'>
                                    <Database className='h-12 w-12 text-blue-600 mx-auto mb-4' />
                                    <h3 className='font-semibold text-[#23272E] text-lg'>
                                        No Buckets Assigned
                                    </h3>

                                    <p className='text-sm sm:text-base text-gray-600 mb-2'>
                                        Assign storage buckets to grant this
                                        subuser access to your data
                                    </p>
                                </div>
                            )}

                            {/* Info Banner */}
                            <div className='mt-auto pt-6 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg'>
                                <div className='flex items-start gap-3'>
                                    <AlertCircle className='h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5' />
                                    <div className='text-sm'>
                                        <p className='font-semibold text-[#23272E] mb-1'>
                                            Click on a bucket to manage
                                            permissions
                                        </p>
                                        <p className='text-blue-700 dark:text-blue-300 text-[#23272E]'>
                                            Configure detailed access rules,
                                            prefixes, and permissions for each
                                            bucket individually.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Account Info + Danger Zone (1/3 width) */}
                <div className='space-y-6'>
                    {/* Account Info Card */}
                    <Card className='border-2'>
                        <CardHeader>
                            <CardTitle className='text-lg flex items-center text-[#23272E] gap-2'>
                                <CheckCircle2 className='h-5 w-5 text-blue-500' />
                                Account Information
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className='flex flex-col gap-4'>
                                {/* Last Active */}
                                <div className='flex items-start gap-3 p-4 rounded-lg bg-muted/50 border'>
                                    <div className='h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0'>
                                        <Clock className='h-5 w-5 text-blue-600 dark:text-blue-400' />
                                    </div>
                                    <div className='flex-1 min-w-0'>
                                        <p className='text-sm sm:text-base text-gray-600'>
                                            Last Active
                                        </p>
                                        <p className='text-sm font-semibold text-[#23272E]'>
                                            {getLastActive(
                                                subuserData.updatedAt
                                            )}
                                        </p>
                                    </div>
                                </div>

                                {/* Created */}
                                <div className='flex items-start gap-3 p-4 rounded-lg bg-muted/50 border'>
                                    <div className='h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center flex-shrink-0'>
                                        <Calendar className='h-5 w-5 text-emerald-600 dark:text-emerald-400' />
                                    </div>
                                    <div className='flex-1 min-w-0'>
                                        <p className='text-sm sm:text-base text-gray-600'>
                                            Created
                                        </p>
                                        <p className='text-sm font-semibold text-[#23272E]'>
                                            {formatDate(subuserData.createdAt)}
                                        </p>
                                    </div>
                                </div>

                                {/* Regions or Status */}
                                {subuserData.regions &&
                                    subuserData.regions.length > 0 ? (
                                    <div className='flex items-start gap-3 p-4 rounded-lg bg-muted/50 border'>
                                        <div className='h-10 w-10 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0'>
                                            <MapPin className='h-5 w-5 text-purple-600 dark:text-purple-400' />
                                        </div>
                                        <div className='flex-1 min-w-0'>
                                            <p className='text-sm sm:text-base text-gray-600'>
                                                Region
                                            </p>
                                            <p className='text-sm font-semibold text-[#23272E]'>
                                                {subuserData.regions
                                                    .map(r =>
                                                        getRegionDisplayName(r)
                                                    )
                                                    .join(", ")}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className='flex items-start gap-3 p-4 rounded-lg bg-muted/50 border'>
                                        <div className='h-10 w-10 rounded-lg bg-amber-100 dark:bg-amber-900 flex items-center justify-center flex-shrink-0'>
                                            <Shield className='h-5 w-5 text-amber-600 dark:text-amber-400' />
                                        </div>
                                        <div className='flex-1 min-w-0'>
                                            <p className='text-xs text-muted-foreground mb-1'>
                                                Status
                                            </p>
                                            <p className='font-semibold text-sm capitalize truncate'>
                                                {subuserData.status}
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Danger Zone Card */}
                    <Card className='border-2 border-destructive/20 h-fit'>
                        <CardHeader>
                            <div className='flex items-start gap-2'>
                                <Ban className='h-6 w-6 text-destructive mt-1' />
                                <div>
                                    <CardTitle className='text-base sm:text-lg md:text-xl font-semibold text-destructive'>
                                        Danger Zone
                                    </CardTitle>
                                    <CardDescription className='text-sm sm:text-base text-gray-600'>
                                        Disable or permanently delete this
                                        subuser
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className='space-y-3'>
                            <Button
                                variant='destructive'
                                onClick={handleToggleStatus}
                                className={`w-full gap-2 h-auto py-3 cursor-pointer text-white ${subuserData.status === "suspended"
                                    ? "bg-green-500 hover:bg-green-600"
                                    : "bg-orange-500 hover:bg-orange-600"
                                    }`}
                            >
                                <Ban className='h-4 w-4' />
                                <div className='text-left'>
                                    <div className='font-medium text-sm'>
                                        {subuserData.status === "suspended"
                                            ? "Activate Subuser"
                                            : "Suspend Subuser"}
                                    </div>
                                </div>
                            </Button>

                            <Button
                                variant='destructive'
                                onClick={handleDelete}
                                className='w-full gap-2 h-auto py-3 cursor-pointer bg-red-600 hover:bg-red-700'
                            >
                                <Trash2 className='h-4 w-4' />
                                <div className='text-left'>
                                    <div className='font-medium text-sm'>
                                        Delete Subuser
                                    </div>
                                </div>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>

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