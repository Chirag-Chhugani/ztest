// components/buckets/delete-bucket-dialog.tsx
"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Trash2, AlertTriangle, AlertCircle, Loader2 } from "lucide-react";
import { useDeleteBucket } from "@/hooks/use-buckets";

// ============ TYPE DEFINITIONS ============

interface DeleteBucketDialogProps {
    bucketName: string;
    region: string;
    userId: string;
    objectCount?: number;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onSuccess?: () => void;
    redirectOnSuccess?: boolean;
}

interface ApiError extends Error {
    code?: string;
    status?: number;
}

// ============ COMPONENT ============

export default function DeleteBucketDialog({
    bucketName,
    region,
    userId,
    objectCount = 0,
    open: controlledOpen,
    onOpenChange,
    onSuccess,
    redirectOnSuccess = false,
}: DeleteBucketDialogProps) {
    const router = useRouter();

    const [internalOpen, setInternalOpen] = useState(false);
    const [confirmName, setConfirmName] = useState("");
    const [showForceDelete, setShowForceDelete] = useState(false);

    const isDeletingRef = useRef(false);
    const deleteToastIdRef = useRef<string | null>(null);

    const { mutateAsync: deleteBucketAsync, isPending: isDeleting } =
        useDeleteBucket(userId, [region]);

    const isControlled = controlledOpen !== undefined;
    const isOpen = isControlled ? controlledOpen : internalOpen;

    const setIsOpen = useCallback(
        (value: boolean) => {
            if (isControlled) {
                onOpenChange?.(value);
            } else {
                setInternalOpen(value);
            }
        },
        [isControlled, onOpenChange]
    );

    useEffect(() => {
        if (!isOpen) {
            setConfirmName("");
            setShowForceDelete(false);
            isDeletingRef.current = false;
            if (deleteToastIdRef.current) {
                toast.dismiss(deleteToastIdRef.current);
                deleteToastIdRef.current = null;
            }
        }
    }, [isOpen]);

    const closeAllDialogs = useCallback(() => {
        setShowForceDelete(false);
        setIsOpen(false);
    }, [setIsOpen]);

    const getErrorCode = (error: unknown): string | undefined => {
        if (error && typeof error === "object") {
            return (error as ApiError).code;
        }
        return undefined;
    };

    const getErrorMessage = (error: unknown): string => {
        if (error && typeof error === "object") {
            return (error as ApiError).message || "An error occurred";
        }
        return "An error occurred";
    };

    const handleDelete = useCallback(async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;

        toast.dismiss();

        if (confirmName !== bucketName) {
            toast.error("Type the bucket name exactly to confirm deletion.", {
                id: "delete-validation",
            });
            isDeletingRef.current = false;
            return;
        }

        if (objectCount > 0) {
            setShowForceDelete(true);
            isDeletingRef.current = false;
            return;
        }

        const toastId = `delete-${bucketName}`;
        deleteToastIdRef.current = toastId;

        try {
            await deleteBucketAsync({
                region,
                name: bucketName,
                force: false,
            });

            toast.success(`Bucket "${bucketName}" deleted successfully`, {
                id: toastId,
                duration: 3000,
            });

            setIsOpen(false);

            onSuccess?.();
            if (redirectOnSuccess) {
                router.push("/buckets");
            }
        } catch (error) {
            const errorCode = getErrorCode(error);
            const errorMessage = getErrorMessage(error);

            if (
                errorCode === "UPLOADS_IN_PROGRESS" ||
                errorMessage.toLowerCase().includes("uploads are in progress")
            ) {
                toast.error(
                    errorMessage ||
                        "Cannot delete bucket while uploads are in progress",
                    {
                        id: toastId,
                        duration: 3000,
                    }
                );
                closeAllDialogs();
                return;
            }

            if (errorCode === "BucketNotEmpty") {
                toast.dismiss(toastId);
                setShowForceDelete(true);
                return;
            }

            toast.error(errorMessage || "Failed to delete bucket", {
                id: toastId,
                duration: 3000,
            });
        } finally {
            isDeletingRef.current = false;
            deleteToastIdRef.current = null;
        }
    }, [
        confirmName,
        bucketName,
        objectCount,
        deleteBucketAsync,
        region,
        setIsOpen,
        onSuccess,
        redirectOnSuccess,
        router,
        closeAllDialogs,
    ]);

    const handleForceDelete = useCallback(async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;

        toast.dismiss();

        const toastId = `force-delete-${bucketName}`;
        deleteToastIdRef.current = toastId;

        try {
            await deleteBucketAsync({
                region,
                name: bucketName,
                force: true,
            });

            toast.success(
                `Bucket "${bucketName}" and all its contents have been deleted`,
                { id: toastId, duration: 3000 }
            );

            setIsOpen(false);

            onSuccess?.();
            if (redirectOnSuccess) {
                router.push("/buckets");
            }
        } catch (error) {
            const errorCode = getErrorCode(error);
            const errorMessage = getErrorMessage(error);

            if (
                errorCode === "UPLOADS_IN_PROGRESS" ||
                errorMessage.toLowerCase().includes("uploads are in progress")
            ) {
                toast.error(
                    errorMessage ||
                        "Cannot delete bucket while uploads are in progress",
                    {
                        id: toastId,
                        duration: 3000,
                    }
                );
                closeAllDialogs();
                return;
            }

            toast.error(errorMessage || "Failed to force delete bucket", {
                id: toastId,
                duration: 3000,
            });
        } finally {
            isDeletingRef.current = false;
            deleteToastIdRef.current = null;
        }
    }, [
        bucketName,
        deleteBucketAsync,
        region,
        setIsOpen,
        onSuccess,
        redirectOnSuccess,
        router,
        closeAllDialogs,
    ]);

    const closeNormalDelete = useCallback(() => {
        setIsOpen(false);
    }, [setIsOpen]);

    const closeForceDelete = useCallback(() => {
        closeAllDialogs();
    }, [closeAllDialogs]);

    return (
        <>
            {/* Normal Delete Dialog */}
            <Dialog
                open={isOpen && !showForceDelete}
                onOpenChange={value => {
                    if (!value) closeNormalDelete();
                }}
            >
                <DialogContent className='sm:max-w-md w-11/12 [&>button]:cursor-pointer'>
                    <div className='flex justify-center mb-3 sm:mb-4'>
                        <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-100 flex items-center justify-center'>
                            <Trash2 className='w-7 h-7 sm:w-8 sm:h-8 text-red-600' />
                        </div>
                    </div>

                    <DialogHeader>
                        <DialogTitle className='text-center text-lg sm:text-xl font-semibold'>
                            Delete Bucket
                        </DialogTitle>
                        <DialogDescription className='text-center text-xs sm:text-sm text-gray-600'>
                            This action cannot be undone. Type the bucket name
                            to confirm.
                        </DialogDescription>
                    </DialogHeader>

                    <div className='space-y-3 sm:space-y-4 mt-3 sm:mt-4'>
                        <div className='bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200'>
                            <label className='text-xs sm:text-sm font-medium text-gray-700 text-center block'>
                                Type{" "}
                                <span className='font-mono font-semibold'>
                                    &ldquo;{bucketName}&rdquo;
                                </span>{" "}
                                to confirm
                            </label>
                        </div>

                        <div className='space-y-2'>
                            <Input
                                placeholder='Enter bucket name'
                                value={confirmName}
                                onChange={e => setConfirmName(e.target.value)}
                                className='h-9 sm:h-11 text-sm'
                                autoComplete='off'
                            />
                        </div>
                    </div>

                    <DialogFooter className='mt-4 sm:mt-6 gap-2 sm:gap-3 [&>button]:cursor-pointer'>
                        <Button
                            variant='outline'
                            onClick={closeNormalDelete}
                            className='flex-1 h-9 sm:h-11 rounded-lg border-2 hover:bg-gray-50 font-medium text-sm'
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant='destructive'
                            onClick={e => {
                                e.stopPropagation();
                                void handleDelete();
                            }}
                            disabled={confirmName !== bucketName || isDeleting}
                            className='flex-1 h-9 sm:h-11 rounded-lg font-medium text-sm'
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className='w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2 animate-spin' />
                                    Deleting...
                                </>
                            ) : (
                                "Delete Bucket"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Force Delete Dialog */}
            <Dialog open={showForceDelete} onOpenChange={closeForceDelete}>
                <DialogContent className='sm:max-w-md w-11/12 [&>button]:cursor-pointer'>
                    <div className='flex justify-center mb-3 sm:mb-4'>
                        <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-red-100 flex items-center justify-center'>
                            <AlertTriangle className='w-7 h-7 sm:w-8 sm:h-8 text-red-600' />
                        </div>
                    </div>

                    <DialogHeader>
                        <DialogTitle className='text-center text-lg sm:text-xl font-semibold text-red-600'>
                            Force Delete Required
                        </DialogTitle>
                        <DialogDescription className='text-center text-xs sm:text-sm text-gray-600'>
                            This bucket is not empty. All contents will be
                            permanently deleted.
                        </DialogDescription>
                    </DialogHeader>

                    <div className='space-y-3 sm:space-y-4 mt-3 sm:mt-4'>
                        <div className='bg-red-50 p-3 sm:p-4 rounded-lg border border-red-100'>
                            <div className='flex items-start gap-2'>
                                <AlertCircle className='w-4 h-4 sm:w-5 sm:h-5 text-red-500 mt-0.5 flex-shrink-0' />
                                <p className='text-xs sm:text-sm text-red-700'>
                                    <span className='font-semibold'>
                                        Warning:
                                    </span>{" "}
                                    This action will permanently delete all
                                    objects and their versions in{" "}
                                    <span className='font-mono font-semibold'>
                                        &ldquo;{bucketName}&rdquo;
                                    </span>
                                    .
                                </p>
                            </div>
                        </div>

                        <div className='bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-200'>
                            <p className='text-xs sm:text-sm text-center text-gray-700'>
                                Bucket to delete:{" "}
                                <span className='font-mono font-semibold'>
                                    &ldquo;{bucketName}&rdquo;
                                </span>
                            </p>
                        </div>
                    </div>

                    <DialogFooter className='mt-4 sm:mt-6 gap-2 sm:gap-3 [&>button]:cursor-pointer'>
                        <Button
                            variant='outline'
                            onClick={closeForceDelete}
                            className='flex-1 h-9 sm:h-11 rounded-lg border-2 hover:bg-gray-50 font-medium text-sm'
                            disabled={isDeleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant='destructive'
                            onClick={e => {
                                e.stopPropagation();
                                void handleForceDelete();
                            }}
                            disabled={isDeleting}
                            className='flex-1 h-9 sm:h-11 rounded-lg font-medium text-sm bg-red-600 hover:bg-red-700'
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className='w-3.5 h-3.5 sm:w-4 sm:h-4 mr-2 animate-spin' />
                                    Deleting...
                                </>
                            ) : (
                                "Delete All Contents"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
