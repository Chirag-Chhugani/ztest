"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type RefObject,
    type SetStateAction,
} from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
    ChevronDown,
    Filter,
    SortDesc,
    FolderOpen,
    HardDrive,
    Package,
    Search,
    Inbox,
    AlertTriangle,
    Info,
} from "lucide-react";

import { useMediaBuckets } from "@/hooks/use-media-buckets";
import type { MediaBucket } from "@/lib/media-api";
import { useUserAccess } from "@/hooks/use-account-status";

/* -------------------- Types -------------------- */

type Props = {
    userId: string;
    regions: string[];
};

type EgressWarningModalProps = {
    dontShowAgain: boolean;
    setDontShowAgain: Dispatch<SetStateAction<boolean>>;
    onCancel: () => void;
    onContinue: () => void;
};

type HeaderControlsProps = {
    search: string;
    setSearch: Dispatch<SetStateAction<string>>;
    regions: string[];
    selectedRegion: string;
    setSelectedRegion: Dispatch<SetStateAction<string>>;
    sortKey: SortKey;
    sortOrder: SortOrder;
    setSortKey: Dispatch<SetStateAction<SortKey>>;
    setSortOrder: Dispatch<SetStateAction<SortOrder>>;
    isDisabled: boolean;
    headerRef: RefObject<HTMLDivElement>;
};

type ErrorUIProps = {
    error: Error | null;
    refetch: () => void | Promise<unknown>;
};

type EmptyUIProps = {
    search: string;
};

type PaginationProps = {
    page: number;
    totalPages: number;
    onChange: (page: number) => void;
};

type SortKey = "name" | "created" | "objects" | "size";
type SortOrder = "asc" | "desc";

const regionLabels: Record<string, string> = {
    idr01: "Indore",
};

/* -------------------- Main Component -------------------- */

export default function PreviewManagerClient({ userId, regions }: Props) {
    const router = useRouter();
    const headerRef = useRef<HTMLDivElement | null>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);

    const [search, setSearch] = useState("");
    const [selectedRegion, setSelectedRegion] = useState<string>(
        regions[0] ?? ""
    );
    const [sortKey, setSortKey] = useState<SortKey>("name");
    const [sortOrder, setSortOrder] = useState<SortOrder>("asc");

    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(12);

    const [showWarning, setShowWarning] = useState(false);
    const [dontShowAgain, setDontShowAgain] = useState(false);
    const [warningAccepted, setWarningAccepted] = useState(false);

    const { status: accountStatus, loading: contextLoading } = useUserAccess();
    const isSuspended = accountStatus === "suspended";

    useEffect(() => {
        try {
            const dismissed = localStorage.getItem(
                "preview-egress-warning-dismissed"
            );
            if (dismissed) setWarningAccepted(true);
            else setShowWarning(true);
        } catch {
            setShowWarning(true);
        }
    }, []);

    const {
        data: buckets = [],
        isLoading,
        error,
        refetch,
    } = useMediaBuckets(userId, [selectedRegion], { enabled: warningAccepted });

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return buckets;
        return buckets.filter(b => b.name.toLowerCase().includes(q));
    }, [buckets, search]);

    const sorted = useMemo(() => {
        const arr = [...filtered];
        arr.sort((a, b) => {
            switch (sortKey) {
                case "name":
                    return a.name.localeCompare(b.name);
                case "created":
                    return (
                        new Date(a.creationDate).getTime() -
                        new Date(b.creationDate).getTime()
                    );
                case "objects":
                    return (
                        (a.stats?.objectCount || 0) -
                        (b.stats?.objectCount || 0)
                    );
                case "size":
                    return (
                        (a.stats?.sizeBytes || 0) - (b.stats?.sizeBytes || 0)
                    );
            }
            return 0;
        });
        return sortOrder === "desc" ? arr.reverse() : arr;
    }, [filtered, sortKey, sortOrder]);

    /* -------------------- Responsive Grid Calculation -------------------- */

    useEffect(() => {
        let resizeTimeout: ReturnType<typeof setTimeout> | null = null;

        const compute = () => {
            if (!contentRef.current) return;

            const viewportH = window.innerHeight;
            const viewportW = window.innerWidth;

            // Get the actual top position of the content area
            const contentRect = contentRef.current.getBoundingClientRect();
            const contentTop = contentRect.top;

            // Calculate columns based on breakpoints
            const columns =
                viewportW >= 1536
                    ? 4
                    : viewportW >= 1280
                      ? 3
                      : viewportW >= 1024
                        ? 2
                        : 1;

            // Reserve space for pagination (it's now sticky at bottom)
            const PAGINATION_HEIGHT = 76; // Actual measured height
            const GRID_PADDING = 48; // py-6 = 24px top + 24px bottom

            // Available height for grid scrollable area
            const availableHeight = Math.max(
                300,
                viewportH - contentTop - PAGINATION_HEIGHT - GRID_PADDING
            );

            // Card dimensions
            const CARD_HEIGHT = 152;
            const GAP = 16;

            // Calculate rows that fit in the visible viewport
            const rowsThatFit = Math.floor(
                availableHeight / (CARD_HEIGHT + GAP)
            );

            // Ensure minimum of 3 rows, add 1 extra row for better space utilization
            const rows = Math.max(3, rowsThatFit + 1);

            const newPageSize = rows * columns;

            // Only update if the change is significant (prevents flickering)
            setPageSize(prev => {
                const diff = Math.abs(prev - newPageSize);
                // Update on initial load (prev === 12) or significant change (diff > 2)
                if (prev === 12 || diff > 2) {
                    return newPageSize;
                }
                return prev;
            });
        };

        // Initial calculation with delay to ensure DOM is ready
        const initialTimer = setTimeout(compute, 200);

        // Recalculate on resize with debounce
        const onResize = () => {
            if (resizeTimeout !== null) clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(compute, 200);
        };

        window.addEventListener("resize", onResize);

        return () => {
            clearTimeout(initialTimer);
            window.removeEventListener("resize", onResize);
            if (resizeTimeout !== null) clearTimeout(resizeTimeout);
        };
    }, []);

    /* -------------------- Pagination -------------------- */

    const totalPages = Math.max(
        1,
        Math.ceil(sorted.length / Math.max(1, pageSize))
    );
    const currentPage = Math.min(page, totalPages);

    useEffect(
        () => setPage(1),
        [search, selectedRegion, sortKey, sortOrder, buckets.length]
    );

    const visible = useMemo(() => {
        const start = (currentPage - 1) * Math.max(1, pageSize);
        return sorted.slice(start, start + Math.max(1, pageSize));
    }, [sorted, currentPage, pageSize]);

    /* -------------------- Modal Handlers -------------------- */

    const handleContinueFromWarning = () => {
        if (!dontShowAgain) {
            toast.error("Please check the box to acknowledge this warning");
            return;
        }
        localStorage.setItem("preview-egress-warning-dismissed", "true");
        setShowWarning(false);
        setWarningAccepted(true);
    };

    const handleCancelWarning = () => router.push("/");

    /* -------------------- Early Returns -------------------- */

    if (showWarning && !warningAccepted) {
        return (
            <EgressWarningModal
                dontShowAgain={dontShowAgain}
                setDontShowAgain={setDontShowAgain}
                onCancel={handleCancelWarning}
                onContinue={handleContinueFromWarning}
            />
        );
    }

    if (!warningAccepted || isLoading) {
        return <BucketSkeletonGrid />;
    }

    /* -------------------- Main Render -------------------- */

    return (
        <div className='flex flex-col min-h-[calc(100vh-200px)]'>
            {/* Header */}
            <div ref={headerRef} className='flex-shrink-0 mb-4'>
                <HeaderControls
                    search={search}
                    setSearch={setSearch}
                    regions={regions}
                    selectedRegion={selectedRegion}
                    setSelectedRegion={setSelectedRegion}
                    sortKey={sortKey}
                    sortOrder={sortOrder}
                    setSortKey={setSortKey}
                    setSortOrder={setSortOrder}
                    isDisabled={
                        isSuspended || isLoading || Boolean(contextLoading)
                    }
                    headerRef={headerRef}
                />
            </div>

            {/* Main Content */}
            {isSuspended ? (
                <SuspendedUI />
            ) : error ? (
                <ErrorUI error={error} refetch={refetch} />
            ) : sorted.length === 0 ? (
                <EmptyUI search={search} />
            ) : (
                <div
                    ref={contentRef}
                    className='flex-1 flex flex-col justify-between min-h-0'
                >
                    {/* Grid */}
                    <div className='flex-1 overflow-y-auto px-1 py-6'>
                        <BucketGrid visible={visible} />
                    </div>

                    {/* Pagination - No background, just spacing */}
                    <div className='mt-auto px-1 mb-12'>
                        <Pagination
                            page={currentPage}
                            totalPages={totalPages}
                            onChange={setPage}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

/* -------------------- Subcomponents -------------------- */

function EgressWarningModal({
    dontShowAgain,
    setDontShowAgain,
    onCancel,
    onContinue,
}: EgressWarningModalProps) {
    return (
        <Dialog open>
            <DialogContent
                showCloseButton={false}
                className='w-[92%] max-h-[90vh] max-w-xl translate-x-[-50%] translate-y-[-50%] rounded-2xl border bg-background px-4 py-6 shadow-xl sm:p-8'
                onEscapeKeyDown={e => e.preventDefault()}
                onPointerDownOutside={e => e.preventDefault()}
            >
                <DialogHeader className='gap-3'>
                    <DialogTitle className='flex items-center gap-3 text-xl sm:text-2xl font-semibold'>
                        <span className='flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 sm:h-12 sm:w-12'>
                            <AlertTriangle className='h-5 w-5 sm:h-6 sm:w-6' />
                        </span>
                        <span>Notice: Egress Usage Applies</span>
                    </DialogTitle>
                    <DialogDescription className='pt-2 text-left text-sm'>
                        Browsing or previewing files through the Preview Manager
                        will count against your included egress quota.
                    </DialogDescription>
                </DialogHeader>

                <div className='space-y-4 text-sm'>
                    <p>
                        This includes actions such as viewing, streaming, or
                        downloading files.
                    </p>
                    <div className='flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3'>
                        <Info className='h-5 w-5 text-amber-600' />
                        <p>
                            If your usage exceeds your plan, services may be
                            restricted.
                        </p>
                    </div>
                </div>

                <div className='mt-2 flex items-center gap-2'>
                    <Checkbox
                        id='egress-warning'
                        checked={dontShowAgain}
                        onCheckedChange={c => setDontShowAgain(c === true)}
                    />
                    <label
                        htmlFor='egress-warning'
                        className='text-sm cursor-pointer select-none'
                    >
                        I understand and do not want to see this again.
                    </label>
                </div>

                <DialogFooter className='mt-3'>
                    <Button variant='outline' onClick={onCancel}>
                        Cancel
                    </Button>
                    <Button
                        className='bg-amber-600 text-white'
                        onClick={onContinue}
                    >
                        Continue
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* -------------------- Header Controls -------------------- */

function HeaderControls({
    search,
    setSearch,
    regions,
    selectedRegion,
    setSelectedRegion,
    sortKey,
    sortOrder,
    setSortKey,
    setSortOrder,
    isDisabled,
    headerRef,
}: HeaderControlsProps) {
    return (
        <div
            ref={headerRef}
            className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between px-1'
        >
            <div className='relative w-full md:max-w-md'>
                <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                    placeholder='Search buckets...'
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className='pl-9'
                    disabled={isDisabled}
                />
            </div>

            <div className='flex items-center gap-2'>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant='outline'
                            className='cursor-pointer'
                            size='sm'
                            disabled={isDisabled}
                        >
                            <Filter className='mr-2 h-4 w-4' />
                            {regionLabels[selectedRegion] || selectedRegion}
                            <ChevronDown className='ml-2 h-4 w-4' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                        {regions.map(r => (
                            <DropdownMenuItem
                                className='cursor-pointer'
                                key={r}
                                onClick={() => setSelectedRegion(r)}
                            >
                                {regionLabels[r] || r}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            className='cursor-pointer'
                            variant='outline'
                            size='sm'
                            disabled={isDisabled}
                        >
                            <SortDesc className='mr-2 h-4 w-4' />
                            {
                                {
                                    name: "Name",
                                    created: "Created",
                                    objects: "Objects",
                                    size: "Size",
                                }[sortKey]
                            }
                            <ChevronDown className='ml-2 h-4 w-4' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end' className='cursor-pointer'>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => setSortKey("name")}
                        >
                            Name
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => setSortKey("created")}
                        >
                            Created
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => setSortKey("objects")}
                        >
                            Objects
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => setSortKey("size")}
                        >
                            Size
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() =>
                                setSortOrder(
                                    sortOrder === "asc" ? "desc" : "asc"
                                )
                            }
                        >
                            Order:{" "}
                            {sortOrder === "asc" ? "Ascending" : "Descending"}
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    );
}

/* -------------------- Loading Skeleton -------------------- */

function BucketSkeletonGrid() {
    return (
        <div className='flex flex-col'>
            {/* Header Skeleton - Matches HeaderControls */}
            <div className='flex-shrink-0 mb-6'>
                <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between px-1'>
                    {/* Search Bar Skeleton */}
                    <div className='w-full md:max-w-md'>
                        <Skeleton className='h-10 w-full rounded-md' />
                    </div>

                    {/* Filters and Sort Buttons Skeleton */}
                    <div className='flex items-center gap-2'>
                        <Skeleton className='h-9 w-24 sm:w-28 rounded-md' />
                        <Skeleton className='h-9 w-24 sm:w-32 rounded-md' />
                    </div>
                </div>
            </div>

            {/* Grid Skeleton - Matches BucketGrid */}
            <div className='flex-1 px-1'>
                <div className='grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4'>
                    {Array.from({ length: 12 }).map((_, i) => (
                        <Card key={i} className='p-5 shadow-sm border-none'>
                            <div className='flex items-start gap-4'>
                                {/* Bucket Icon Skeleton */}
                                <Skeleton className='h-14 w-14 rounded-xl flex-shrink-0' />

                                {/* Bucket Info Skeleton */}
                                <div className='flex-1 min-w-0 space-y-3'>
                                    {/* Title and Badge Row */}
                                    <div className='flex items-start justify-between gap-2'>
                                        <Skeleton className='h-5 w-32 rounded' />
                                        <Skeleton className='h-5 w-16 rounded-full' />
                                    </div>

                                    {/* Stats Row */}
                                    <div className='flex items-center gap-4'>
                                        <Skeleton className='h-4 w-20 rounded' />
                                        <Skeleton className='h-4 w-16 rounded' />
                                    </div>
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* -------------------- Error UI -------------------- */

function ErrorUI({ error, refetch }: ErrorUIProps) {
    return (
        <Card className='p-12 text-center border-none shadow-sm'>
            <div className='max-w-sm mx-auto'>
                <h3 className='text-lg font-semibold mb-2'>
                    Failed to load buckets
                </h3>
                <p className='mb-4'>{error?.message ?? "Unknown error"}</p>
                <Button
                    onClick={() => {
                        void refetch();
                    }}
                >
                    Try Again
                </Button>
            </div>
        </Card>
    );
}

/* -------------------- Empty UI -------------------- */

function EmptyUI({ search }: EmptyUIProps) {
    return (
        <Card className='p-12 text-center border-none shadow-sm min-h-[60vh] flex items-center justify-center'>
            <div className='max-w-sm mx-auto'>
                {/* Icon */}
                <div className='h-20 w-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4'>
                    <Inbox className='h-10 w-10 text-blue-500' />
                </div>

                {/* Title */}
                <h3 className='text-lg font-semibold mb-2'>No buckets found</h3>

                {/* Description */}
                <p>
                    {search
                        ? "Adjust your search terms."
                        : "Create your first bucket to begin."}
                </p>
            </div>
        </Card>
    );
}

/* -------------------- Suspended UI -------------------- */

function SuspendedUI() {
    return (
        <Card className='p-12 text-center border-none shadow-sm min-h-[60vh] flex items-center justify-center'>
            <div className='max-w-sm mx-auto'>
                <div className='h-20 w-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4'>
                    <Inbox className='h-10 w-10 text-blue-500' />
                </div>
                <h3 className='text-lg font-semibold mb-2'>
                    Your account is inactive
                </h3>
                <p>Please complete the payment process to restore access.</p>
            </div>
        </Card>
    );
}

/* -------------------- Responsive Bucket Grid -------------------- */

function BucketGrid({ visible }: { visible: MediaBucket[] }) {
    const colCount = (() => {
        if (typeof window === "undefined") return 3;
        const w = window.innerWidth;
        if (w >= 1536) return 4;
        if (w >= 1280) return 3;
        if (w >= 1024) return 2;
        return 1;
    })();

    return (
        <div
            className='grid gap-4 w-full'
            style={{
                gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`,
            }}
        >
            {visible.map(b => (
                <BucketCard key={`${b.region}:${b.name}`} bucket={b} />
            ))}
        </div>
    );
}

/* -------------------- Pagination -------------------- */

function Pagination({ page, totalPages, onChange }: PaginationProps) {
    if (totalPages <= 1) return null;

    const go = (n: number) => onChange(Math.min(totalPages, Math.max(1, n)));

    const generatePageButtons = () => {
        const buttons: React.ReactNode[] = [];
        const isMobile =
            typeof window !== "undefined" && window.innerWidth < 640;

        const addButton = (i: number) => {
            buttons.push(
                <Button
                    key={i}
                    size='sm'
                    variant={page === i + 1 ? "default" : "outline"}
                    onClick={() => go(i + 1)}
                    className={`cursor-pointer font-medium text-xs sm:text-sm h-8 px-1.5 sm:px-3 ${
                        page === i + 1
                            ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white"
                            : ""
                    }`}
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
                    className='px-1 sm:px-2 text-muted-foreground text-xs sm:text-sm select-none'
                >
                    ...
                </span>
            );
        };

        if (isMobile) {
            if (totalPages <= 3) {
                for (let i = 0; i < totalPages; i++) addButton(i);
                return buttons;
            }

            addButton(0);
            if (page > 1) addDots("dots-left");

            const pageIdx = page - 1;
            const start = Math.max(1, pageIdx - 1);
            const end = Math.min(totalPages - 2, pageIdx);
            for (let i = start; i <= end; i++) addButton(i);

            if (page < totalPages - 1) addDots("dots-right");
            addButton(totalPages - 1);

            return buttons;
        }

        if (totalPages <= 5) {
            for (let i = 0; i < totalPages; i++) addButton(i);
            return buttons;
        }

        addButton(0);
        if (page > 2) addDots("dots-left");

        const pageIdx = page - 1;
        const start = Math.max(1, pageIdx - 1);
        const end = Math.min(totalPages - 2, pageIdx);

        for (let i = start; i <= end; i++) addButton(i);

        if (page < totalPages - 2) addDots("dots-right");
        addButton(totalPages - 1);

        return buttons;
    };

    return (
        <div className='flex items-center justify-end py-4'>
            <div className='flex items-center gap-1 sm:gap-2'>
                <Button
                    className='cursor-pointer'
                    variant='outline'
                    size='sm'
                    disabled={page === 1}
                    onClick={() => go(page - 1)}
                >
                    <ChevronDown className='h-4 w-4 mr-1 rotate-90' />
                    <span className='hidden sm:inline'>Previous</span>
                    <span className='sm:hidden'>Prev</span>
                </Button>

                <div className='flex items-center gap-0.5 sm:gap-1'>
                    {generatePageButtons()}
                </div>

                <Button
                    className='cursor-pointer'
                    variant='outline'
                    size='sm'
                    disabled={page === totalPages}
                    onClick={() => go(page + 1)}
                >
                    <span className='hidden sm:inline'>Next</span>
                    <span className='sm:hidden'>Next</span>
                    <ChevronDown className='h-4 w-4 ml-1 -rotate-90' />
                </Button>
            </div>
        </div>
    );
}

/* -------------------- Bucket Card -------------------- */

function BucketCard({ bucket }: { bucket: MediaBucket }) {
    const router = useRouter();
    const href = `/media/${encodeURIComponent(bucket.name)}/${encodeURIComponent(
        bucket.region
    )}`;

    return (
        <Card
            className='p-5 cursor-pointer border-none shadow-sm hover:shadow-xl hover:scale-[1.01] transition-all duration-200 group'
            onClick={() => router.push(href)}
        >
            <div className='flex items-start gap-4'>
                <div className='h-14 w-14 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg group-hover:scale-100 transition-transform'>
                    <FolderOpen className='h-7 w-7' />
                </div>

                <div className='flex-1 min-w-0'>
                    <div className='flex items-start justify-between mb-2'>
                        <h3 className='font-semibold text-base truncate'>
                            {bucket.name}
                        </h3>
                        <Badge variant='secondary'>
                            {regionLabels[bucket.region] || bucket.region}
                        </Badge>
                    </div>

                    <div className='flex items-center gap-4 text-sm text-muted-foreground'>
                        <span className='flex items-center gap-1'>
                            <HardDrive className='h-4 w-4' />
                            {bucket.stats?.size ?? "-"}
                        </span>

                        <span className='flex items-center gap-1'>
                            <Package className='h-4 w-4' />
                            {bucket.stats?.objectCount?.toLocaleString() ?? "-"}
                        </span>
                    </div>
                </div>
            </div>
        </Card>
    );
}
