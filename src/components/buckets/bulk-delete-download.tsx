"use client";
import React from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Loader2, Trash2,Download } from "lucide-react";


interface BulkDeleteDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedCount: number;
    fileCount: number;
    folderCount: number;
    onConfirm: () => void;
    isDeleting: boolean;
}

export const BulkDeleteDialog: React.FC<BulkDeleteDialogProps> = ({
    open,
    onOpenChange,
    selectedCount,
    fileCount,
    folderCount,
    onConfirm,
    isDeleting,
}) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
            className='[&>button]:cursor-pointer
                sm:max-w-xl w-[92%]
                rounded-2xl
                px-4 py-5 sm:p-7
                transition-all duration-300
            '
        >
            {/* Icon */}
            <div className='flex justify-center mb-3 sm:mb-4'>
                <div className='w-18 h-18 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg'>
                    <Trash2 className='w-9 h-9 text-white' />
                </div>
            </div>

            {/* Header */}
            <DialogHeader>
                <DialogTitle className='text-center text-lg sm:text-xl font-semibold text-gray-900'>
                    Delete {selectedCount} Item{selectedCount !== 1 ? "s" : ""}
                </DialogTitle>

                <DialogDescription className='text-center text-gray-700 mt-2 text-xs sm:text-sm leading-relaxed'>
                    {fileCount > 0 && folderCount > 0 ? (
                        <>
                            Delete {fileCount} file{fileCount !== 1 ? "s" : ""} and{" "}
                            {folderCount} folder{folderCount !== 1 ? "s" : ""}? This
                            action cannot be undone.
                        </>
                    ) : fileCount > 0 ? (
                        <>
                            Delete {fileCount} file{fileCount !== 1 ? "s" : ""}? This
                            action cannot be undone.
                        </>
                    ) : (
                        <>
                            Delete {folderCount} folder{folderCount !== 1 ? "s" : ""}? This
                            action cannot be undone.
                        </>
                    )}
                </DialogDescription>
            </DialogHeader>

            {/* Footer Buttons */}
            <DialogFooter className='mt-7 flex flex-col sm:flex-row justify-between gap-3 px-0'>
                <Button
                    type='button'
                    variant='outline'
                    onClick={() => onOpenChange(false)}
                    disabled={isDeleting}
                    className='
                        cursor-pointer
                        flex-1 h-10 sm:h-11 
                        rounded-lg text-sm font-semibold 
                        border-2 hover:bg-gray-50 
                        transition-all duration-200
                    '
                >
                    Cancel
                </Button>

                <Button
                    type='button'
                    onClick={onConfirm}
                    disabled={isDeleting}
                    className='
                        cursor-pointer flex-1 h-10 sm:h-11
                        rounded-lg text-sm font-semibold 
                        bg-red-600 hover:bg-red-700 text-white
                        transition-all duration-200 disabled:opacity-50
                    '
                >
                    {isDeleting ? (
                        <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Deleting...
                        </>
                    ) : (
                        "Delete All"
                    )}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);


interface BulkDownloadDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    selectedCount: number;
    fileCount: number;
    onConfirm: () => void;
    isDownloading: boolean;
}
export const BulkDownloadDialog: React.FC<BulkDownloadDialogProps> = ({
    open,
    onOpenChange,
    selectedCount,
    fileCount,
    onConfirm,
    isDownloading,
}) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
            className='[&>button]:cursor-pointer
                sm:max-w-xl w-[92%] 
                rounded-2xl 
                px-4 py-5 sm:p-7
                transition-all duration-300
            '
        >
            {/* Icon */}
            <div className='flex justify-center mb-3 sm:mb-4'>
                <div className='w-18 h-18 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg'>
                    <Download className='w-9 h-9 text-white' />
                </div>
            </div>

            {/* Header */}
            <DialogHeader>
                <DialogTitle className='text-center text-lg sm:text-xl font-semibold text-gray-900'>
                    Download {fileCount} File{fileCount !== 1 ? 's' : ''}
                </DialogTitle>

                <DialogDescription className='text-center text-gray-700 mt-2 text-xs sm:text-sm leading-relaxed'>
                    Download {fileCount} file{fileCount !== 1 ? 's' : ''}? Files will be
                    downloaded to your default downloads folder.
                </DialogDescription>
            </DialogHeader>

            {/* Footer Buttons */}
            <DialogFooter className='mt-7 flex flex-col sm:flex-row justify-between gap-3 px-0'>
                <Button
                    type='button'
                    variant='outline'
                    onClick={() => onOpenChange(false)}
                    disabled={isDownloading}
                    className='
                        cursor-pointer
                        flex-1 h-10 sm:h-11
                        rounded-lg text-sm font-semibold 
                        border-2 hover:bg-gray-50 
                        transition-all duration-200
                    '
                >
                    Cancel
                </Button>

                <Button
                    type='button'
                    onClick={onConfirm}
                    disabled={isDownloading}
                    className='
                        cursor-pointer flex-1 h-10 sm:h-11
                        rounded-lg text-sm font-semibold 
                        bg-blue-600 hover:bg-blue-700 text-white 
                        transition-all duration-200 disabled:opacity-50
                    '
                >
                    {isDownloading ? (
                        <>
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            Downloading...
                        </>
                    ) : (
                        "Download All"
                    )}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
















