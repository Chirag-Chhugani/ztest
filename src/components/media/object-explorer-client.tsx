"use client";

import {
    useMemo,
    useState,
    useEffect,
    useRef,
    useCallback,
    Fragment,
} from "react";
import {
    useSearchParams,
    useRouter,
    type ReadonlyURLSearchParams,
} from "next/navigation";
import { useBucketObjects, type BucketObject } from "@/hooks/use-buckets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    ArrowLeft,
    FileText,
    Folder,
    ImageIcon,
    File as FileIcon,
    Home,
    X,
    SortAsc,
    SortDesc,
    FileVideo,
    FileAudio,
    FileArchive,
    FileCode,
    Search as SearchIcon,
    FolderIcon,
    Search,
} from "lucide-react";

import { useIsMobile } from "@/hooks/use-mobile";
import { classifyObject } from "@/components/media/mime-utils";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { buildDownloadUrl } from "@/components/media/url-utils";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import PreviewPanelWidget from "@/components/media/preview-panel";
import Image from "next/image";

type Props = { userId: string; bucketName: string; region: string };
type Category =
    | "all"
    | "image"
    | "video"
    | "audio"
    | "document"
    | "code"
    | "archive"
    | "other";

export default function ObjectExplorerClient({
    userId,
    bucketName,
    region,
}: Props) {
    const searchParams = useSearchParams();
    const router = useRouter();

    const [query, setQuery] = useState("");
    const [category, setCategory] = useState<Category>("all");
    const [pageSize, setPageSize] = useState(12);
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState<BucketObject | null>(null);
    const [sortKey, setSortKey] = useState<"name" | "size" | "date">("name");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
    const headerRef = useRef<HTMLDivElement | null>(null);
    const [contentHeight, setContentHeight] = useState<number | null>(null);
    const isMobile = useIsMobile();

    const prefix = searchParams.get("prefix") || "";
    const { data, isLoading, error, refetch } = useBucketObjects(
        userId,
        region,
        bucketName,
        prefix,
        { maxKeys: 1000 }
    );

const hasError = !!error;

    

    const breadcrumbs = useMemo(() => {
        const parts = prefix.replace(/\/$/, "").split("/").filter(Boolean);
        const crumbs = [{ label: bucketName, value: "" }];
        let acc = "";
        for (const p of parts) {
            acc = acc ? `${acc}${p}/` : `${p}/`;
            crumbs.push({ label: p, value: acc });
        }
        return crumbs;
    }, [prefix, bucketName]);

    const canGoBack = breadcrumbs.length > 1;
    const goBack = useCallback(() => {
        if (!canGoBack) return;
        const parts = prefix.replace(/\/$/, "").split("/").filter(Boolean);
        const parent = parts.slice(0, -1).join("/");
        const params = new URLSearchParams(searchParams.toString());
        if (parent) params.set("prefix", parent + "/");
        else params.delete("prefix");
        router.push(`?${params.toString()}`, { scroll: false });
    }, [canGoBack, prefix, searchParams, router]);

    useEffect(() => {
        const compute = () => {
            const h = window.innerHeight;
            const headerBottom =
                headerRef.current?.getBoundingClientRect().bottom ?? 0;
            const available = Math.max(200, h - headerBottom - 35);
            setContentHeight(available);
            const width = window.innerWidth;
            const columns =
                width >= 1280 ? 6 : width >= 1024 ? 5 : width >= 768 ? 4 : 2;
            const estRowHeight = 160;
            const rows = Math.max(1, Math.floor(available / estRowHeight));
            setPageSize(rows * columns);
        };
        compute();
        const onResize = () => compute();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    useEffect(() => setPage(1), [category, query, prefix, sortKey, sortOrder]);
    useEffect(() => setSelected(null), [prefix, category, query]);

    const items = useMemo(() => {
        const list = data?.items ?? [];
        const cleaned = list.filter(it => it.key !== prefix);
        const q = query.trim().toLowerCase();
        const filtered = cleaned.filter(it => {
            if (q && !it.name.toLowerCase().includes(q)) return false;
            if (it.isFolder) return true;
            const ci = classifyObject(it.name, it.fileType);
            if (category === "all") return true;
            if (category === "other")
                return ![
                    "image",
                    "video",
                    "audio",
                    "document",
                    "code",
                    "archive",
                ].includes(ci.category);
            if (category === "archive") return ci.category === "archive";
            return ci.category === category;
        });
        const mul = sortOrder === "asc" ? 1 : -1;
        return [...filtered].sort((a, b) => {
            if (a.isFolder && !b.isFolder) return -1;
            if (!a.isFolder && b.isFolder) return 1;
            if (sortKey === "name") return a.name.localeCompare(b.name) * mul;
            if (sortKey === "size")
                return ((a.size || 0) - (b.size || 0)) * mul;
            if (sortKey === "date")
                return (
                    (new Date(a.lastModified || 0).getTime() -
                        new Date(b.lastModified || 0).getTime()) *
                    mul
                );
            return 0;
        });
    }, [data?.items, prefix, query, category, sortKey, sortOrder]);

    const totalPages = Math.max(
        1,
        Math.ceil(items.length / Math.max(1, pageSize))
    );
    const currentPage = Math.min(page, totalPages);
    const start = (currentPage - 1) * Math.max(1, pageSize);
    const visible = items.slice(start, start + Math.max(1, pageSize));

    const totalItems = data?.keyCount ?? items.length;
    const totalSizeBytes = useMemo(() => {
        return items.reduce(
            (acc, it) => acc + (it.isFolder ? 0 : it.size || 0),
            0
        );
    }, [items]);
    const totalSizeLabel = humanSize(totalSizeBytes);

    const sortText = useMemo(() => {
        const base =
            sortKey === "name"
                ? "Name"
                : sortKey === "size"
                  ? "Size"
                  : "Last Modified";
        return `${base}`;
    }, [sortKey]);

    return (
        <div className='space-y-4'>
            <div ref={headerRef}>
                <Card className='p-3 md:p-4 border-none shadow-sm bg-white'>
                    <div className='flex flex-col gap-3'>
                        <div className='flex items-center justify-between gap-2'>
                            <Breadcrumb className='flex-1'>
                                <BreadcrumbList className='flex items-center'>
                                    <BreadcrumbItem>
                                        <BreadcrumbLink
                                            href='/media'
                                            className='inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 px-2 sm:px-3 py-1.5 rounded-lg font-normal transition-colors duration-150 whitespace-nowrap'
                                        >
                                            <Home className='h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6' />{" "}
                                            Home
                                        </BreadcrumbLink>
                                    </BreadcrumbItem>
                                    {breadcrumbs.map((b, i) => (
                                        <Fragment
                                            key={`crumb-${i}-${b.value || "root"}`}
                                        >
                                            <BreadcrumbSeparator className='text-gray-400 shrink-0 mx-0.5 sm:mx-1'>
                                                /
                                            </BreadcrumbSeparator>
                                            <BreadcrumbItem>
                                                {i ===
                                                breadcrumbs.length - 1 ? (
                                                    <BreadcrumbPage className='cursor-pointer px-2 sm:px-3 py-1.5 rounded-lg font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 text-gray-700'>
                                                        {b.label}
                                                    </BreadcrumbPage>
                                                ) : (
                                                    <BreadcrumbLink
                                                        href={`?prefix=${encodeURIComponent(b.value)}`}
                                                        onClick={e => {
                                                            e.preventDefault();
                                                            const params =
                                                                new URLSearchParams(
                                                                    searchParams.toString()
                                                                );
                                                            if (b.value)
                                                                params.set(
                                                                    "prefix",
                                                                    b.value
                                                                );
                                                            else
                                                                params.delete(
                                                                    "prefix"
                                                                );
                                                            router.replace(
                                                                `?${params.toString()}`,
                                                                {
                                                                    scroll: false,
                                                                }
                                                            );
                                                        }}
                                                        className='cursor-pointer px-2 sm:px-3 py-1.5 rounded-lg font-normal transition-colors duration-150 whitespace-nowrap shrink-0 text-gray-500 hover:text-gray-600 hover:bg-[#f1f3f4]'
                                                    >
                                                        {b.label}
                                                    </BreadcrumbLink>
                                                )}
                                            </BreadcrumbItem>
                                        </Fragment>
                                    ))}
                                </BreadcrumbList>
                            </Breadcrumb>
                            {canGoBack && (
                                <Button
                                    variant='outline'
                                    size='sm'
                                    onClick={goBack}
                                    title='Back'
                                >
                                    <ArrowLeft className='h-4 w-4' />
                                </Button>
                            )}
                        </div>

                        <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-3'>
                            <div className='w-full md:max-w-xl'>
                                <div className='relative'>
                                    <Input
                                        placeholder='Search files...'
                                        value={query}
                                        onChange={e => setQuery(e.target.value)}
                                        disabled={hasError}
                                        className={`pl-9 ${hasError ? "opacity-50 cursor-not-allowed" : ""}`}
                                       
                                    />
                                    <span className='absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground'>
                                        <SearchIcon className='h-4 w-4' />
                                    </span>
                                </div>
                            </div>
                            <div className='flex items-center gap-2'>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant='outline'
                                            size='sm'
                                            disabled={hasError}
                                            className={`cursor-pointer inline-flex items-center gap-2 ${hasError ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}`}
                                        >
                                            Filter:{" "}
                                            {category === "all"
                                                ? "All types"
                                                : category
                                                      .charAt(0)
                                                      .toUpperCase() +
                                                  category.slice(1)}
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                        align='end'
                                        className='min-w-[220px]'
                                    >
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("all")}
                                        >
                                            All
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("image")}
                                        >
                                            Images
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("video")}
                                        >
                                            Videos
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() =>
                                                setCategory("document")
                                            }
                                        >
                                            Documents
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("audio")}
                                        >
                                            Audio
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("code")}
                                        >
                                            Code
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() =>
                                                setCategory("archive")
                                            }
                                        >
                                            Archive
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setCategory("other")}
                                        >
                                            Other
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant='outline'
                                            size='sm'
                                            disabled={hasError}
                                            className={`cursor-pointer inline-flex items-center gap-2 ${hasError ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}`}
                                        >
                                            {sortOrder === "asc" ? (
                                                <SortAsc className='h-4 w-4' />
                                            ) : (
                                                <SortDesc className='h-4 w-4' />
                                            )}{" "}
                                            {sortText}
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align='end'>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setSortKey("name")}
                                        >
                                            Name
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setSortKey("size")}
                                        >
                                            Size
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() => setSortKey("date")}
                                        >
                                            Last Modified
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            className='cursor-pointer'
                                            onClick={() =>
                                                setSortOrder(o =>
                                                    o === "asc" ? "desc" : "asc"
                                                )
                                            }
                                        >
                                            Order:{" "}
                                            {sortOrder === "asc"
                                                ? "Ascending"
                                                : "Descending"}{" "}
                                            {sortOrder === "asc" ? (
                                                <SortAsc className='ml-1 h-3 w-3' />
                                            ) : (
                                                <SortDesc className='ml-1 h-3 w-3' />
                                            )}
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                {(query || category !== "all") && (
                                    <Button
                                        className='border cursor-pointer'
                                        variant='ghost'
                                        size='sm'
                                        onClick={() => {
                                            setQuery("");
                                            setCategory("all");
                                        }}
                                    >
                                        <X className='h-4 w-4 mr-1' /> Clear
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {isLoading ? (
                <div className='grid grid-cols-1 gap-4'>
                    <div className='xl:col-span-2'>
                        <Card
                            className='p-5 border-none shadow-sm bg-white overflow-hidden flex flex-col'
                            style={{
                                height: contentHeight
                                    ? `${contentHeight}px`
                                    : undefined,
                            }}
                        >
                            {/* Header Skeleton */}
                            <div className='flex items-center justify-between mb-4'>
                                <Skeleton className='h-6 w-48 rounded' />
                                <div className='flex items-center gap-2'>
                                    <Skeleton className='h-4 w-20 rounded' />
                                    <span className='text-gray-400'>•</span>
                                    <Skeleton className='h-4 w-20 rounded' />
                                </div>
                            </div>

                            {/* Grid Skeleton */}
                            <div className='flex-1 overflow-auto p-1'>
                                <div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3'>
                                    {Array.from({ length: pageSize }).map(
                                        (_, i) => (
                                            <Card
                                                key={i}
                                                className='p-0 overflow-hidden flex flex-col'
                                            >
                                                {/* Preview Area Skeleton - Large, matches 4/3 aspect ratio */}
                                                <div className='relative w-full aspect-4/3 overflow-hidden bg-linear-to-br from-gray-100 to-gray-200'>
                                                    <Skeleton className='w-full h-full rounded-none' />
                                                </div>

                                                {/* White Footer Section */}
                                                <div className='p-3 bg-white flex items-start gap-2'>
                                                    {/* File Icon Skeleton */}
                                                    <Skeleton className='h-5 w-5 shrink-0 rounded' />

                                                    {/* File Info Section */}
                                                    <div className='flex-1 min-w-0 space-y-2'>
                                                        {/* File Name Skeleton - 2 lines to simulate truncation */}
                                                        <div className='space-y-1'>
                                                            <Skeleton className='h-3 w-4/5 rounded' />
                                                            <Skeleton className='h-3 w-3/5 rounded' />
                                                        </div>

                                                        {/* File Size Skeleton */}
                                                        <Skeleton className='h-2.5 w-1/3 rounded' />
                                                    </div>
                                                </div>
                                            </Card>
                                        )
                                    )}
                                </div>
                            </div>

                            {/* Pagination Skeleton - Bottom */}
                            <div className='mt-3 flex items-center justify-end border-t pt-3 gap-2'>
                                {/* Previous Button Skeleton */}
                                <Skeleton className='h-8 px-2 sm:h-9 w-20 rounded' />

                                {/* Page Number Buttons Skeleton */}
                                <div className='flex items-center gap-0.5 sm:gap-1'>
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <Skeleton
                                            key={i}
                                            className='h-8 w-8 sm:h-9 sm:w-9 rounded'
                                        />
                                    ))}
                                </div>

                                {/* Next Button Skeleton */}
                                <Skeleton className='h-8 px-2 sm:h-9 w-20 rounded' />
                            </div>
                        </Card>
                    </div>
                </div>
            ) : error ? (
                <div className='p-8 text-center text-red-600'>
                    <p>{error instanceof Error ? error.message : "Failed To Load Objects"}</p>
                    <Button onClick={() => refetch()} variant='default' className="mt-4 cursor-pointer">
                        Retry
                    </Button>
                </div>
            ) : items.length === 0 ? (
                <div className='grid grid-cols-1 gap-4'>
                    <div className='xl:col-span-2'>
                        <Card
                            className='p-5 border-none shadow-sm bg-white overflow-hidden flex flex-col'
                            style={{
                                height: contentHeight
                                    ? `${contentHeight}px`
                                    : undefined,
                            }}
                        >
                            {/* Empty State Inside White Card */}
                            <div className='flex-1 flex flex-col items-center justify-center px-4'>
                                <div className='relative'>
                                    <Search className='h-12 w-12 sm:h-14 sm:w-14 text-blue-300 absolute -top-4 sm:-top-6 left-4 sm:left-5 opacity-80' />
                                    <FolderIcon className='h-14 w-14 sm:h-16 sm:w-16 text-blue-500' />
                                </div>
                                <p className='text-base sm:text-lg font-semibold text-gray-700 mt-6 sm:mt-8'>
                                    No files found
                                </p>
                                <p className='text-base sm:text-lg text-gray-500 mt-1 text-center'>
                                    {breadcrumbs.length === 1
                                        ? "This bucket is empty or no files match your search"
                                        : "This folder is empty or no files match your search"}
                                </p>
                            </div>
                        </Card>
                    </div>
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 ${selected ? "xl:grid-cols-3" : "xl:grid-cols-1"} gap-4`}
                >
                    <div className='xl:col-span-2'>
                        <Card
                            className='p-5 border-none shadow-sm bg-white overflow-hidden flex flex-col'
                            style={{
                                height: contentHeight
                                    ? `${contentHeight}px`
                                    : undefined,
                            }}
                        >
                            <div className='flex items-center justify-between'>
                                <div className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                    Files & Folders
                                </div>
                                <div className='text-sm text-gray-500 flex items-center gap-2'>
                                    <span className='font-medium'>
                                        {totalItems.toLocaleString()}
                                    </span>{" "}
                                    objects
                                    <span className='text-gray-400'>•</span>
                                    <span className='font-medium'>
                                        {totalSizeLabel}
                                    </span>
                                </div>
                            </div>
                            <div className='flex-1 overflow-auto p-1 '>
                                <div className='grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 '>
                                    {visible.map(it => {
                                        const meta = classifyObject(
                                            it.name,
                                            it.fileType
                                        );
                                        const sizeLabel =
                                            !it.isFolder && it.size
                                                ? humanSize(it.size)
                                                : undefined;
                                        const href = !it.isFolder
                                            ? buildDownloadUrl(
                                                  userId,
                                                  region,
                                                  bucketName,
                                                  it.key,
                                                  { inline: true }
                                              )
                                            : undefined;
                                        const open = () => {
                                            if (it.isFolder)
                                                openFolder(
                                                    it.key,
                                                    searchParams,
                                                    router
                                                );
                                            else setSelected(it);
                                        };
                                        return (
                                            <Card
                                                key={it.key}
                                                role='button'
                                                tabIndex={0}
                                                className={`group relative p-0 transition-all cursor-pointer hover:shadow-lg hover:scale-[1.02] overflow-hidden ${selected?.key === it.key ? "ring-2 ring-blue-500 shadow-lg" : "hover:ring-1 hover:ring-gray-300"}`}
                                                onClick={open}
                                                onKeyDown={e => {
                                                    if (e.key === "Enter")
                                                        open();
                                                }}
                                            >
                                                <div className='flex flex-col'>
                                                    <div className='relative w-full aspect-4/3 overflow-hidden bg-linear-to-br from-gray-50 to-gray-100 flex items-center justify-center'>
                                                        {it.isFolder ? (
                                                            <div className='relative'>
                                                                <Folder
                                                                    className='h-16 w-16 text-blue-500'
                                                                    fill='currentColor'
                                                                    fillOpacity={
                                                                        0.2
                                                                    }
                                                                />
                                                            </div>
                                                        ) : meta.category ===
                                                              "image" &&
                                                          href ? (
                                                            <Image
                                                                src={href}
                                                                alt={it.name}
                                                                loading='lazy'
                                                                fill
                                                                unoptimized
                                                                sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                                                                className='object-cover'
                                                            />
                                                        ) : (
                                                            <div className='text-gray-400'>
                                                                {getFileIcon(
                                                                    meta.category,
                                                                    "h-16 w-16"
                                                                )}
                                                            </div>
                                                        )}
                                                        <div className='absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity'></div>
                                                    </div>
                                                    <div className='p-3 bg-white'>
                                                        <div className='flex items-start gap-2'>
                                                            <div className='mt-0.5 shrink-0'>
                                                                {it.isFolder ? (
                                                                    <Folder
                                                                        className='h-5 w-5 text-blue-500'
                                                                        fill='currentColor'
                                                                        fillOpacity={
                                                                            0.2
                                                                        }
                                                                    />
                                                                ) : (
                                                                    getFileIcon(
                                                                        meta.category,
                                                                        "h-5 w-5"
                                                                    )
                                                                )}
                                                            </div>
                                                            <div className='flex-1 min-w-0'>
                                                                <div
                                                                    className='truncate text-sm font-medium text-gray-900'
                                                                    title={
                                                                        it.name
                                                                    }
                                                                >
                                                                    {it.name}
                                                                </div>
                                                                <div className='mt-0.5 text-xs text-gray-500 flex items-center gap-1'>
                                                                    {!it.isFolder &&
                                                                        sizeLabel && (
                                                                            <span>
                                                                                {
                                                                                    sizeLabel
                                                                                }
                                                                            </span>
                                                                        )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </Card>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className='mt-3 flex items-center justify-end border-t pt-3 gap-2'>
                                {totalPages > 1 && (
                                    <>
                                        <Button
                                            variant='outline'
                                            size='sm'
                                            disabled={currentPage === 1}
                                            onClick={() =>
                                                setPage(p => Math.max(1, p - 1))
                                            }
                                            className='h-8 px-2 sm:h-9 text-xs sm:text-sm'
                                        >
                                            <ArrowLeft className='h-3 w-3 sm:h-4 sm:w-4 mr-1' />
                                            Previous
                                        </Button>

                                        {/* ✅ RESPONSIVE PAGE BUTTONS */}
                                        <div className='flex items-center gap-0.5 sm:gap-1'>
                                            {(() => {
                                                const buttons: React.ReactNode[] =
                                                    [];
                                                const isMobile =
                                                    typeof window !==
                                                        "undefined" &&
                                                    window.innerWidth < 640;

                                                const addButton = (
                                                    i: number
                                                ) => {
                                                    buttons.push(
                                                        <Button
                                                            key={i}
                                                            size='sm'
                                                            variant={
                                                                i ===
                                                                currentPage
                                                                    ? "default"
                                                                    : "outline"
                                                            }
                                                            onClick={() =>
                                                                setPage(i)
                                                            }
                                                            className={`font-medium text-xs sm:text-sm h-8 px-1.5 sm:px-3 ${
                                                                i ===
                                                                currentPage
                                                                    ? "bg-linear-to-br from-indigo-500 to-violet-500 text-white"
                                                                    : ""
                                                            }`}
                                                            title={`Go to page ${i}`}
                                                        >
                                                            {i}
                                                        </Button>
                                                    );
                                                };

                                                const addDots = (
                                                    key: string
                                                ) => {
                                                    buttons.push(
                                                        <span
                                                            key={key}
                                                            className='px-1 sm:px-2 text-gray-400 text-xs sm:text-sm select-none'
                                                        >
                                                            ...
                                                        </span>
                                                    );
                                                };

                                                // MOBILE: Show only 3 pages (current + 1 before & after) + first & last
                                                if (isMobile) {
                                                    if (totalPages <= 3) {
                                                        for (
                                                            let i = 1;
                                                            i <= totalPages;
                                                            i++
                                                        )
                                                            addButton(i);
                                                        return buttons;
                                                    }

                                                    // Always show first page
                                                    addButton(1);

                                                    // Left dots
                                                    if (currentPage > 2)
                                                        addDots("dots-left");

                                                    // Current page ± 1
                                                    const start = Math.max(
                                                        2,
                                                        currentPage - 1
                                                    );
                                                    const end = Math.min(
                                                        totalPages - 1,
                                                        currentPage + 1
                                                    );
                                                    for (
                                                        let i = start;
                                                        i <= end;
                                                        i++
                                                    )
                                                        addButton(i);

                                                    // Right dots
                                                    if (
                                                        currentPage <
                                                        totalPages - 1
                                                    )
                                                        addDots("dots-right");

                                                    // Always show last page
                                                    addButton(totalPages);

                                                    return buttons;
                                                }

                                                // DESKTOP: Show more pages (original logic adapted)
                                                if (totalPages <= 5) {
                                                    for (
                                                        let i = 1;
                                                        i <= totalPages;
                                                        i++
                                                    )
                                                        addButton(i);
                                                    return buttons;
                                                }

                                                // Always show first page
                                                addButton(1);

                                                // Left dots
                                                if (currentPage > 2)
                                                    addDots("dots-left");

                                                // Middle 3 pages
                                                const start = Math.max(
                                                    2,
                                                    currentPage - 1
                                                );
                                                const end = Math.min(
                                                    totalPages - 1,
                                                    currentPage + 1
                                                );
                                                for (
                                                    let i = start;
                                                    i <= end;
                                                    i++
                                                )
                                                    addButton(i);

                                                // Right dots
                                                if (
                                                    currentPage <
                                                    totalPages - 1
                                                )
                                                    addDots("dots-right");

                                                // Always show last page
                                                addButton(totalPages);

                                                return buttons;
                                            })()}
                                        </div>

                                        <Button
                                            variant='outline'
                                            size='sm'
                                            disabled={
                                                currentPage === totalPages
                                            }
                                            onClick={() =>
                                                setPage(p =>
                                                    Math.min(totalPages, p + 1)
                                                )
                                            }
                                            className='h-8 px-2 sm:h-9 text-xs sm:text-sm'
                                        >
                                            Next
                                            <ArrowLeft className='h-3 w-3 sm:h-4 sm:w-4 ml-1 rotate-180' />
                                        </Button>
                                    </>
                                )}
                            </div>
                        </Card>
                    </div>

                    {!isMobile && selected && (
                        <div className='xl:col-span-1'>
                            <PreviewPanelWidget
                                userId={userId}
                                region={region}
                                bucket={bucketName}
                                selected={selected}
                                onClose={() => setSelected(null)}
                                height={contentHeight || undefined}
                            />
                        </div>
                    )}
                </div>
            )}
            {isMobile && selected && (
                <MobilePreviewDrawer
                    userId={userId}
                    region={region}
                    bucket={bucketName}
                    selected={selected}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}

function openFolder(
    key: string,
    searchParams: ReadonlyURLSearchParams | URLSearchParams,
    router: ReturnType<typeof useRouter>
) {
    const next = key.endsWith("/") ? key : `${key}/`;
    const params = new URLSearchParams(searchParams.toString());
    params.set("prefix", next);
    router.push(`?${params.toString()}`, { scroll: false });
}

function MobilePreviewDrawer({
    userId,
    region,
    bucket,
    selected,
    onClose,
}: {
    userId: string;
    region: string;
    bucket: string;
    selected: BucketObject;
    onClose: () => void;
}) {
    return (
        <Sheet
            open
            onOpenChange={o => {
                if (!o) onClose();
            }}
        >
            <SheetContent side='bottom' className='h-[85vh]'>
                <SheetHeader>
                    <SheetTitle className='text-sm'>Preview</SheetTitle>
                </SheetHeader>
                <div className='p-2'>
                    <PreviewPanelWidget
                        userId={userId}
                        region={region}
                        bucket={bucket}
                        selected={selected}
                        onClose={onClose}
                    />
                </div>
            </SheetContent>
        </Sheet>
    );
}

function getFileIcon(category: string, className: string = "h-5 w-5") {
    switch (category) {
        case "image":
            return <ImageIcon className={`${className} text-green-500`} />;
        case "video":
            return <FileVideo className={`${className} text-red-500`} />;
        case "audio":
            return <FileAudio className={`${className} text-purple-500`} />;
        case "document":
            return <FileText className={`${className} text-blue-600`} />;
        case "code":
            return <FileCode className={`${className} text-orange-500`} />;
        case "archive":
            return <FileArchive className={`${className} text-yellow-600`} />;
        default:
            return <FileIcon className={`${className} text-gray-500`} />;
    }
}

function humanSize(n: number) {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}













