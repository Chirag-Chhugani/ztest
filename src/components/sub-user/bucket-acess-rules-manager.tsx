"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Loader2,
    Plus,
    Edit,
    Pause,
    Play,
    Trash2,
    Folder,
    Shield,
    MapPin,
    AlertCircle,
    CheckCircle2,
    Database,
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
import { useSubusers } from "@/hooks/use-subusers";
import { useSubuserBucketAccess } from "@/hooks/use-subuser-bucket-access";
import type { BucketAccessRule } from "@/lib/api";
import {
    deleteBucketAccessRule,
    suspendBucketAccessRule,
    resumeBucketAccessRule,
} from "@/lib/api";
import { EditAccessDialog } from "./edit-access-rule";
import { DeleteAccessDialog } from "./delete-access-rule";
import { ToggleAccessDialog } from "./toggle-access-rule";
import { AddAccessDialog } from "./add-access-rule";
import { Skeleton } from "@/components/ui/skeleton";
import { useQueryClient } from "@tanstack/react-query";

interface BucketPermissionsManagerProps {
    rootUserId: string;
    subuserUsername: string;
    bucketName: string;
    region: string;
}

// Skeleton Loading Component
function BucketAccessRulesSkeleton() {
    return (
        <div className='w-full px-4 sm:px-6'>
            {/* Header Skeleton */}
            <div className='mb-4 sm:mb-6'>
                <div className='flex items-center gap-3 sm:gap-4 mb-2'>
                    <Skeleton className='h-10 w-10 rounded-full flex-shrink-0' />
                    <div className='flex items-center gap-2 flex-1 min-w-0'>
                        <Skeleton className='h-6 w-6 rounded flex-shrink-0' />
                        <Skeleton className='h-6 sm:h-7 md:h-8 w-32 sm:w-48' />
                        <Skeleton className='h-5 w-16 rounded-full' />
                    </div>
                </div>
                <Skeleton className='h-4 w-48 sm:w-64 ml-12 sm:ml-14' />
            </div>

            {/* Stats and Button Skeleton */}
            <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6'>
                <Skeleton className='h-5 w-48 sm:w-64' />
                <Skeleton className='h-10 w-full sm:w-40' />
            </div>

            {/* Rules List Skeleton */}
            <div className='space-y-3 sm:space-y-4'>
                <Skeleton className='h-32 sm:h-40 w-full' />
                <Skeleton className='h-32 sm:h-40 w-full' />
                <Skeleton className='h-32 sm:h-40 w-full' />
            </div>
        </div>
    );
}

export default function BucketAccessRulesManager({
    rootUserId,
    subuserUsername,
    bucketName,
    region,
}: BucketPermissionsManagerProps) {
    const router = useRouter();

    // Region mapping function
    const getRegionDisplayName = (regionCode: string): string => {
        const regionMap: Record<string, string> = {
            idr01: "Indore",
            bom01: "Mumbai",
        };
        return regionMap[regionCode] || regionCode;
    };

    // State for dialogs
    const [addDialogOpen, setAddDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
    const [selectedRule, setSelectedRule] = useState<BucketAccessRule | null>(
        null
    );
    const queryClient = useQueryClient();

    // Fetch all subusers to find the specific one
    const {
        data: subusersData,
        isLoading: subusersLoading,
        isError: subusersError,
        error: subusersErrorMsg,
    } = useSubusers({
        userId: rootUserId,
    });

    // Find the specific subuser by username
    const subuserData = useMemo(() => {
        return subusersData?.subusers?.find(
            subuser => subuser.username === subuserUsername
        );
    }, [subusersData?.subusers, subuserUsername]);

    // Fetch bucket access rules for this specific subuser
    const subuserKCId = subuserData?.KC_id;

    const {
        data: rulesData,
        isLoading: rulesLoading,
        isError: rulesError,
        error: rulesErrorMsg,
        refetch,
    } = useSubuserBucketAccess(
        bucketName,
        subuserKCId ?? "",
        region,
        Boolean(subuserKCId)
    );

    // Format date
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    // Handle actions
    const handleEdit = (rule: BucketAccessRule) => {
        setSelectedRule(rule);
        setEditDialogOpen(true);
    };

    const handleDelete = (rule: BucketAccessRule) => {
        setSelectedRule(rule);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (!selectedRule) return;

        await deleteBucketAccessRule(bucketName, selectedRule.id, region);
        await invalidateParentCache();
        setDeleteDialogOpen(false);
        setSelectedRule(null);
        refetch();
    };

    const confirmSuspend = async () => {
        if (!selectedRule) return;

        await suspendBucketAccessRule(bucketName, selectedRule.id, region, {
            reason: "manual_admin_action",
        });
        await invalidateParentCache();

        setToggleDialogOpen(false);
        setSelectedRule(null);
        refetch();
    };

    const confirmResume = async () => {
        if (!selectedRule) return;

        await resumeBucketAccessRule(bucketName, selectedRule.id, region);
        await invalidateParentCache();

        setToggleDialogOpen(false);
        setSelectedRule(null);
        refetch();
    };

    const handleToggleStatus = (rule: BucketAccessRule) => {
        setSelectedRule(rule);
        setToggleDialogOpen(true);
    };

    const invalidateParentCache = async () => {
        await queryClient.invalidateQueries({
            queryKey: ["subusers", rootUserId],
        });
    };

    // Loading state for subuser
    if (subusersLoading || rulesLoading) {
        return <BucketAccessRulesSkeleton />;
    }

    // Error state for subuser
    if (subusersError) {
        return (
            <div className='w-full px-4 sm:px-6 py-6'>
                <div className='rounded-lg bg-destructive/10 p-4 sm:p-6'>
                    <p className='text-destructive text-sm sm:text-base'>
                        {subusersErrorMsg?.message ||
                            "Failed to load subuser data"}
                    </p>
                </div>
            </div>
        );
    }

    // Subuser not found
    if (!subuserData) {
        return (
            <div className='w-full px-4 sm:px-6 py-6'>
                <div className='rounded-lg bg-destructive/10 p-4 sm:p-6'>
                    <p className='text-destructive text-sm sm:text-base'>
                        Subuser &quot;{subuserUsername}&quot; not found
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
            <div className='mb-1'>
                <div className='flex items-start sm:items-center gap-3 sm:gap-4 mb-2'>
                    <Button
                        variant='ghost'
                        size='icon'
                        onClick={() =>
                            router.push(`/subusers/${subuserUsername}`)
                        }
                        className='rounded-full hover:bg-accent cursor-pointer flex-shrink-0'
                    >
                        <ArrowLeft className='h-5 w-5' />
                    </Button>
                    <div className='flex flex-col sm:flex-row sm:items-center gap-2 flex-1 min-w-0'>
                        <div className='flex items-center gap-2 min-w-0'>
                            <Database className='h-5 w-5 sm:h-6 sm:w-6 text-blue-600 dark:text-blue-400 flex-shrink-0' />
                            <h1 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                {bucketName}
                            </h1>
                        </div>
                        <Badge
                            variant='outline'
                            className='w-fit flex items-center gap-1 ml-2 text-sm sm:text-base text-gray-600'
                        >
                            <MapPin className='h-3 w-3' />
                            {getRegionDisplayName(region)}
                        </Badge>
                    </div>
                </div>
                <p className='text-sm sm:text-base text-gray-600 ml-2 sm:ml-4'>
                    Access rules for{" "}
                    <strong className='text-sm sm:text-base text-[#23272E]'>
                        {subuserUsername}
                    </strong>
                </p>
            </div>

            {/* Stats and Add Button */}
            <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4'>
                <div className='flex items-center gap-2 text-xs sm:text-sm text-gray-600 ml-2 sm:ml-4'>
                    <Shield className='h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0' />
                    <span className='text-sm sm:text-base text-gray-600'>
                        <strong className='text-sm sm:text-base text-[#23272E]'>
                            {rulesData?.rules_count || 0}
                        </strong>{" "}
                        access rule{rulesData?.rules_count !== 1 ? "s" : ""}{" "}
                        configured •{" "}
                        <strong className='text-emerald-600'>
                            {rulesData?.rules.filter(r => r.status === "active")
                                .length || 0}
                        </strong>{" "}
                        active
                    </span>
                </div>
                <Button
                    onClick={() => setAddDialogOpen(true)}
                    className='w-full sm:w-auto gap-2 bg-emerald-600 hover:bg-emerald-700 cursor-pointer'
                >
                    <Plus className='h-4 w-4' />
                    <span className='hidden sm:inline'>Add Access Rule</span>
                    <span className='sm:hidden'>Add Rule</span>
                </Button>
            </div>

            {/* Rules Error State */}
            {rulesError && (
                <div className='rounded-lg bg-destructive/10 p-4 sm:p-6'>
                    <p className='text-destructive text-sm sm:text-base'>
                        {rulesErrorMsg?.message ||
                            "Failed to load access rules"}
                    </p>
                </div>
            )}

            {/* Rules List */}
            {!rulesLoading && !rulesError && rulesData && (
                <div className='space-y-3 sm:space-y-4 mb-8'>
                    {rulesData.rules.length > 0 ? (
                        <>
                            {/* Info Banner */}
                            <div className='p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg mb-5 sm:mb-6'>
                                <div className='flex items-start gap-2 sm:gap-3'>
                                    <AlertCircle className='h-4 w-4 sm:h-5 sm:w-5 text-blue-600 dark:text-blue-400 flex-shrink-0' />
                                    <div className='text-xs sm:text-sm min-w-0 -mt-1'>
                                        <p className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E] mb-1'>
                                            Manage Bucket Access Rules
                                        </p>
                                        <p className='text-blue-700 dark:text-blue-300 text-sm sm:text-base'>
                                            Configure granular permissions for
                                            different prefixes and operations
                                            within this bucket.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {rulesData.rules.map(rule => (
                                <Card
                                    key={rule.id}
                                    className='border-1 hover:border-blue-300 transition-all duration-200'
                                >
                                    <CardHeader>
                                        <div className='flex flex-col sm:flex-row sm:items-start justify-between gap-3'>
                                            <div className='space-y-1 flex-1 min-w-0'>
                                                <div className='flex flex-wrap items-center gap-2'>
                                                    <CardTitle className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                                        {
                                                            rule.permission_display
                                                        }
                                                    </CardTitle>

                                                    <Badge
                                                        className={`ml-2 ${
                                                            rule.status ===
                                                            "active"
                                                                ? "bg-emerald-500 hover:bg-emerald-600"
                                                                : "bg-red-500 hover:bg-red-600"
                                                        } gap-1.5`}
                                                    >
                                                        <span className='h-2 w-2 rounded-full bg-white' />
                                                        {rule.status ===
                                                        "active"
                                                            ? "Active"
                                                            : "Suspended"}
                                                    </Badge>
                                                </div>

                                                <CardDescription className='text-sm sm:text-base text-gray-600'>
                                                    {rule.scope_display}
                                                </CardDescription>
                                            </div>

                                            {/* Actions */}
                                            <div className='flex items-center gap-1 flex-shrink-0'>
                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    onClick={() =>
                                                        handleEdit(rule)
                                                    }
                                                    className='h-8 w-8 sm:h-9 sm:w-9 cursor-pointer'
                                                    title='Edit rule'
                                                >
                                                    <Edit className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600' />
                                                </Button>

                                                {rule.status === "active" ? (
                                                    <Button
                                                        variant='ghost'
                                                        size='icon'
                                                        onClick={() =>
                                                            handleToggleStatus(
                                                                rule
                                                            )
                                                        }
                                                        className='h-8 w-8 sm:h-9 sm:w-9 cursor-pointer'
                                                        title='Suspend rule'
                                                    >
                                                        <Pause className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-orange-600' />
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        variant='ghost'
                                                        size='icon'
                                                        onClick={() =>
                                                            handleToggleStatus(
                                                                rule
                                                            )
                                                        }
                                                        className='h-8 w-8 sm:h-9 sm:w-9 cursor-pointer'
                                                        title='Resume rule'
                                                    >
                                                        <Play className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-600' />
                                                    </Button>
                                                )}

                                                <Button
                                                    variant='ghost'
                                                    size='icon'
                                                    onClick={() =>
                                                        handleDelete(rule)
                                                    }
                                                    className='h-8 w-8 sm:h-9 sm:w-9 cursor-pointer'
                                                    title='Delete rule'
                                                >
                                                    <Trash2 className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-destructive' />
                                                </Button>
                                            </div>
                                        </div>
                                    </CardHeader>

                                    <CardContent className='space-y-3'>
                                    
                                        {/* Timestamps */}
                                        <div className='flex flex-wrap gap-3 sm:gap-4 text-xs text-gray-600'>
                                            <span className='flex items-center gap-2 text-sm sm:text-base text-gray-600'>
                                                <CheckCircle2 className='h-5 w-5 text-emerald-600' />
                                                Created:{" "}
                                                {formatDate(rule.createdAt)}
                                            </span>
                                            {rule.updatedAt && (
                                                <span className='flex items-center gap-2 text-sm sm:text-base text-gray-600 ml-4'>
                                                    <Edit className='h-5 w-5 text-blue-600' />
                                                    Updated:{" "}
                                                    {formatDate(rule.updatedAt)}
                                                </span>
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </>
                    ) : (
                        <div className='text-center py-10 sm:py-12 px-4 border-2 border-dashed rounded-xl bg-muted/30'>
                            <Shield className='h-10 w-10 sm:h-12 sm:w-12 text-blue-800 mx-auto mb-3 sm:mb-4 opacity-50' />
                            <h3 className='font-semibold text-[#23272E] text-base sm:text-lg mb-2'>
                                No Access Rules Configured
                            </h3>
                            <p className='text-sm sm:text-base text-gray-600 mb-4'>
                                Create access rules to control what{" "}
                                <strong>{subuserUsername}</strong> can do with
                                this bucket
                            </p>
                            <Button
                                variant='outline'
                                onClick={() => setAddDialogOpen(true)}
                                className='gap-2 cursor-pointer'
                            >
                                <Plus className='h-4 w-4' />
                                Add Your First Rule
                            </Button>
                        </div>
                    )}
                </div>
            )}

            {/* Dialogs */}
            <EditAccessDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                rule={selectedRule}
                bucketName={bucketName}
                onSuccess={refetch}
                subuserUsername={subuserUsername}
            />

            <ToggleAccessDialog
                open={toggleDialogOpen}
                onOpenChange={setToggleDialogOpen}
                rule={selectedRule}
                onSuspend={confirmSuspend}
                onResume={confirmResume}
            />

            <DeleteAccessDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                rule={selectedRule}
                onConfirm={confirmDelete}
            />

            <AddAccessDialog
                open={addDialogOpen}
                onOpenChange={setAddDialogOpen}
                bucketName={bucketName}
                region={region}
                userId={rootUserId}
                subuserKCId={subuserData.KC_id}
                subuserUsername={subuserUsername}
                onSuccess={async () => {
                    await queryClient.invalidateQueries({
                        queryKey: ["subusers", rootUserId], 
                    });
                    refetch();
                }}
            />
        </div>
    );
}
