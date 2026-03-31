"use client";

import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { getConfigForPath } from "@/config/page-common.config";
import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { useUserAccess } from "@/hooks/use-account-status";
import { SuspensionDialog } from "@/components/SuspensionDialog";
import type { PageButton } from "@/config/page-common.config";

// ============ COMPONENT ============

export function PageCommon() {
    const pathname = usePathname();
    const router = useRouter();
    const config = getConfigForPath(pathname);
    const { status } = useUserAccess(); // ✅ Updated hook usage

    // ✅ Move all hooks to the top, before any early returns
    const [isVideoOpen, setVideoOpen] = useState(false);
    const [videoUrl, setVideoUrl] = useState("");
    const [isSuspensionDialogOpen, setSuspensionDialogOpen] = useState(false);
    const [spinningKey, setSpinningKey] = useState<string | null>(null);
    const [bucketLoadError, setBucketLoadError] = useState(false);

    // ✅ Extract dynamic params from pathname
    const extractParams = (path: string): Record<string, string> => {
        const segments = path.split("/").filter(Boolean);

        if (segments[0] === "buckets" && segments.length >= 3) {
            return {
                bucketName: segments[1],
                region: segments[2],
            };
        }

        return {};
    };

    const params = extractParams(pathname);

    useEffect(() => {
        if (!config) return;

        const handler = () => {
            setVideoUrl(config?.videoUrl || "");
            setVideoOpen(true);
        };
        window.addEventListener("openVideoTutorial", handler);
        return () => window.removeEventListener("openVideoTutorial", handler);
    }, [config]);

    useEffect(() => {
        const handler = (e: Event) => {
            const custom = e as CustomEvent<{ hasError: boolean }>;
            setBucketLoadError(custom.detail.hasError);
        };
        window.addEventListener("bucket-load-error", handler);
        return () => window.removeEventListener("bucket-load-error", handler);
    }, []);

    // ✅ Now we can have early returns after all hooks
    if (!config || !config.showHeader) return null;

    const handleAction = (
        action:
            | string
            | (() => void)
            | ((params?: Record<string, string>) => void | string),
        btn?: PageButton
    ) => {
        const isBillingRoute =
            typeof action === "string" &&
            (action.startsWith("/billing") ||
                action.includes("billing") ||
                btn?.text.toLowerCase().includes("billing") ||
                btn?.text.toLowerCase().includes("upgrade"));

        if (status === "suspended" && !isBillingRoute) {
            setSuspensionDialogOpen(true);
            return;
        }

        if (typeof action === "string") {
            if (action.startsWith("event:")) {
                const evt = action.slice("event:".length);
                if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent(evt));
                    return;
                }
            }
            router.push(action);
        } else if (typeof action === "function") {
            const result = action(params);

            // ✅ If function returns a string (URL), navigate to it
            if (typeof result === "string" && result !== "#") {
                router.push(result);
            }
            // Otherwise, it's a custom event handler (already executed via dispatchEvent)
        }
    };

    return (
        <div className='w-full bg-transparent'>
            {/* Removed px-3 lg:px-4 2xl:px-5 - padding is handled by AppShell */}
            <div className='w-full pt-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4'>
                {/* Title & Description */}
                <div className='flex-1 min-w-0 flex items-center gap-4'>
                    {config.showBackButton && (
                        <Button
                            variant='ghost'
                            size='lg'
                            onClick={() => router.back()}
                            className='size-12 rounded-xl text-[#7A8093] hover:text-[#20232C] hover:bg-[#F1F3F4] transition-all duration-200 flex-shrink-0'
                        >
                            <ArrowLeft className='size-8' />
                        </Button>
                    )}
                    <div className='flex-1 min-w-0'>
                        <h1
                            className='text-[30px] font-semibold mb-1'
                            style={{
                                color: "#20232C",
                                lineHeight: "42px",
                                letterSpacing: "0%",
                            }}
                        >
                            {config.title}
                        </h1>
                        <p
                            className='text-base font-medium'
                            style={{
                                color: "#7A8093",
                                lineHeight: "24px",
                                letterSpacing: "0%",
                            }}
                        >
                            {config.description}
                        </p>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className='flex flex-wrap items-center gap-3 justify-start xl:justify-end'>
                    {config.buttons.map((btn, idx) => {
                        const Icon = btn.icon;
                        const isDisabled =
                            bucketLoadError &&
                            (btn.modalId === "upload-file" ||
                                btn.modalId === "create-folder" ||
                                btn.modalId === "bucket-settings");

                        return (
                            <Button
                                key={`${btn.text}-${idx}`}
                                onClick={() => {
                                    const key = `${btn.text}-${idx}`;

                                    // start spin only for Refresh
                                    if (btn.text === "Refresh") {
                                        setSpinningKey(key);
                                    }

                                    handleAction(btn.action, btn);

                                    // stop spin after a short delay (or replace with real loading state)
                                    if (btn.text === "Refresh") {
                                        setTimeout(
                                            () => setSpinningKey(null),
                                            800
                                        );
                                    }
                                }}
                                variant={btn.variant}
                                size='default'
                                className={`
                                  ${btn.className || ""}
                                  flex items-center justify-center gap-2 whitespace-nowrap
                                  h-10 px-4 py-2
                                  text-sm font-medium
                                  transition-colors
                                  ${isDisabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}
                              `}
                            >
                                {Icon && (
                                    <Icon
                                        className={`h-4 w-4 transition-transform duration-700 ${
                                            spinningKey === `${btn.text}-${idx}`
                                                ? "animate-spin"
                                                : ""
                                        }`}
                                    />
                                )}
                                <span>{btn.text}</span>
                            </Button>
                        );
                    })}
                </div>
            </div>

            {/* Video Tutorial Modal */}
            <Dialog open={isVideoOpen} onOpenChange={setVideoOpen}>
                <DialogContent
                    className='
            max-w-[100vw]
            w-[100vw]
            h-[38vh]
            p-0 
            overflow-hidden
            border-0
            [&>button]:top-2
          '
                >
                    <VisuallyHidden>
                        <DialogTitle>Zata Tutorial Video</DialogTitle>
                    </VisuallyHidden>

                    <div className='w-full h-full bg-white'>
                        {videoUrl ? (
                            <iframe
                                src={videoUrl}
                                title='Zata Tutorial Video'
                                allow='autoplay; fullscreen'
                                allowFullScreen
                                className='w-full h-full object-cover'
                                style={{ border: "none" }}
                            ></iframe>
                        ) : (
                            <div className='flex items-center justify-center h-full text-slate-400'>
                                No video link provided
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Suspension Dialog */}
            <SuspensionDialog
                open={isSuspensionDialogOpen}
                onClose={() => setSuspensionDialogOpen(false)}
            />
        </div>
    );
}
