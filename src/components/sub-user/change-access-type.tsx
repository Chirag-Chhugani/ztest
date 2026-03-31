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
import { Shield, Loader2 } from "lucide-react";

interface ChangeAccessTypeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    subuser: {
        username: string;
        email: string;
    } | null;
    newAccessType: string;
    isUpdating: boolean;
    onConfirm: () => void;
}

const getAccessTypeLabel = (type: string) => {
    switch (type) {
        case "read-write":
            return "Read-Write";
        case "read-only":
            return "Read-Only";
        case "write-only":
            return "Write-Only";
        default:
            return type;
    }
};

const getAccessTypeDescription = (type: string) => {
    switch (type) {
        case "read-write":
            return "Can read, write, and modify all accessible content";
        case "read-only":
            return "Can only view content, no modifications allowed";
        case "write-only":
            return "Can only upload content, cannot read existing files";
        default:
            return "";
    }
};

const getAccessTypeColor = (type: string) => {
    switch (type) {
        case "read-write":
            return "emerald";
        case "read-only":
            return "blue";
        case "write-only":
            return "amber";
        default:
            return "blue";
    }
};

export function ChangeAccessTypeDialog({
    open,
    onOpenChange,
    subuser,
    newAccessType,
    isUpdating,
    onConfirm,
}: ChangeAccessTypeDialogProps) {
    if (!subuser) return null;

    const color = getAccessTypeColor(newAccessType);
    const colorClasses = {
        emerald: "bg-gradient-to-br from-emerald-500 to-green-600",
        blue: "bg-gradient-to-br from-blue-500 to-indigo-600",
        amber: "bg-gradient-to-br from-amber-500 to-orange-600",
    }[color];

    const buttonColorClasses = {
        emerald: "bg-emerald-600 hover:bg-emerald-700",
        blue: "bg-blue-600 hover:bg-blue-700",
        amber: "bg-amber-600 hover:bg-amber-700",
    }[color];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className='sm:max-w-xl w-[92%] 
          rounded-2xl 
          px-4 py-6 sm:p-8
          transition-all duration-300 
          max-h-[90vh] overflow-y-auto
          [&>button]:cursor-pointer
        '
                style={{ backdropFilter: "none", background: "white" }}
            >
                {/* Icon */}
                <div className='flex justify-center mb-4 sm:mb-6'>
                    <div
                        className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${colorClasses}`}
                    >
                        <Shield className='w-10 h-10 text-white' />
                    </div>
                </div>

                {/* Header */}
                <DialogHeader>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold text-gray-900'>
                        Change Access Type
                    </DialogTitle>
                    <DialogDescription className='text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base'>
                        You are about to change the default access type for{" "}
                        <span className='font-semibold text-gray-900'>
                            {subuser.username}
                        </span>{" "}
                        (<span className='text-gray-600'>{subuser.email}</span>)
                    </DialogDescription>
                </DialogHeader>

                {/* Access Type Preview */}
                <div className='mt-6 p-4 border-2 rounded-xl bg-gradient-to-r from-gray-50 to-gray-100'>
                    <div className='flex items-center justify-between'>
                        <div>
                            <div className='font-semibold text-gray-900'>
                                New Access Type
                            </div>
                            <div className='text-sm text-gray-600 mt-1'>
                                {getAccessTypeDescription(newAccessType)}
                            </div>
                        </div>
                        <div
                            className={`px-4 py-2 rounded-lg bg-${color}-100 text-${color}-700 font-bold`}
                        >
                            {getAccessTypeLabel(newAccessType)}
                        </div>
                    </div>
                </div>

                {/* Important Note */}
                <div className='mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
                    <div className='flex items-start gap-2'>
                        <div className='text-blue-600'>ℹ️</div>
                        <div className='text-sm text-blue-800'>
                            <span className='font-semibold'>Note:</span> This
                            permission level applies to all buckets where this
                            subuser has access.. Individual bucket permissions
                            cannot exceed this access level.
                        </div>
                    </div>
                </div>

                {/* Footer Buttons */}
                <DialogFooter className='mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2'>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={() => onOpenChange(false)}
                        disabled={isUpdating}
                        className='cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              border-2 hover:bg-gray-50 
              transition-all duration-200
            '
                    >
                        Cancel
                    </Button>
                    <Button
                        type='button'
                        onClick={onConfirm}
                        disabled={isUpdating}
                        className={`cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              text-white 
              transition-all duration-200
              ${buttonColorClasses}
            `}
                    >
                        {isUpdating ? (
                            <>
                                <Loader2 className='mr-2 h-5 w-5 animate-spin' />
                                Updating...
                            </>
                        ) : (
                            <>
                                <Shield className='mr-2 h-5 w-5' />
                                Confirm Change
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
