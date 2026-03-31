// components/buckets/delete-file-dialog.tsx
"use client";
import React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";

interface DeleteFileDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    fileToDelete: string | null;
    versionIdToDelete: string | null;
    deleteType: "normal" | "version" | "marker";
    isDeleting: boolean;
    onDelete: () => void;
}

export default function DeleteFileDialog({
    open,
    onOpenChange,
    fileToDelete,
    versionIdToDelete,
    deleteType,
    isDeleting,
    onDelete,
}: DeleteFileDialogProps) {
    const fileName = fileToDelete?.split("/").filter(Boolean).pop();

    const getDialogTitle = () => {
        switch (deleteType) {
            case "marker":
                return "Remove Delete Marker";
            case "version":
                return "Delete Object Version";
            default:
                return "Delete File";
        }
    };

    const getDialogDescription = () => {
        switch (deleteType) {
            case "marker":
                return (
                    <>
                        Do you want to delete the object{" "}
                        <span className='font-mono font-semibold text-gray-900 break-all'>
                            &ldquo;{fileName}&rdquo;
                        </span>{" "}
                        by removing the delete marker?
                    </>
                );
            case "version":
                return (
                    <>
                        Do you want to delete version{" "}
                        <span className='font-mono font-semibold text-gray-900 break-all'>
                            &ldquo;{versionIdToDelete}&rdquo;
                        </span>{" "}
                        of{" "}
                        <span className='font-mono font-semibold text-gray-900 break-all'>
                            &ldquo;{fileName}&rdquo;
                        </span>{" "}
                        ?
                    </>
                );
            default:
                return (
                    <>
                        Do you want to remove the file{" "}
                        <span className='font-mono font-semibold text-gray-900 break-all'>
                            &ldquo;{fileName}&rdquo;
                        </span>{" "}
                        ?
                    </>
                );
        }
    };

    const getButtonText = () => {
        if (isDeleting) {
            return (
                <>
                    <Trash2 className='mr-2 h-4 w-4 animate-pulse' />
                    Deleting...
                </>
            );
        }
        if (deleteType === "marker") {
            return (
                <>
                    <Trash2 className='mr-2 h-4 w-4' />
                    Remove Marker
                </>
            );
        }
        return (
            <>
                <Trash2 className='mr-2 h-4 w-4' />
                Delete
            </>
        );
    };

    return (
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
                        {getDialogTitle()}
                    </DialogTitle>
                    <DialogDescription className='text-center text-gray-700 mt-2 text-xs sm:text-sm leading-relaxed'>
                        {getDialogDescription()}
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
                        onClick={onDelete}
                        disabled={isDeleting}
                        className='
                            cursor-pointer flex-1 h-10 sm:h-11
                            rounded-lg text-sm font-semibold 
                            bg-red-600 hover:bg-red-700 text-white 
                            transition-all duration-200 disabled:opacity-50
                        '
                    >
                        {getButtonText()}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}