"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
    ExternalLink,
    Download,
    Link as LinkIcon,
    X,
    File as FileIcon,
    FileText,
    FileAudio,
    Check,
    Copy,
} from "lucide-react";
import TextView from "@/components/media/text-view";
import {
    classifyObject,
    isOfficeDoc,
    getMimeType,
} from "@/components/media/mime-utils";
import { buildDownloadUrl, getShareLink } from "@/components/media/url-utils";
import { useObjectHead } from "@/hooks/use-object-head";
import type { BucketObject } from "@/hooks/use-buckets";
import Image from "next/image";
import VideoPreview from "./video-preview";

type Props = {
    userId: string;
    region: string;
    bucket: string;
    selected: BucketObject | null;
    onClose?: () => void;
    height?: number;
};

type FullSizeContent = {
    type: "image" | "video" | "audio" | "pdf" | "office" | "text" | "code";
    url: string;
    filename: string;
    mimeType?: string;
};

export default function PreviewPanel({
    userId,
    region,
    bucket,
    selected,
    onClose,
    height,
}: Props) {
    const [fullSizeContent, setFullSizeContent] =
        useState<FullSizeContent | null>(null);
    const [shareOpen, setShareOpen] = useState(false);

    // Always call hooks unconditionally; guard network fetch via `enabled`.
    const selectedKey = selected?.isFolder ? "" : (selected?.key ?? "");
    const { data: head } = useObjectHead(userId, region, bucket, selectedKey, {
        enabled: Boolean(selected && !selected.isFolder),
    });

    if (!selected || selected.isFolder) return null;

    const href = buildDownloadUrl(userId, region, bucket, selected.key, {
        inline: true,
    });
    const info = classifyObject(
        selected.name,
        head?.contentType || selected.fileType
    );

    const openFullSize = async () => {
        const mimeType = getMimeType(selected.name);

        // Determine content type for rendering
        if (info.category === "image") {
            setFullSizeContent({
                type: "image",
                url: href,
                filename: selected.name,
            });
        } else if (info.category === "video") {
            setFullSizeContent({
                type: "video",
                url: href,
                filename: selected.name,
                mimeType,
            });
        } else if (info.category === "audio") {
            setFullSizeContent({
                type: "audio",
                url: href,
                filename: selected.name,
                mimeType,
            });
        } else if (info.category === "document") {
            if (isOfficeDoc(selected.name)) {
                const url = await getShareLink(
                    userId,
                    region,
                    bucket,
                    selected.key,
                    { expiresIn: 600 }
                );
                setFullSizeContent({
                    type: "office",
                    url: `/api/media/office-embed?u=${encodeURIComponent(url)}`,
                    filename: selected.name,
                });
            } else {
                // PDF - use Google Docs Viewer for reliable embedding
                const url = await getShareLink(
                    userId,
                    region,
                    bucket,
                    selected.key,
                    { expiresIn: 600 }
                );
                setFullSizeContent({
                    type: "pdf",
                    url: `/api/media/pdf-embed?u=${encodeURIComponent(url)}`,
                    filename: selected.name,
                });
            }
        } else if (info.category === "text" || info.category === "code") {
            setFullSizeContent({
                type: info.category === "code" ? "code" : "text",
                url: href,
                filename: selected.name,
            });
        }
    };

    const download = () =>
        window.open(
            buildDownloadUrl(userId, region, bucket, selected.key),
            "_blank"
        );

    const preview = (() => {
        if (info.category === "image")
            return (
                <Image
                    src={href}
                    alt={selected.name}
                    width={360}
                    height={360}
                    unoptimized
                    className='max-h-[360px] object-contain'
                />
            );
        if (info.category === "video") {
            return (
                <VideoPreview
                    key={href}
                    url={href}
                    filename={selected.name}
                    mimeType={getMimeType(selected.name)}
                    height={360}
                />
            );
        }
        if (info.category === "audio")
            return <audio controls src={href} className='w-full' />;
        if (info.category === "document") {
            const office = isOfficeDoc(selected.name);
            return (
                <div className='w-full h-[360px] bg-muted/20 flex flex-col items-center justify-center gap-3'>
                    <div className='text-muted-foreground'>
                        {office ? (
                            <FileIcon className='h-12 w-12' />
                        ) : (
                            <FileText className='h-12 w-12' />
                        )}
                    </div>
                    <Button className="cursor-pointer" size='sm' onClick={openFullSize}>
                        <ExternalLink className='h-4 w-4 mr-1' /> Open Document
                    </Button>
                </div>
            );
        }
        if (info.category === "text" || info.category === "code")
            return <TextView href={href} maxBytes={1_048_576} />;
        return (
            <div className='p-4 text-sm text-muted-foreground'>
                No inline preview available
            </div>
        );
    })();

    return (
        <Card
            className='p-3 relative border-none shadow-sm bg-white h-full flex flex-col overflow-hidden'
            style={{ height: height ? `${height}px` : undefined }}
        >
            {/* Header */}
            <div className='flex items-center justify-between flex-shrink-0 mb-2'>
                <div className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                    File Preview
                </div>
                {onClose && (
                    <Button
                        variant='ghost'
                        size='icon'
                        onClick={onClose}
                        aria-label='Close preview'
                        title='Close preview'
                        className='hover:bg-muted h-7 w-7 sm:h-8 sm:w-8 cursor-pointer'
                    >
                        <X className='h-3 w-3 sm:h-4 sm:w-4' />
                    </Button>
                )}
            </div>
            <Separator className='flex-shrink-0 mb-1.5 sm:mb-2' />

            {/* Scrollable Content Area */}
            <div className='flex-1 overflow-y-auto min-w-0'>
                <div className='space-y-1.5 sm:space-y-2.5 pr-1 sm:pr-2'>
                    {/* Preview - Responsive Height for <750px */}
                    <div className='rounded border bg-muted/30 flex items-center justify-center min-h-[140px] sm:min-h-[180px] lg:min-h-[220px] overflow-hidden'>
                        {preview}
                    </div>

                    {/* File Info - Highly Compact for <750px */}
                    <div className='space-y-0 sm:space-y-0.5'>
                        <div
                            className='font-semibold text-sm sm:text-base leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'
                            title={selected.name}
                        >
                            {selected.name}
                        </div>
                        <div className='font-semibold text-xs sm:text-sm leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'>
                            {head?.contentType || info.label} •{" "}
                            {selected.size ? humanSize(selected.size) : ""}
                        </div>
                        <div className='font-semibold text-xs sm:text-sm leading-[21.33px] tracking-normal text-[#5B5B5B] align-middle truncate'>
                            {selected.lastModified
                                ? new Date(
                                    selected.lastModified
                                ).toLocaleString()
                                : ""}
                        </div>
                    </div>
                </div>
            </div>

            {/* Action Buttons - Highly Responsive for <750px */}
            <div className='flex-shrink-0 flex gap-0.5 sm:gap-1 md:gap-1.5 pt-1.5 sm:pt-2 md:pt-2.5 border-t mt-1'>
                {info.category !== "video" && (
                    <Button
                        size='sm'
                        onClick={openFullSize}
                        className='cursor-pointer bg-gradient-to-br from-indigo-500 to-violet-500 text-white hover:opacity-90 flex-1 text-[10px] sm:text-xs md:text-sm h-7 sm:h-8 md:h-9 px-1.5 sm:px-2 md:px-3'
                    >
                        <ExternalLink className='h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 mr-0.5 sm:mr-1 md:mr-1.5 flex-shrink-0' />
                        <span className='hidden sm:inline'>Full Size</span>
                        <span className='sm:hidden'>Full</span>
                    </Button>
                )}
                <Button
                    size='sm'
                    variant='outline'
                    onClick={download}
                    className='cursor-pointer flex-1 text-[10px] sm:text-xs md:text-sm h-7 sm:h-8 md:h-9 px-1.5 sm:px-2 md:px-3'
                >
                    <Download className='h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 mr-0.5 sm:mr-1 md:mr-1.5 flex-shrink-0' />
                    <span className='hidden sm:inline'>Download</span>
                    <span className='sm:hidden'>Down</span>
                </Button>
                <Button
                    size='sm'
                    variant='outline'
                    onClick={() => setShareOpen(true)}
                    className='cursor-pointer flex-1 text-[10px] sm:text-xs md:text-sm h-7 sm:h-8 md:h-9 px-1.5 sm:px-2 md:px-3'
                >
                    <LinkIcon className='h-3 w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 mr-0.5 sm:mr-1 md:mr-1.5 flex-shrink-0' />
                    <span className='hidden sm:inline'>Share</span>
                    <span className='sm:hidden'>Share</span>
                </Button>
            </div>

            <FullSizePreviewDialog
                open={Boolean(fullSizeContent)}
                onOpenChange={open => !open && setFullSizeContent(null)}
                content={fullSizeContent}
            />

            <ShareDialog
                open={shareOpen}
                onOpenChange={setShareOpen}
                onCreate={async expiresIn => {
                    const url = await getShareLink(
                        userId,
                        region,
                        bucket,
                        selected.key,
                        { expiresIn }
                    );
                    return url;
                }}
            />
        </Card>
    );
}

function FullSizePreviewDialog({
    open,
    onOpenChange,
    content,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    content: FullSizeContent | null;
}) {
    const [textContent, setTextContent] = useState<string>("");
    const [loadingText, setLoadingText] = useState(false);

    useEffect(() => {
        if (
            open &&
            content &&
            (content.type === "text" || content.type === "code")
        ) {
            setLoadingText(true);
            fetch(content.url)
                .then(res => res.text())
                .then(text => setTextContent(text))
                .catch(() => setTextContent("Failed to load content"))
                .finally(() => setLoadingText(false));
        } else {
            setTextContent("");
        }
    }, [open, content]);

    if (!content) return null;

    const renderContent = () => {
        switch (content.type) {
            case "image":
                return (
                    <div className='relative w-full h-full flex items-center justify-center bg-black'>
                        <Image
                            src={content.url}
                            alt={content.filename}
                            fill
                            unoptimized
                            className='object-contain p-4'
                        />
                    </div>
                );

            case "video":
                return (
                    <VideoPreview
                        key={content.url}
                        url={content.url}
                        filename={content.filename}
                        mimeType={content.mimeType}
                        height="100%"
                    />
                );

            case "audio":
                return (
                    <div className='flex items-center justify-center h-full p-8 bg-white'>
                        <div className='w-full max-w-2xl space-y-4'>
                            <div className='text-center'>
                                <FileAudio className='h-20 w-20 mx-auto text-muted-foreground mb-4' />
                                <h3 className='font-semibold text-lg'>
                                    {content.filename}
                                </h3>
                            </div>
                            <audio
                                controls
                                autoPlay
                                className='w-full'
                                src={content.url}
                                {...(content.mimeType && {
                                    type: content.mimeType,
                                })}
                            >
                                Your browser does not support audio playback.
                            </audio>
                        </div>
                    </div>
                );

            case "pdf":
            case "office":
                return (
                    <iframe
                        src={content.url}
                        className='w-full h-full'
                        title={content.filename}
                    />
                );

            case "text":
            case "code":
                return (
                    <div className='w-full h-full overflow-auto p-6 bg-white'>
                        {loadingText ? (
                            <div className='text-center text-muted-foreground'>
                                Loading...
                            </div>
                        ) : (
                            <pre className='text-sm font-mono whitespace-pre-wrap break-words'>
                                {textContent}
                            </pre>
                        )}
                    </div>
                );

            default:
                return (
                    <div className='p-8 text-center text-muted-foreground bg-white'>
                        Unsupported file type
                    </div>
                );
        }
    };

    // ✅ FIXED: Proper sizing for all content types
    const getModalDimensions = () => {
        switch (content.type) {
            case "image":
                return {
                    width: "min(90vw, 1200px)",
                    height: "min(90vh, 800px)",
                };
            case "video":
                return {
                    width: "min(85vw, 1000px)",
                    height: "min(85vh, 700px)",
                };
            case "audio":
                return {
                    width: "600px",
                    height: "auto",
                };
            case "pdf":
            case "office":
                return {
                    width: "min(95vw, 1400px)",
                    height: "min(95vh, 900px)",
                };
            case "text":
            case "code":
                return {
                    width: "min(90vw, 1100px)",
                    height: "min(90vh, 800px)",
                };
            default:
                return {
                    width: "min(80vw, 900px)",
                    height: "min(80vh, 700px)",
                };
        }
    };

    const dimensions = getModalDimensions();

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className='p-0 overflow-hidden bg-white border-0 [&>button]:cursor-pointer'
                style={{
                    width: dimensions.width,
                    height: dimensions.height,
                    maxWidth: "none",
                    maxHeight: "none",
                }}
                showCloseButton={false}
                aria-describedby='full-size-preview-description'
            >
                {/* ✅ FIXED: Visible close button - positioned absolutely */}
                <button
                    onClick={() => onOpenChange(false)}
                    className='absolute top-3 right-3 z-50 rounded-md bg-white/90 hover:bg-white p-2 transition-colors border border-gray-300 shadow-lg cursor-pointer'
                >
                    <X className='h-5 w-5 text-gray-800' strokeWidth={3} />
                </button>

                <DialogHeader className='sr-only'>
                    <DialogTitle>Full Size Preview</DialogTitle>
                    <DialogDescription id='full-size-preview-description'>
                        {content.filename}
                    </DialogDescription>
                </DialogHeader>

                {/* ✅ Content takes full modal space */}
                <div className='w-full h-full overflow-hidden'>
                    {renderContent()}
                </div>
            </DialogContent>
        </Dialog>
    );
}

function ShareDialog({
    open,
    onOpenChange,
    onCreate,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    onCreate: (expiresInSeconds: number) => Promise<string>;
}) {
    type PresetValue = 15 | 60 | 360 | 1440 | 10080 | "custom";

    const [selectedPreset, setSelectedPreset] = useState<PresetValue>(60);
    const [customHours, setCustomHours] = useState(1);
    const [customMinutes, setCustomMinutes] = useState(0);
    const [url, setUrl] = useState<string>("");
    const [copied, setCopied] = useState(false);
    const [loading, setLoading] = useState(false);

    const presets = [
        { label: "15 min", value: 15 as const, minutes: 15 },
        { label: "1 hour", value: 60 as const, minutes: 60 },
        { label: "6 hours", value: 360 as const, minutes: 360 },
        { label: "24 hours", value: 1440 as const, minutes: 1440 },
        { label: "7 days", value: 10080 as const, minutes: 10080 },
    ];

    useEffect(() => {
        if (!open) {
            setUrl("");
            setCopied(false);
            setLoading(false);
            setSelectedPreset(60);
            setCustomHours(1);
            setCustomMinutes(0);
        }
    }, [open]);

    const handleCreate = async () => {
        let expiresInMinutes: number;

        if (selectedPreset === "custom") {
            expiresInMinutes = customHours * 60 + customMinutes;
        } else {
            expiresInMinutes = selectedPreset;
        }

        const expiresInSeconds = expiresInMinutes * 60;
        setLoading(true);
        try {
            const link = await onCreate(Math.max(60, expiresInSeconds || 600));
            setUrl(link);
        } finally {
            setLoading(false);
        }
    };

    const handleCopy = async () => {
        if (!url) return;
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='sm:max-w-lg  [&>button]:cursor-pointer'>
                <DialogHeader>
                    <DialogTitle>Generate a Temporary Link</DialogTitle>
                    <DialogDescription>
                        Share this file securely with a time-limited link
                    </DialogDescription>
                </DialogHeader>
                <div className='space-y-4'>
                    <div>
                        <label className='text-sm font-medium mb-3 block'>
                            Link expiration time
                        </label>
                        <div className='grid grid-cols-3 gap-2 mb-2'>
                            {presets.map(preset => {
                                const isActive =
                                    selectedPreset === preset.value;
                                return (
                                    <Button
                                        key={preset.value}
                                        type='button'
                                        variant={
                                            isActive ? "default" : "outline"
                                        }
                                        size='sm'
                                        onClick={() =>
                                            setSelectedPreset(preset.value)
                                        }
                                        className={`transition-all cursor-pointer ${isActive ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white hover:opacity-95" : ""}`}
                                    >
                                        {preset.label}
                                    </Button>
                                );
                            })}
                            <Button
                                type='button'
                                variant={
                                    selectedPreset === "custom"
                                        ? "default"
                                        : "outline"
                                }
                                size='sm'
                                onClick={() => setSelectedPreset("custom")}
                                className={`transition-all cursor-pointer ${selectedPreset === "custom" ? "bg-gradient-to-br from-indigo-500 to-violet-500 text-white hover:opacity-95" : ""}`}
                            >
                                Custom
                            </Button>
                        </div>

                        {selectedPreset === "custom" && (
                            <div className='mt-3 p-3 border rounded-lg bg-muted/30'>
                                <div className='text-sm font-medium mb-2'>
                                    Custom duration
                                </div>
                                <div className='grid grid-cols-2 gap-3'>
                                    <div>
                                        <label className='text-xs text-muted-foreground mb-1 block'>
                                            Hours
                                        </label>
                                        <Input
                                            type='number'
                                            min={0}
                                            value={customHours}
                                            onChange={e =>
                                                setCustomHours(
                                                    Number(e.target.value)
                                                )
                                            }
                                            className='h-9'
                                        />
                                    </div>
                                    <div>
                                        <label className='text-xs text-muted-foreground mb-1 block'>
                                            Minutes
                                        </label>
                                        <Input
                                            type='number'
                                            min={0}
                                            max={59}
                                            value={customMinutes}
                                            onChange={e =>
                                                setCustomMinutes(
                                                    Number(e.target.value)
                                                )
                                            }
                                            className='h-9'
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className='bg-green-50 border border-green-200 rounded-lg px-3 py-2'>
                        <p className='text-xs text-green-700'>
                            <strong>Note:</strong> The link remains active until
                            it expires, even if the file is private.
                        </p>
                    </div>

                    {url && (
                        <div className='space-y-2'>
                            <label className='text-sm font-medium block'>
                                Generated link
                            </label>
                            <div className='flex items-center gap-2'>
                                <Input
                                    readOnly
                                    value={url}
                                    className='flex-1 font-mono text-xs'
                                />
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    onClick={handleCopy}
                                    className='shrink-0'
                                >
                                    {copied ? (
                                        <>
                                            <Check className='h-4 w-4 mr-1' />
                                            Copied
                                        </>
                                    ) : (
                                        <>
                                            <Copy className='h-4 w-4 mr-1' />
                                            Copy
                                        </>
                                    )}
                                </Button>
                            </div>
                            <Button
                                type='button'
                                size='sm'
                                variant='secondary'
                                onClick={() => window.open(url, "_blank")}
                                className='w-full'
                            >
                                <ExternalLink className='h-4 w-4 mr-2' />
                                Open link in new tab
                            </Button>
                        </div>
                    )}
                </div>
                <DialogFooter className=' [&>button]:cursor-pointer'>
                    <Button
                        variant='outline'
                        onClick={() => onOpenChange(false)}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleCreate}
                        disabled={loading}
                        className='bg-gradient-to-br from-indigo-500 to-violet-500'
                    >
                        {loading ? "Generating..." : "Generate Link"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function humanSize(n: number) {
    if (n < 1000) return `${n} B`;
    if (n < 1000 * 1000) return `${(n / 1000).toFixed(1)} KB`;
    if (n < 1000 * 1000 * 1000) return `${(n / (1000 * 1000)).toFixed(2)} MB`;
    return `${(n / (1000 * 1000 * 1000)).toFixed(2)} GB`;
}
