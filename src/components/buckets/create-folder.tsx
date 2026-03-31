"use client";

import React, { useState, useCallback } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, FolderPlus } from "lucide-react";
import { createFolder } from "@/lib/api";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import type { Session } from "next-auth";

// ============ TYPE DEFINITIONS ============

interface ExtendedSession extends Session {
    accessToken?: string;
}

interface CreateFolderProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    userId: string;
    region: string;
    bucketName: string;
    currentPrefix: string;
    onSuccess: () => void;
    showVersions?: boolean;
    onSuccessVersions?: () => void;
}

interface CreateFolderError {
    message?: string;
}

// ============ CONSTANTS ============

const MAX_FOLDER_NAME_LENGTH = 50;
const FOLDER_NAME_REGEX = /^[a-zA-Z0-9_-]+$/;
const FOLDER_NAME_ERROR_MESSAGE =
    "Folder name can only contain letters, numbers, hyphens, and underscores";
const EMPTY_FOLDER_ERROR_MESSAGE = "Folder name cannot be empty";

// ============ HELPER FUNCTIONS ============

const isCreateFolderError = (error: unknown): error is CreateFolderError => {
    return typeof error === "object" && error !== null && "message" in error;
};

const getErrorMessage = (error: unknown): string => {
    if (isCreateFolderError(error)) {
        return error.message || "Failed to create folder. Please try again.";
    }
    if (error instanceof Error) {
        return error.message || "Failed to create folder. Please try again.";
    }
    return "Failed to create folder. Please try again.";
};

const isValidFolderName = (name: string): boolean => {
    return FOLDER_NAME_REGEX.test(name);
};

const validateFolderName = (name: string): string | null => {
    const trimmedName = name.trim();
    if (!trimmedName) return EMPTY_FOLDER_ERROR_MESSAGE;
    if (!isValidFolderName(trimmedName)) return FOLDER_NAME_ERROR_MESSAGE;
    return null;
};

// ============ MAIN COMPONENT ============

export default function CreateFolder({
    open,
    onOpenChange,
    userId,
    region,
    bucketName,
    currentPrefix,
    onSuccess,
    showVersions,
    onSuccessVersions,
}: CreateFolderProps) {
    const [folderName, setFolderName] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const { data: session } = useSession();
    const token = (session as ExtendedSession | null)?.accessToken;

    // ============ HANDLERS ============

    const handleSubmit = useCallback(
        async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
            e.preventDefault();

            const validationError = validateFolderName(folderName);
            if (validationError) {
                toast.error(validationError);
                return;
            }

            setIsLoading(true);

            try {
                const prefix = currentPrefix
                    ? `${currentPrefix}${folderName}`
                    : folderName;

                await createFolder(userId, region, bucketName, prefix);

                toast.success(`Folder "${folderName}" created successfully`);

                setFolderName("");
                onOpenChange(false);

                onSuccess();
                if (onSuccessVersions) {
                    onSuccessVersions();
                }
            } catch (err: unknown) {
                const errorMessage = getErrorMessage(err);
                toast.error(errorMessage);
            } finally {
                setIsLoading(false);
            }
        },
        [
            folderName,
            currentPrefix,
            userId,
            region,
            bucketName,
            token,
            onOpenChange,
            onSuccess,
            showVersions,
            onSuccessVersions,
        ]
    );

    const handleClose = useCallback((): void => {
        if (!isLoading) {
            setFolderName("");
            onOpenChange(false);
        }
    }, [isLoading, onOpenChange]);

    const handleInputChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>): void => {
            setFolderName(e.target.value);
        },
        []
    );

    const isValid = folderName.trim() && isValidFolderName(folderName.trim());

    // ============ RENDER ============

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className='w-[calc(100%-2rem)] max-w-xl mx-auto sm:w-full [&>button]:cursor-pointer'>
                {/* Icon Circle */}
                <div className='flex justify-center mb-3 sm:mb-4'>
                    <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-xl'>
                        <FolderPlus className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                    </div>
                </div>

                <DialogHeader>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                        Create New Folder
                    </DialogTitle>
                    <DialogDescription className='text-center text-sm sm:text-base px-2'>
                        {currentPrefix ? (
                            <span className='block'>
                                Creating folder in:{" "}
                                <span
                                    className='ml-2 text-base break-all'
                                    title={currentPrefix}
                                >
                                    {currentPrefix.length > 40
                                        ? `...${currentPrefix.slice(-40)}`
                                        : currentPrefix}
                                </span>
                            </span>
                        ) : (
                            "Create a new folder in this bucket"
                        )}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit}>
                    <div className='px-1 sm:px-2 space-y-4 sm:space-y-6'>
                        <div>
                            <div className='flex items-center justify-between mb-2 sm:mb-3'>
                                <label className='block text-sm font-semibold text-foreground'>
                                    Folder Name
                                </label>
                            </div>
                            <Input
                                id='folderName'
                                placeholder='my-folder-name'
                                value={folderName}
                                onChange={handleInputChange}
                                disabled={isLoading}
                                autoComplete='off'
                                maxLength={MAX_FOLDER_NAME_LENGTH}
                                className='h-11 sm:h-12 border-2 border-gray-200 rounded-xl px-3 sm:px-4 bg-white hover:border-gray-300 focus:border-blue-500 focus:outline-none focus:shadow-lg focus:shadow-blue-100 transition-all text-sm sm:text-base'
                            />

                            {/* Helper Text */}
                            {folderName.length >= MAX_FOLDER_NAME_LENGTH ? (
                                <p className='text-xs text-red-500 mt-2 sm:mt-3'>
                                    Folder name cannot exceed{" "}
                                    {MAX_FOLDER_NAME_LENGTH} characters
                                </p>
                            ) : !folderName.trim() ? (
                                <p className='text-xs text-gray-500 mt-2 sm:mt-3'>
                                    Only letters, numbers, hyphens, and
                                    underscores allowed
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <DialogFooter className='mt-6 sm:mt-8 flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 px-1 sm:px-2 [&>button]:cursor-pointer'>
                        <Button
                            type='button'
                            variant='outline'
                            onClick={handleClose}
                            disabled={isLoading}
                            className='w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                        >
                            Cancel
                        </Button>
                        <Button
                            type='submit'
                            disabled={isLoading || !isValid}
                            className='w-full sm:flex-1 h-11 sm:h-12 rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50'
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className='mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin' />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <FolderPlus className='mr-2 h-4 w-4 sm:h-5 sm:w-5' />
                                    Create Folder
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
