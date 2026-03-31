"use client";

import React, { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Link2, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { shareFile } from "@/lib/api";

interface ShareObjectProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    userId: string;
    region: string;
    bucketName: string;
    filePath: string;
    versionId?: string;
}

export default function ShareObject({
    open,
    onOpenChange,
    userId,
    region,
    bucketName,
    filePath,
    versionId,
}: ShareObjectProps) {
    const [hours, setHours] = useState<string>("0");
    const [minutes, setMinutes] = useState<string>("10");
    const [loading, setLoading] = useState<boolean>(false);
    const [shareUrl, setShareUrl] = useState<string | null>(null);
    const [expiresInSeconds, setExpiresInSeconds] = useState<number | null>(
        null
    );

    const handleGenerate = async (): Promise<void> => {
        try {
            const hoursNum = parseInt(hours) || 0;
            const minsNum = parseInt(minutes) || 0;

            if (hoursNum === 0 && minsNum === 0) {
                toast.error("Please specify at least 1 minute for expiration.");
                return;
            }

            const expiresIn = hoursNum * 3600 + minsNum * 60;
            setLoading(true);
            setShareUrl(null);

            const result = await shareFile(
                userId,
                region,
                bucketName,
                filePath,
                versionId,
                expiresIn
            );

            if (result && result.url) {
                setShareUrl(result.url);
                setExpiresInSeconds(result.expiresIn ?? expiresIn);
                toast.success("Presigned URL created successfully!");
            } else {
                toast.error("Failed to create presigned URL.");
            }
        } catch (err: unknown) {
            const msg =
                err instanceof Error ? err.message : "Something went wrong.";
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleClose = (): void => {
        setShareUrl(null);
        setExpiresInSeconds(null);
        setHours("0");
        setMinutes("10");
        onOpenChange(false);
    };

    const handleCopy = async (): Promise<void> => {
        if (!shareUrl) return;
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Presigned URL copied to clipboard!");
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className='w-[calc(100%-2rem)] max-w-xl mx-auto sm:w-full [&>button]:cursor-pointer'>
                {/* Icon Circle */}
                <div className='flex justify-center mb-3 sm:mb-4'>
                    <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-xl'>
                        <Share2 className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                    </div>
                </div>

                <DialogHeader>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                        Share Object
                    </DialogTitle>
                    <DialogDescription className='text-center text-sm sm:text-base'>
                        Generate a temporary link to grant access for a specific duration
                    </DialogDescription>
                </DialogHeader>

                {!shareUrl ? (
                    <div className='px-1 sm:px-2 space-y-4 sm:space-y-5 mt-2 sm:mt-3'>
                        {/* Hours */}
                        <div>
                            <label className='block text-sm font-semibold mb-2 sm:mb-3 text-foreground'>
                                Number of hours
                            </label>
                            <Input
                                type='number'
                                min='0'
                                value={hours}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setHours(e.target.value)}
                                placeholder='Enter hours'
                                className='h-11 sm:h-12 border-2 border-gray-200 rounded-xl px-3 sm:px-4 bg-white hover:border-gray-300 focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-100 transition-all text-sm sm:text-base'
                            />
                        </div>

                        {/* Minutes */}
                        <div>
                            <label className='block text-sm font-semibold mb-2 sm:mb-3 text-foreground'>
                                Number of minutes
                            </label>
                            <Input
                                type='number'
                                min='0'
                                value={minutes}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setMinutes(e.target.value)}
                                placeholder='Enter minutes'
                                className='h-11 sm:h-12 border-2 border-gray-200 rounded-xl px-3 sm:px-4 bg-white hover:border-gray-300 focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-100 transition-all text-sm sm:text-base'
                            />
                        </div>

                        {/* Note */}
                        <div className='bg-green-50 border-2 border-green-200 rounded-xl p-3 sm:p-4'>
                            <p className='text-xs sm:text-sm text-green-800'>
                                <strong className='font-semibold'>Note:</strong> The link remains active
                                until it expires, even if the bucket and object
                                are private.
                            </p>
                        </div>

                        {/* Buttons */}
                        <div className='flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 pt-2 sm:pt-4'>
                            <Button
                                type='button'
                                variant='outline'
                                onClick={handleClose}
                                className='cursor-pointer w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleGenerate}
                                disabled={loading}
                                className='cursor-pointer w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className='mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin' />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Link2 className='mr-2 h-4 w-4 sm:h-5 sm:w-5' />
                                        Create Link
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className='px-1 sm:px-2 space-y-4 sm:space-y-5 mt-2 sm:mt-3'>
                        <div>
                            <label className='block text-sm font-semibold mb-2 sm:mb-3 text-foreground'>
                                Presigned URL Generated
                            </label>
                            <Input
                                type='text'
                                readOnly
                                value={shareUrl}
                                className='h-11 sm:h-12 border-2 border-gray-200 rounded-xl px-3 sm:px-4 bg-gray-50 text-sm sm:text-base cursor-text whitespace-nowrap overflow-x-auto'
                                style={{
                                    scrollbarWidth: "thin",
                                    scrollbarColor: "#d1d5db transparent",
                                }}
                            />
                            {expiresInSeconds && (
                                <p className='text-xs text-gray-500 mt-2 sm:mt-3'>
                                    Expires in{" "}
                                    <strong className='font-semibold text-gray-700'>
                                        {expiresInSeconds >= 3600
                                            ? (expiresInSeconds / 3600).toFixed(1) + " hours"
                                            : Math.round(expiresInSeconds / 60) + " minutes"}
                                    </strong>
                                </p>
                            )}
                        </div>

                        <DialogFooter className='flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 pt-4 sm:pt-6 border-t border-gray-200'>
                            <Button
                                type='button'
                                variant='outline'
                                onClick={handleClose}
                                className='w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                            >
                                Close
                            </Button>
                            <Button
                                onClick={handleCopy}
                                className='w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white'
                            >
                                <Copy className='mr-2 h-4 w-4 sm:h-5 sm:w-5' />
                                Copy URL
                            </Button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
