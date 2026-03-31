"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Loader2,
    Plus,
    Search,
    Shield,
    Trash2,
    Pencil,
    Pause,
    Play,
    X,
    Filter,
    FolderTree,
    FolderPlus,
    ChevronDown,
    Database,
} from "lucide-react";

import { PolicyCard } from "@/components/policies/PolicyCard";
import { EditPolicyDialog } from "@/components/policies/EditPolicyDialog";
import { createFolder, getObjects } from "@/lib/api";
import {
    useInfiniteAccessPolicies,
    useDeleteAccessPolicy,
    useSuspendAccessPolicy,
    useResumeAccessPolicy,
    useUpdateAccessPolicy,
} from "@/hooks/use-access-policies";
import { useBuckets } from "@/hooks/use-buckets";
import type { AccessRule, UpdateAccessRulePayload } from "@/types/access";
import { SuspendPolicyDialog } from "./suspend-policy";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { useUserAccess } from "@/hooks/use-account-status";

interface PoliciesClientProps {
    userId: string;
}

type StatusFilter = "all" | "active" | "suspended" | "expired";

type BucketOption = {
    name: string;
    region: string;
};

const PAGE_SIZE = 6;

function regionLabel(region: string) {
    const regionMap: Record<string, string> = {
        idr01: "Indore",
        // bom01: "Mumbai",
    };
    return regionMap[region] || region;
}

// ─── Skeleton ────────────────────────────────────────────────────────────────

export function PoliciesPageSkeleton() {
    return (
        <div className='space-y-4 sm:space-y-6 py-3 sm:py-6'>
            <section className='rounded-xl border-2 bg-card shadow-sm p-3 sm:p-5'>
                <div className='mb-3 sm:mb-4 flex items-center gap-2'>
                    <Skeleton className='h-6 w-6 sm:h-7 sm:w-7 rounded-lg' />
                    <Skeleton className='h-4 w-14 sm:w-16' />
                </div>
                <div className='grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12'>
                    <div className='sm:col-span-2 lg:col-span-4'>
                        <Skeleton className='h-9 sm:h-10 w-full rounded-md' />
                    </div>
                    <div className='sm:col-span-2 lg:col-span-5'>
                        <Skeleton className='h-9 sm:h-10 w-full rounded-md' />
                    </div>
                    <div className='sm:col-span-1 lg:col-span-2'>
                        <Skeleton className='h-9 sm:h-10 w-full rounded-md' />
                    </div>
                    <div className='sm:col-span-1 lg:col-span-1'>
                        <Skeleton className='h-9 sm:h-10 w-full rounded-md' />
                    </div>
                </div>
            </section>

            <section className='rounded-xl border-2 bg-card shadow-sm p-3 sm:p-5'>
                <div className='mb-4 sm:mb-5 flex items-center gap-2 sm:gap-3'>
                    <Skeleton className='h-8 w-8 sm:h-10 sm:w-10 rounded-lg flex-shrink-0' />
                    <div className='space-y-1 sm:space-y-2'>
                        <Skeleton className='h-4 sm:h-5 w-28 sm:w-36' />
                        <Skeleton className='h-3 sm:h-4 w-40 sm:w-52' />
                    </div>
                </div>
                <div className='mb-2 sm:mb-3 flex items-center justify-between'>
                    <Skeleton className='h-4 w-24 sm:w-28' />
                </div>
                <div className='grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-3'>
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className='rounded-xl border-2 p-3 sm:p-4 space-y-2 sm:space-y-3'>
                            <div className='flex items-start justify-between gap-2'>
                                <div className='space-y-1 sm:space-y-2 flex-1'>
                                    <Skeleton className='h-4 sm:h-5 w-3/4' />
                                    <Skeleton className='h-3 sm:h-4 w-1/2' />
                                </div>
                                <Skeleton className='h-4 sm:h-5 w-12 sm:w-16 rounded-full' />
                            </div>
                            <div className='grid grid-cols-2 gap-1 sm:gap-2'>
                                <Skeleton className='h-12 sm:h-14 w-full rounded-lg' />
                                <Skeleton className='h-12 sm:h-14 w-full rounded-lg' />
                            </div>
                            <div className='flex items-center gap-1 sm:gap-2 pt-1'>
                                <Skeleton className='h-3 w-3 sm:h-4 sm:w-4 rounded' />
                                <Skeleton className='h-3 sm:h-4 w-20 sm:w-24' />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Pagination skeleton */}
                <div className='mt-4 flex items-center justify-between border-t pt-4'>
                    <Skeleton className='h-8 w-20 sm:w-24 rounded-md' />
                    <div className='flex items-center gap-1'>
                        <Skeleton className='h-8 w-8 rounded-md' />
                        <Skeleton className='h-8 w-8 rounded-md' />
                        <Skeleton className='h-8 w-8 rounded-md' />
                    </div>
                    <Skeleton className='h-8 w-14 sm:w-16 rounded-md' />
                </div>
            </section>
        </div>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function PoliciesClient({ userId }: PoliciesClientProps) {
    const router = useRouter();
    const { status: accountStatus, loading: contextLoading } = useUserAccess();
    const isSuspended = accountStatus === "suspended";


    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [selectedBucket, setSelectedBucket] = useState<string>("");
    const [selectedRegion, setSelectedRegion] = useState<string>("");
    const [selectedRule, setSelectedRule] = useState<AccessRule | null>(null);
    const [pendingDelete, setPendingDelete] = useState<AccessRule | null>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [page, setPage] = useState(1); // ← FE pagination current page
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [bucketPickerOpen, setBucketPickerOpen] = useState(false);
    const [confirmState, setConfirmState] = useState<{
        open: boolean;
        title: string;
        description: string;
        confirmText?: string;
        highlightedPaths?: string[];
    }>({
        open: false,
        title: "",
        description: "",
        confirmText: "Create",
        highlightedPaths: [],
    });
    const [pendingSuspend, setPendingSuspend] = useState<AccessRule | null>(null);

    const confirmResolver = useRef<((value: boolean) => void) | null>(null);

    const { data: bucketsData, isLoading: bucketsLoading } = useBuckets(userId, ["idr01"]);

    const buckets = useMemo(() => {
        if (!bucketsData) return [];
        return bucketsData.map(b => ({ name: b.name, region: b.region || "idr01" }));
    }, [bucketsData]);

    const selectedBucketOption = useMemo(() => {
        if (!selectedBucket) return null;
        return buckets.find(b => b.name === selectedBucket && b.region === selectedRegion) || null;
    }, [buckets, selectedBucket, selectedRegion]);

    const {
        data: pagedRules,
        isLoading: rulesLoading,
        hasNextPage,
        fetchNextPage,
        isFetchingNextPage,
        refetch,
    } = useInfiniteAccessPolicies({
        bucket_name: selectedBucket || undefined,
        bucket_region: selectedBucket ? selectedRegion : undefined,
        status: statusFilter,
        q: search.trim() || undefined,
        limit: PAGE_SIZE,
    });

    // ── Refresh event from header button ─────────────────────────────────────
    useEffect(() => {
        const handleRefresh = async () => {
            setIsRefreshing(true);
            await refetch();
            setIsRefreshing(false);
        };
        window.addEventListener("policies.refresh", handleRefresh);
        return () => window.removeEventListener("policies.refresh", handleRefresh);
    }, [refetch]);

    // ── Flatten all fetched pages into one deduplicated array ─────────────────
    const allRules = useMemo(() => {
        const seen = new Set<string>();
        const flattened = pagedRules?.pages.flatMap(p => p.items) ?? [];
        return flattened.filter(rule => {
            if (seen.has(rule.id)) return false;
            seen.add(rule.id);
            return true;
        });
    }, [pagedRules]);

    // ── Reset page to 1 when refetch shrinks pages back (e.g. after refresh) ─
    useEffect(() => {
        const newTotalPages = Math.max(1, Math.ceil(allRules.length / PAGE_SIZE));
        if (page > newTotalPages) {
            setPage(1);
        }
    }, [allRules.length, page]);

    // ── When navigating to last fetched page, fetch more from API if available ─
    useEffect(() => {
        const lastFetchedPage = Math.ceil(allRules.length / PAGE_SIZE);
        if (page >= lastFetchedPage && hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [page, allRules.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

    // ── Current page slice ────────────────────────────────────────────────────
    const rules = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return allRules.slice(start, start + PAGE_SIZE);
    }, [allRules, page]);

    // Total pages known so far (may grow as more pages are fetched from API)
    const totalKnownPages = Math.max(1, Math.ceil(allRules.length / PAGE_SIZE));
    const hasFilters = Boolean(search.trim() || selectedBucket || statusFilter !== "all");

    // ── Reset to page 1 when filters change ──────────────────────────────────
    useEffect(() => {
        setPage(1);
    }, [search, statusFilter, selectedBucket, selectedRegion]);

    // ── Deselect if selected rule not on current page ─────────────────────────
    useEffect(() => {
        if (!rules.length) {
            setSelectedRule(null);
            setIsEditing(false);
            return;
        }
        if (selectedRule && !rules.some(r => r.id === selectedRule.id)) {
            setSelectedRule(null);
            setIsEditing(false);
        }
    }, [rules, selectedRule]);

    const deleteMutation = useDeleteAccessPolicy();
    const suspendMutation = useSuspendAccessPolicy();
    const resumeMutation = useResumeAccessPolicy();
    const updateMutation = useUpdateAccessPolicy();

    const handleBucketChange = (bucket: BucketOption | null) => {
        if (!bucket) {
            setSelectedBucket("");
            setSelectedRegion("");
            setSelectedRule(null);
            setIsEditing(false);
            setBucketPickerOpen(false);
            return;
        }
        setSelectedBucket(bucket.name);
        setSelectedRegion(bucket.region);
        setSelectedRule(null);
        setIsEditing(false);
        setBucketPickerOpen(false);
    };

    const clearFilters = () => {
        setSearch("");
        setStatusFilter("all");
        setSelectedBucket("");
        setSelectedRegion("");
        setSelectedRule(null);
        setIsEditing(false);
        setBucketPickerOpen(false);
    };

    const askForConfirmation = (
        title: string,
        description: string,
        confirmText = "Create",
        highlightedPaths: string[] = []
    ) =>
        new Promise<boolean>(resolve => {
            confirmResolver.current = resolve;
            setConfirmState({ open: true, title, description, confirmText, highlightedPaths });
        });

    const resolveConfirmation = (value: boolean) => {
        setConfirmState(prev => ({ ...prev, open: false }));
        if (confirmResolver.current) {
            confirmResolver.current(value);
            confirmResolver.current = null;
        }
    };

    const ensurePrefixFoldersForRule = async (
        bucketName: string,
        bucketRegion: string,
        resources: string[]
    ) => {
        if (!resources.length) return true;
        const missingFolders: string[] = [];
        for (const rawPrefix of resources) {
            const prefix = rawPrefix.trim();
            if (!prefix) continue;
            const listResult = await getObjects(userId, bucketRegion, bucketName, prefix, 1);
            const hasAnyItem = Array.isArray(listResult.items) && listResult.items.length > 0;
            if (!hasAnyItem) missingFolders.push(prefix);
        }
        if (missingFolders.length === 0) return true;
        const shouldCreate = await askForConfirmation(
            "Create Missing Folders?",
            "These folders do not exist yet. Create them now.",
            "Create Folders",
            missingFolders
        );
        if (!shouldCreate) return false;
        for (const folderPath of missingFolders) {
            await createFolder(userId, bucketRegion, bucketName, folderPath);
        }
        return true;
    };

    const handleUpdatePolicy = async (ruleId: string, updates: UpdateAccessRulePayload) => {
        if (!selectedRule) return;
        if (updates.scope_type === "prefix") {
            const resources = Array.isArray(updates.resources) ? updates.resources : [];
            const ready = await ensurePrefixFoldersForRule(
                selectedRule.bucket_name, selectedRule.bucket_region, resources
            );
            if (!ready) return;
        }
        const updated = await updateMutation.mutateAsync({
            ruleId,
            payload: { ...updates, bucket_name: selectedRule.bucket_name, bucket_region: selectedRule.bucket_region },
        });
        setSelectedRule(updated);
        setIsEditing(false);
    };

    const handleSuspend = async (rule: AccessRule) => {
        await suspendMutation.mutateAsync({ ruleId: rule.id, bucket: rule.bucket_name, region: rule.bucket_region });
        if (selectedRule?.id === rule.id) setSelectedRule(prev => prev ? { ...prev, status: "suspended" } : prev);
        await refetch();
    };

    const handleResume = async (rule: AccessRule) => {
        await resumeMutation.mutateAsync({ ruleId: rule.id, bucket: rule.bucket_name, region: rule.bucket_region });
        if (selectedRule?.id === rule.id) setSelectedRule(prev => prev ? { ...prev, status: "active" } : prev);
        await refetch();
    };

    const handleDelete = async () => {
        if (!pendingDelete) return;
        await deleteMutation.mutateAsync({ ruleId: pendingDelete.id, bucket: pendingDelete.bucket_name, region: pendingDelete.bucket_region });
        setPendingDelete(null);
        setSelectedRule(null);
        setIsEditing(false);
        await refetch();
    };

    const isLoadingState = rulesLoading || bucketsLoading || isRefreshing || contextLoading;

    if (isSuspended) {
    return (
        <div className='space-y-4 sm:space-y-6 py-3 sm:py-6'>
            <div className='bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col'>
                <div className='px-3 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-4 md:py-5 flex items-center border-b border-gray-200 bg-white'>
                    <h2 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                        Access Policies
                    </h2>
                </div>
                <div className='flex-1 flex items-center justify-center p-12'>
                    <div className='text-center max-w-sm mx-auto'>
                        <div className='h-20 w-20 rounded-xl bg-blue-50 flex items-center justify-center mx-auto mb-4'>
                            <Shield className='h-10 w-10 text-blue-500' />
                        </div>
                        <h3 className='text-lg font-semibold text-gray-700 mb-2'>
                            Your account is inactive
                        </h3>
                        <p className='text-sm text-gray-500'>
                            Please complete the payment process to activate your account and access your policies.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

    return (
        <div className='space-y-4 sm:space-y-6 py-3 sm:py-6'>
            {/* ── Filters ─────────────────────────────────────────────────────── */}
            <section className='rounded-xl border-2 shadow-sm p-3 sm:p-5'>
                <div className='mb-3 sm:mb-4 flex items-center gap-2 text-sm font-medium text-[#23272E]'>
                    <div className='h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0'>
                        <Filter className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-white' />
                    </div>
                    <h3 className='text-base sm:text-lg md:text-xl lg:text-2xl font-semibold text-[#23272E]'>Filters</h3>
                    {hasFilters && (
                        <Badge variant='secondary' className='ml-1 text-xs sm:text-sm'>Applied</Badge>
                    )}
                </div>

                <div className='grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12'>
                    <div className='sm:col-span-2 lg:col-span-4 min-w-0'>
                        <Popover open={bucketPickerOpen} onOpenChange={setBucketPickerOpen}>
                            <PopoverTrigger asChild>
                                <Button
                                    variant='outline'
                                    disabled={bucketsLoading}
                                    className='w-full justify-between h-9 sm:h-10 px-2 sm:px-3 cursor-pointer'
                                >
                                    {selectedBucketOption ? (
                                        <div className='flex items-center gap-1 min-w-0 max-w-full'>
                                            <span className='font-medium text-[#23272E] truncate'>{selectedBucketOption.name}</span>
                                            <span className='text-xs text-muted-foreground flex-shrink-0 hidden xs:inline'>
                                                ({regionLabel(selectedBucketOption.region)})
                                            </span>
                                        </div>
                                    ) : (
                                        <span className='text-muted-foreground truncate'>All buckets</span>
                                    )}
                                    <ChevronDown className={cn("ml-1 sm:ml-3 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-muted-foreground transition-transform", bucketPickerOpen && "rotate-180")} />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className='w-[calc(50vw-16px)] sm:w-[450px] p-0 bg-slate-900' align='start' sideOffset={5}>
                                <Command>
                                    <CommandInput placeholder='Search buckets...' className='h-9' />
                                    <CommandList>
                                        <CommandEmpty className='py-3 text-sm'>No bucket found.</CommandEmpty>
                                        <CommandGroup heading='Buckets'>
                                            {buckets.map(bucket => (
                                                <CommandItem
                                                    key={`${bucket.name}-${bucket.region}`}
                                                    value={`${bucket.name}::${bucket.region}`}
                                                    onSelect={() => { handleBucketChange(bucket); setBucketPickerOpen(false); }}
                                                    className='cursor-pointer py-2 sm:py-1.5'
                                                >
                                                    <Database className='mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500 flex-shrink-0' />
                                                    <span className='font-medium truncate max-w-[180px] sm:max-w-[300px]'>{bucket.name}</span>
                                                    <span className='ml-auto text-xs text-muted-foreground flex-shrink-0'>{regionLabel(bucket.region)}</span>
                                                </CommandItem>
                                            ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className='relative sm:col-span-2 lg:col-span-5'>
                        <Search className='absolute left-2.5 sm:left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground' />
                        <Input
                            placeholder='Search by name, bucket or action...'
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className='pl-8 sm:pl-10 h-9 sm:h-10 text-sm'
                        />
                    </div>

                    <div className='sm:col-span-1 lg:col-span-2'>
                        <Select value={statusFilter} onValueChange={v => setStatusFilter(v as StatusFilter)}>
                            <SelectTrigger className='h-9 sm:h-10 text-sm'>
                                <SelectValue placeholder='Status' />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value='all' className='text-sm'>All statuses</SelectItem>
                                <SelectItem value='active' className='text-sm'>Active</SelectItem>
                                <SelectItem value='suspended' className='text-sm'>Suspended</SelectItem>
                                <SelectItem value='expired' className='text-sm'>Expired</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className='sm:col-span-1 lg:col-span-1'>
                        <Button variant='outline' className='w-full h-9 sm:h-10 text-sm' onClick={clearFilters} disabled={!hasFilters}>
                            Clear
                        </Button>
                    </div>
                </div>
            </section>

            {/* ── Results ─────────────────────────────────────────────────────── */}
            <section className='rounded-xl border-2 bg-card shadow-sm p-3 sm:p-5'>
                <div className='mb-2 sm:mb-3 flex items-center gap-2 sm:gap-3'>
                    <div className='h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0'>
                        <Shield className='h-4 w-4 sm:h-5 sm:w-5 text-white' />
                    </div>
                    <div className='min-w-0'>
                        <h2 className='text-base sm:text-lg md:text-xl lg:text-2xl font-semibold text-[#23272E] mt-1 sm:mt-2 truncate'>
                            Access Policies
                        </h2>
                        <p className='text-xs sm:text-sm text-gray-600 truncate'>Manage bucket and object-level access rules</p>
                    </div>
                </div>

                {isLoadingState ? (
                    <div className='space-y-3 sm:space-y-4'>
                        <div className='flex items-center justify-between'>
                            <Skeleton className='h-4 w-24 sm:w-28' />
                        </div>
                        <div className='grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-3'>
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className='rounded-xl border-2 p-3 sm:p-4 space-y-2 sm:space-y-3'>
                                    <div className='flex items-start justify-between gap-2'>
                                        <div className='space-y-1 sm:space-y-2 flex-1 min-w-0'>
                                            <Skeleton className='h-4 sm:h-5 w-3/4' />
                                            <Skeleton className='h-3 sm:h-4 w-1/2' />
                                        </div>
                                        <Skeleton className='h-4 sm:h-5 w-12 sm:w-16 rounded-full flex-shrink-0' />
                                    </div>
                                    <div className='grid grid-cols-2 gap-1 sm:gap-2'>
                                        <Skeleton className='h-12 sm:h-14 w-full rounded-lg' />
                                        <Skeleton className='h-12 sm:h-14 w-full rounded-lg' />
                                    </div>
                                    <div className='flex items-center gap-1 sm:gap-2 pt-1'>
                                        <Skeleton className='h-3 w-3 sm:h-4 sm:w-4 rounded' />
                                        <Skeleton className='h-3 sm:h-4 w-20 sm:w-24' />
                                    </div>
                                </div>
                            ))}
                        </div>
                        {/* Pagination skeleton */}
                        <div className='mt-4 flex items-center justify-end gap-2 border-t pt-4'>
                            <Skeleton className='h-8 w-20 sm:w-24 rounded-md' />
                            <div className='flex items-center gap-1'>
                                <Skeleton className='h-8 w-8 rounded-md' />
                                <Skeleton className='h-8 w-8 rounded-md' />
                                <Skeleton className='h-8 w-8 rounded-md' />
                            </div>
                            <Skeleton className='h-8 w-14 sm:w-16 rounded-md' />
                        </div>
                    </div>
                ) : allRules.length === 0 ? (
                    <div className='rounded-xl border-2 border-dashed bg-muted/20 px-3 sm:px-4 py-8 sm:py-16 text-center'>
                        <div className='mx-auto mb-3 sm:mb-4 h-12 w-12 sm:h-14 sm:w-14 rounded-xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center'>
                            <Shield className='h-6 w-6 sm:h-7 sm:w-7 text-blue-500' />
                        </div>
                        <h3 className='mb-1 text-base sm:text-lg md:text-xl font-semibold text-[#23272E]'>No policies found</h3>
                        <p className='mx-auto mb-3 max-w-lg text-xs sm:text-sm text-gray-600'>
                            {selectedBucket
                                ? `No policies matched for "${selectedBucket}" in ${regionLabel(selectedRegion)}.`
                                : "Create a policy to control bucket and object-level access across your storage."}
                        </p>
                        <div className='flex flex-wrap items-center justify-center gap-2'>
                            <Button
                                className='bg-blue-500 hover:bg-blue-600 text-white cursor-pointer h-8 sm:h-10 text-xs sm:text-sm'
                                onClick={() => router.push("/policies/create")}
                            >
                                <Plus className='h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2' />
                                Create your first access policy
                            </Button>
                            {hasFilters && (
                                <Button className='cursor-pointer h-8 sm:h-10 text-xs sm:text-sm' variant='outline' onClick={clearFilters}>
                                    Clear filters
                                </Button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className={selectedRule ? "grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-5" : ""}>
                        {/* Cards column */}
                        <div className={selectedRule ? "lg:col-span-2 2xl:col-span-2 min-w-0" : "space-y-3 sm:space-y-4"}>
                            {/* Count + page info + bucket badge */}
                            <div className='mb-2 sm:mb-3 flex flex-col xs:flex-row xs:items-center justify-between gap-2'>
                                {selectedBucket && (
                                    <Badge variant='outline' className='text-xs sm:text-sm w-fit truncate max-w-[200px] xs:max-w-none'>
                                        <span className='truncate'>{selectedBucket}</span>
                                        <span className='hidden xs:inline'> &mdash; </span>
                                        <span className='xs:inline-block text-xs sm:text-xs ml-1'>({regionLabel(selectedRegion)})</span>
                                    </Badge>
                                )}
                            </div>

                            {/* Cards */}
                            <div className={
                                selectedRule
                                    ? "space-y-2 sm:space-y-3"
                                    : "grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-3"
                            }>
                                {rules.map(rule => (
                                    <PolicyCard
                                        className='cursor-pointer'
                                        key={rule.id}
                                        rule={rule}
                                        onSelect={clicked => { setSelectedRule(clicked); setIsEditing(false); }}
                                        isSelected={selectedRule?.id === rule.id}
                                    />
                                ))}
                            </div>

                            {/* ── Pagination controls ────────────────────────────────── */}
                            {totalKnownPages > 1 && (
                                <div className='mt-4 flex items-center justify-end gap-2 border-t pt-4'>
                                    {/* Prev */}
                                    <Button
                                        variant='outline'
                                        size='sm'
                                        className='cursor-pointer flex items-center gap-1 text-xs sm:text-sm h-8 px-2 sm:px-3'
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                    >
                                        Previous
                                    </Button>

                                    {/* Page numbers with smart ellipsis */}
                                    <div className='flex items-center gap-0.5 sm:gap-1'>
                                        {(() => {
                                            const total = totalKnownPages;
                                            const buttons: React.ReactNode[] = [];

                                            const addButton = (i: number) => {
                                                buttons.push(
                                                    <Button
                                                        key={i}
                                                        variant={page === i ? "default" : "outline"}
                                                        size='sm'
                                                        onClick={() => setPage(i)}
                                                        className={cn(
                                                            "cursor-pointer font-medium text-xs sm:text-sm h-8 px-1.5 sm:px-3",
                                                            page === i && "bg-blue-600 hover:bg-blue-700 text-white"
                                                        )}
                                                    >
                                                        {i}
                                                    </Button>
                                                );
                                            };

                                            const addDots = (key: string) => {
                                                buttons.push(
                                                    <span key={key} className='px-1 sm:px-2 text-gray-400 text-xs sm:text-sm select-none'>
                                                        ...
                                                    </span>
                                                );
                                            };

                                            if (total <= 5) {
                                                for (let i = 1; i <= total; i++) addButton(i);
                                                return buttons;
                                            }

                                            addButton(1);

                                            if (page > 3) addDots("dots-left");

                                            const start = Math.max(2, page - 1);
                                            const end = Math.min(total - 1, page + 1);
                                            for (let i = start; i <= end; i++) addButton(i);

                                            if (page < total - 2) addDots("dots-right");

                                            addButton(total);

                                            return buttons;
                                        })()}

                                        {/* Spinner while fetching next API page */}
                                        {isFetchingNextPage && (
                                            <Loader2 className='h-3.5 w-3.5 animate-spin text-muted-foreground ml-1' />
                                        )}
                                    </div>

                                    {/* Next */}
                                    <Button
                                        variant='outline'
                                        size='sm'
                                        className='cursor-pointer flex items-center gap-1 text-xs sm:text-sm h-8 px-2 sm:px-3'
                                        onClick={() => setPage(p => p + 1)}
                                        disabled={page >= totalKnownPages && !hasNextPage}
                                    >
                                        Next
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* ── Detail pane ─────────────────────────────────────────── */}
                        {selectedRule && (
                            <div className='lg:col-span-1 2xl:col-span-3'>
                                <div className='sticky top-3 sm:top-5 rounded-xl border-2 bg-background shadow-sm p-3 sm:p-5'>
                                    {isEditing ? (
                                        <EditPolicyDialog
                                            rule={selectedRule}
                                            isSaving={updateMutation.isPending}
                                            onCancel={() => setIsEditing(false)}
                                            onSave={handleUpdatePolicy}
                                        />
                                    ) : (
                                        <div className='space-y-4 sm:space-y-5'>
                                            <div className='flex items-start justify-between gap-2 sm:gap-3 pb-3 sm:pb-4 border-b'>
                                                <div className='flex items-start gap-2 sm:gap-3 min-w-0'>
                                                    <div className='h-8 w-8 sm:h-10 sm:w-10 rounded-lg bg-blue-500 flex items-center justify-center flex-shrink-0 mt-0.5'>
                                                        <Shield className='h-4 w-4 sm:h-5 sm:w-5 text-white' />
                                                    </div>
                                                    <div className='min-w-0'>
                                                        <h3 className='text-sm sm:text-base font-semibold text-[#23272E] truncate max-w-[150px] sm:max-w-[200px] md:max-w-[250px]'>
                                                            {selectedRule.notes || selectedRule.permission_preset || "Policy"}
                                                        </h3>
                                                        <p className='text-xs sm:text-sm text-gray-600 truncate'>
                                                            {selectedRule.bucket_name} &mdash; {regionLabel(selectedRule.bucket_region)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className='flex items-center gap-1 sm:gap-2 flex-shrink-0'>
                                                    <Badge className={cn("text-xs whitespace-nowrap",
                                                        selectedRule.status === "active" ? "bg-emerald-500 hover:bg-emerald-600 text-white"
                                                        : selectedRule.status === "suspended" ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                                    )}>
                                                        <span className='h-1.5 w-1.5 rounded-full bg-current mr-1 inline-block' />
                                                        {selectedRule.status.charAt(0).toUpperCase() + selectedRule.status.slice(1)}
                                                    </Badge>
                                                    <Button
                                                        variant='ghost' size='icon'
                                                        className='cursor-pointer rounded-full hover:bg-accent h-7 w-7 sm:h-8 sm:w-8'
                                                        onClick={() => { setSelectedRule(null); setIsEditing(false); }}
                                                        aria-label='Close details'
                                                    >
                                                        <X className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className='grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 2xl:grid-cols-2'>
                                                <div className='rounded-lg border bg-muted/50 p-2 sm:p-3'>
                                                    <p className='mb-1 text-xs text-gray-600'>Effect</p>
                                                    <p className='font-semibold text-sm sm:text-base text-[#23272E] truncate'>{selectedRule.effect}</p>
                                                </div>
                                                <div className='rounded-lg border bg-muted/50 p-2 sm:p-3'>
                                                    <p className='mb-1 text-xs text-gray-600'>Scope</p>
                                                    <p className='font-semibold text-sm sm:text-base text-[#23272E] truncate'>
                                                        {selectedRule.scope_type === "bucket" ? "Entire bucket" : "Prefix"}
                                                    </p>
                                                </div>
                                                <div className='rounded-lg border bg-muted/50 p-2 sm:p-3 sm:col-span-2 lg:col-span-1 2xl:col-span-2'>
                                                    <p className='mb-1 text-xs text-gray-600'>Grantee</p>
                                                    <p className='font-semibold text-sm sm:text-base text-[#23272E] truncate'>
                                                        {selectedRule.grantee_type === "public"
                                                            ? "Anyone (Public)"
                                                            : selectedRule.grantee_display_name ||
                                                              selectedRule.grantee_display ||
                                                              (selectedRule.grantee_type === "subuser" ? "Subuser" : "External principal")}
                                                    </p>
                                                </div>
                                            </div>

                                            <div>
                                                <p className='mb-1 sm:mb-2 text-sm sm:text-base font-semibold text-[#23272E]'>Resources</p>
                                                <div className='rounded-lg border bg-muted/50 p-2 sm:p-3'>
                                                    {selectedRule.scope_type === "bucket" ? (
                                                        <div className='flex items-center gap-2 text-xs sm:text-sm text-gray-600'>
                                                            <FolderTree className='h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500 flex-shrink-0' />
                                                            <span className='truncate'>Entire bucket</span>
                                                        </div>
                                                    ) : (
                                                        <div className='flex flex-wrap gap-1 sm:gap-2'>
                                                            {(selectedRule.resources || []).map(resource => (
                                                                <Badge key={resource} variant='secondary' className='font-mono text-xs sm:text-sm max-w-full truncate'>
                                                                    <span className='truncate'>{resource}</span>
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div>
                                                <p className='mb-1 sm:mb-2 text-sm sm:text-base font-semibold text-[#23272E]'>
                                                    Actions ({selectedRule.actions.length})
                                                </p>
                                                <div className='max-h-40 sm:max-h-56 space-y-1 overflow-auto rounded-lg border bg-muted/50 p-2 sm:p-3'>
                                                    {selectedRule.actions.map(action => (
                                                        <div key={action} className='rounded border bg-background px-1.5 sm:px-2 py-1 font-mono text-xs sm:text-sm text-[#23272E] truncate'>
                                                            {action}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className='flex flex-wrap gap-1.5 sm:gap-2 border-t pt-3 sm:pt-4'>
                                                <Button className='cursor-pointer bg-blue-600 hover:bg-blue-700 text-white h-8 sm:h-9 text-xs sm:text-sm flex-1 sm:flex-none' onClick={() => setIsEditing(true)}>
                                                    <Pencil className='h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2' /><span className='truncate'>Edit</span>
                                                </Button>
                                                {selectedRule.status === "active" ? (
                                                    <Button className='cursor-pointer bg-orange-600 hover:bg-orange-700 text-white h-8 sm:h-9 text-xs sm:text-sm flex-1 sm:flex-none' onClick={() => setPendingSuspend(selectedRule)}>
                                                        <Pause className='h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2' /><span className='truncate'>Suspend</span>
                                                    </Button>
                                                ) : (
                                                    <Button className='cursor-pointer bg-green-600 hover:bg-green-700 text-white h-8 sm:h-9 text-xs sm:text-sm flex-1 sm:flex-none' onClick={() => setPendingSuspend(selectedRule)}>
                                                        <Play className='h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2' /><span className='truncate'>Resume</span>
                                                    </Button>
                                                )}
                                                <Button className='cursor-pointer bg-red-600 hover:bg-red-700 transition-all duration-200 text-white h-8 sm:h-9 text-xs sm:text-sm flex-1 sm:flex-none' onClick={() => setPendingDelete(selectedRule)}>
                                                    <Trash2 className='h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2' /><span className='truncate'>Delete</span>
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </section>

            {/* ── Suspend / Resume dialog ── */}
            <SuspendPolicyDialog
                open={Boolean(pendingSuspend)}
                onOpenChange={open => !open && setPendingSuspend(null)}
                rule={pendingSuspend}
                isPending={suspendMutation.isPending || resumeMutation.isPending}
                onConfirm={async () => {
                    if (!pendingSuspend) return;
                    if (pendingSuspend.status === "active") await handleSuspend(pendingSuspend);
                    else await handleResume(pendingSuspend);
                    setPendingSuspend(null);
                }}
            />

            {/* ── Delete dialog ── */}
            <Dialog open={Boolean(pendingDelete)} onOpenChange={open => !open && setPendingDelete(null)}>
                <DialogContent className='[&>button]:cursor-pointer sm:max-w-xl w-[95%] rounded-2xl px-3 py-5 sm:p-8 transition-all duration-300 max-h-[90vh] overflow-y-auto'>
                    <div className='flex justify-center mb-3 sm:mb-6'>
                        <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg'>
                            <Trash2 className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                        </div>
                    </div>
                    <DialogHeader>
                        <DialogTitle className='text-center text-lg sm:text-xl md:text-2xl font-semibold text-gray-900'>Delete Policy</DialogTitle>
                        <DialogDescription className='text-center text-gray-700 mt-2 sm:mt-3 leading-relaxed text-xs sm:text-sm md:text-base'>
                            Are you sure you want to delete this access policy? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className='mt-4 sm:mt-8 flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 px-1 sm:px-2'>
                        <Button variant='outline' onClick={() => setPendingDelete(null)} disabled={deleteMutation.isPending}
                            className='cursor-pointer flex-1 h-10 sm:h-11 md:h-12 rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50 transition-all duration-200'>
                            Cancel
                        </Button>
                        <Button variant='destructive' onClick={handleDelete} disabled={deleteMutation.isPending}
                            className='cursor-pointer flex-1 h-10 sm:h-11 md:h-12 rounded-xl text-sm sm:text-base font-semibold bg-red-600 hover:bg-red-700 text-white transition-all duration-200'>
                            {deleteMutation.isPending ? (
                                <><Loader2 className='mr-1 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin' /><span className='truncate'>Deleting...</span></>
                            ) : (
                                <><Trash2 className='mr-1 sm:mr-2 h-4 w-4 sm:h-5 sm:w-5' /><span className='truncate'>Delete</span></>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Generic confirm dialog ── */}
            <Dialog open={confirmState.open} onOpenChange={open => { if (!open) resolveConfirmation(false); }}>
                <DialogContent className='[&>button]:cursor-pointer sm:max-w-[480px] max-w-[95%] rounded-xl p-3 sm:p-6' onOpenAutoFocus={e => e.preventDefault()}>
                    <div className='flex justify-center'>
                        <div className='w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg'>
                            <FolderPlus className='w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-white' />
                        </div>
                    </div>
                    <DialogHeader className='space-y-1 sm:space-y-2'>
                        <DialogTitle className='text-center text-lg sm:text-xl md:text-2xl font-semibold'>{confirmState.title}</DialogTitle>
                        <DialogDescription className='text-center text-xs sm:text-sm text-gray-600'>{confirmState.description}</DialogDescription>
                    </DialogHeader>
                    {confirmState.highlightedPaths && confirmState.highlightedPaths.length > 0 && (
                        <div className='space-y-1 sm:space-y-2'>
                            <Label className='text-xs sm:text-sm font-semibold text-gray-700'>Folder Path:</Label>
                            <div className='rounded-lg border-2 border-amber-200 bg-amber-50/50 p-2 sm:p-3 space-y-1'>
                                {confirmState.highlightedPaths.map(path => (
                                    <div key={path} className='font-mono text-xs sm:text-sm bg-white border border-amber-300 rounded-md px-2 sm:px-3 py-1.5 sm:py-2 text-amber-900 flex items-center gap-1 sm:gap-2'>
                                        <FolderPlus className='w-3 h-3 sm:w-4 sm:h-4 text-amber-600 flex-shrink-0' />
                                        <span className='truncate'>{path}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <DialogFooter className='flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-2 sm:mt-4'>
                        <Button variant='outline' onClick={() => resolveConfirmation(false)}
                            className='cursor-pointer w-full sm:flex-1 h-8 sm:h-9 md:h-10 text-xs sm:text-sm font-semibold border-2 hover:bg-gray-50'>
                            Cancel
                        </Button>
                        <Button onClick={() => resolveConfirmation(true)}
                            className='cursor-pointer w-full sm:flex-1 h-8 sm:h-9 md:h-10 text-xs sm:text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white'>
                            <FolderPlus className='mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4' />
                            <span className='truncate'>{confirmState.confirmText || "Confirm"}</span>
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}