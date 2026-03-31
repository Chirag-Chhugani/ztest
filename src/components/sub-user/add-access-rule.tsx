"use client";

import { useState, useEffect, useRef } from "react";
import { Loader2, Shield, Globe, Eye, FolderPlus, AlertCircle, Zap, ArrowUp, RefreshCw } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { createBucketAccessRule, getObjects, createFolder } from "@/lib/api";
import { cn } from "@/lib/utils";
import { PERMISSION_PRESETS } from "@/lib/policy-presets";
import type { AccessConditions } from "@/types/access";

/* ---------------------------------- Types --------------------------------- */

type PermissionLevel = "view" | "upload" | "view_upload" | "full";

/* ---------------------------------- Props --------------------------------- */

interface AddAccessDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    bucketName: string;
    region: string;
    subuserKCId: string;
    subuserUsername: string;
    userId: string; // Added userId prop for API calls
    onSuccess: () => void;
}

/* -------------------------------- Component -------------------------------- */

export function AddAccessDialog({
    open,
    onOpenChange,
    bucketName,
    region,
    subuserKCId,
    subuserUsername,
    userId,
    onSuccess,
}: AddAccessDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [prefixError, setPrefixError] = useState<string | null>(null);

    // Form state
    const [permissionLevel, setPermissionLevel] = useState<PermissionLevel>("view");
    const [prefix, setPrefix] = useState("");
    const [notes, setNotes] = useState("");

    // Confirmation dialog state
    const [confirmState, setConfirmState] = useState<{
        open: boolean;
        title: string;
        description: string;
        confirmText?: string;
        highlightedPaths?: string[];
    }>({
        open: false,
        title: "",
        description: "",
        confirmText: "Create",
        highlightedPaths: [],
    });
    const confirmResolver = useRef<((value: boolean) => void) | null>(null);

    const PERMISSION_OPTIONS: Record<
        PermissionLevel,
        { label: string; description: string; icon: React.ComponentType<{ className?: string }>; color: string }
    > = {
        view: {
            label: "View Only",
            description: "Read and list",
            icon: Eye,
            color: "text-blue-600",
        },
        upload: {
            label: "Upload Only",
            description: "Create and upload",
            icon: ArrowUp,
            color: "text-emerald-600",
        },
        view_upload: {
            label: "View & Upload",
            description: "Read and write",
            icon: RefreshCw,
            color: "text-purple-600",
        },
        full: {
            label: "Full Access",
            description: "Complete control",
            icon: Zap,
            color: "text-orange-600",
        },
    };

    function resetForm() {
        setPermissionLevel("view");
        setPrefix("");
        setNotes("");
        setError(null);
        setPrefixError(null);
    }

    useEffect(() => {
        if (!open) {
            resetForm();
        }
    }, [open]);

    /* ------------------------- Prefix Validation ------------------------- */

    const validatePrefix = (value: string): string | null => {
        if (!value.trim()) {
            return null; // Empty is valid (bucket-level access)
        }

        // Check for invalid endings
        if (value.endsWith('/')) {
            return "Path cannot end with '/'";
        }
        if (value.endsWith('*')) {
            return "Path cannot end with '*'";
        }
        if (value.endsWith('/*')) {
            return "Path cannot end with '/*'";
        }

        return null;
    };

    const handlePrefixChange = (value: string) => {
        setPrefix(value);
        const validationError = validatePrefix(value);
        setPrefixError(validationError);
    };

    /* ------------------------- Confirmation helpers ------------------------- */

    const askForConfirmation = (
        title: string,
        description: string,
        confirmText = "Create",
        highlightedPaths: string[] = []
    ) =>
        new Promise<boolean>((resolve) => {
            confirmResolver.current = resolve;
            setConfirmState({ open: true, title, description, confirmText, highlightedPaths });
        });

    const resolveConfirmation = (value: boolean) => {
        setConfirmState((prev) => ({ ...prev, open: false }));
        if (confirmResolver.current) {
            confirmResolver.current(value);
            confirmResolver.current = null;
        }
    };

    /* ------------------------- Folder check and create ----------------------- */

    const checkAndCreateFolderIfMissing = async (path: string) => {
        if (!bucketName || !region) {
            toast.error("Bucket and region information is missing");
            return false;
        }

        const trimmedPath = path.trim();
        if (!trimmedPath) {
            return true; // Empty path means bucket-level access, no folder needed
        }

        try {
            const listResult = await getObjects(userId, region, bucketName, trimmedPath, 1);
            const hasAnyItem = Array.isArray(listResult.items) && listResult.items.length > 0;

            if (hasAnyItem) {
                return true; // Folder exists
            }

            // Folder doesn't exist, ask user if they want to create it
            const shouldCreate = await askForConfirmation(
                "Create Folder?",
                `The folder "${trimmedPath}" does not exist in this bucket. Create it first, before adding the access rule.`,
                "Create Folder",
                [trimmedPath]
            );

            if (!shouldCreate) {
                return false;
            }

            await createFolder(userId, region, bucketName, trimmedPath);
            // toast.success(`Folder "${trimmedPath}" created successfully`);
            return true;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to check folder existence";
            toast.error(message);
            return false;
        }
    };

    /* ------------------------------- Submit logic ------------------------------ */

    const handleCreate = async () => {
        // Validate prefix before submission
        const validationError = validatePrefix(prefix);
        if (validationError) {
            setPrefixError(validationError);
            toast.error(validationError);
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            // Check and create folder if needed (only when prefix is specified)
            if (prefix.trim()) {
                const folderReady = await checkAndCreateFolderIfMissing(prefix);
                if (!folderReady) {
                    setIsSubmitting(false);
                    return; // User cancelled or folder creation failed
                }
            }

            // Map permission level to actions
            const selectedPreset = PERMISSION_PRESETS[permissionLevel];
            const actions = selectedPreset ? selectedPreset.actions : [];
            const conditions: AccessConditions = {};

            await createBucketAccessRule(bucketName, {
                bucket_region: region,
                grantee_type: "subuser",
                grantee_id: subuserKCId,
                grantee_display_name: subuserUsername,
                effect: "Allow",
                permission_preset: permissionLevel,
                actions,
                scope_type: prefix.trim() ? "prefix" : "bucket",
                resources: prefix.trim() ? [prefix.trim()] : undefined,
                conditions: Object.keys(conditions).length ? conditions : undefined,
                notes: notes.trim() || undefined,
            });

            toast.success("Access rule created successfully");
            onOpenChange(false);
            onSuccess();

            // Reset form
            resetForm();
        } catch (err) {
            console.error(err);
            const errorMsg = err instanceof Error ? err.message : "Failed to create access rule";
            setError(errorMsg);
            toast.error(errorMsg);
        } finally {
            setIsSubmitting(false);
        }
    };

    /* ---------------------------------- JSX ---------------------------------- */

    const IconComponent = PERMISSION_OPTIONS[permissionLevel].icon;

    return (
        <>
            <Dialog open={open && !confirmState.open} onOpenChange={onOpenChange}>
                <DialogContent className='[&>button]:cursor-pointer sm:max-w-[500px] max-w-[96%] rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto scrollbar-hide [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]'>
                    {/* Compact Icon */}
                    <div className='flex justify-center'>
                        <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg'>
                            <Shield className='w-7 h-7 sm:w-8 sm:h-8 text-white' />
                        </div>
                    </div>

                    {/* Header */}
                    <DialogHeader className='space-y-1.5'>
                        <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                            Add Access Rule
                        </DialogTitle>
                        <DialogDescription className='text-center text-sm text-gray-600'>
                            Configure access for{" "}
                            <strong className='text-[#23272E]'>
                                {subuserUsername}
                            </strong>
                        </DialogDescription>
                    </DialogHeader>

                    {/* Error Message */}
                    {error && (
                        <div className='bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium'>
                            {error}
                        </div>
                    )}

                    {/* Form */}
                    <form
                        onSubmit={e => {
                            e.preventDefault();
                            handleCreate();
                        }}
                        className='space-y-3 sm:space-y-4'
                    >
                        {/* Permission Level */}
                        <div className='space-y-1.5'>
                            <Label className='text-xs sm:text-sm font-semibold flex items-center gap-1.5'>
                                <Shield className='w-3.5 h-3.5 sm:w-4 sm:h-4' />{" "}
                                Permission <span className='text-red-500'>*</span>
                            </Label>
                            <Select
                                value={permissionLevel}
                                onValueChange={value =>
                                    setPermissionLevel(value as PermissionLevel)
                                }
                                disabled={isSubmitting}
                            >
                                <SelectTrigger className='h-9 sm:h-10 rounded-lg border-2 focus:border-emerald-500 text-sm'>
                                    <SelectValue>
                                        <span className='flex items-center gap-2 truncate'>
                                            <IconComponent className={cn("w-4 h-4", PERMISSION_OPTIONS[permissionLevel].color)} />
                                            <span className='font-medium'>
                                                {PERMISSION_OPTIONS[permissionLevel].label}
                                            </span>
                                            <span className='text-gray-500'>
                                                ({PERMISSION_OPTIONS[permissionLevel].description})
                                            </span>
                                        </span>
                                    </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value='view'>
                                        <div className='flex items-center gap-2'>
                                            <Eye className='w-4 h-4 text-blue-600' />
                                            <span className='text-sm'>
                                                <span className='font-medium'>
                                                    View Only
                                                </span>{" "}
                                                <span className='text-gray-500'>
                                                    (Read and list)
                                                </span>
                                            </span>
                                        </div>
                                    </SelectItem>

                                    <SelectItem value='upload'>
                                        <div className='flex items-center gap-2'>
                                            <ArrowUp className='w-4 h-4 text-emerald-600' />
                                            <span className='text-sm'>
                                                <span className='font-medium'>
                                                    Upload Only
                                                </span>{" "}
                                                <span className='text-gray-500'>
                                                    (Create folder and upload)
                                                </span>
                                            </span>
                                        </div>
                                    </SelectItem>

                                    <SelectItem value='view_upload'>
                                        <div className='flex items-center gap-2'>
                                            <RefreshCw className='w-4 h-4 text-purple-600' />
                                            <span className='text-sm'>
                                                <span className='font-medium'>
                                                    View & Upload
                                                </span>{" "}
                                                <span className='text-gray-500'>
                                                    (Read and write)
                                                </span>
                                            </span>
                                        </div>
                                    </SelectItem>

                                    <SelectItem value='full'>
                                        <div className='flex items-center gap-2'>
                                            <Zap className='w-4 h-4 text-orange-600' />
                                            <span className='text-sm'>
                                                <span className='font-medium'>
                                                    Full Access
                                                </span>{" "}
                                                <span className='text-gray-500'>
                                                    (Complete control)
                                                </span>
                                            </span>
                                        </div>
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Prefix/Scope */}
                        <div className='space-y-1.5'>
                            <Label className='text-xs sm:text-sm font-semibold flex items-center gap-1.5'>
                                <Globe className='w-3.5 h-3.5 sm:w-4 sm:h-4' />{" "}
                                Scope
                            </Label>
                            <div className="relative">
                                <Input
                                    placeholder='e.g. photos/2026'
                                    value={prefix}
                                    onChange={e => handlePrefixChange(e.target.value)}
                                    disabled={isSubmitting}
                                    className={cn(
                                        'h-9 sm:h-10 rounded-lg border-2 focus:border-emerald-500 text-sm',
                                        prefixError && 'border-red-500 focus:border-red-500'
                                    )}
                                />
                                {prefixError && (
                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                        <AlertCircle className="w-4 h-4 text-red-500" />
                                    </div>
                                )}
                            </div>
                            {prefixError ? (
                                <span className='text-xs text-red-500 flex items-center gap-1'>
                                    <AlertCircle className="w-3 h-3" />
                                    {prefixError}
                                </span>
                            ) : (
                                <span className='text-xs text-gray-500'>
                                    Optional: Restrict to specific folder paths (folder will be created if it doesn&apos;t exist)
                                </span>
                            )}
                        </div>

                        {/* Notes */}
                        <div className='space-y-1.5'>
                            <Label className='text-xs sm:text-sm font-semibold'>
                                Notes
                            </Label>
                            <Textarea
                                placeholder='Internal notes (optional)'
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                disabled={isSubmitting}
                                className='rounded-lg border-2 focus:border-emerald-500 min-h-[60px] text-sm resize-none'
                            />
                        </div>

                        {/* Footer Buttons */}
                        <DialogFooter className='mt-4 flex flex-col-reverse sm:flex-row justify-between gap-2 sm:gap-3'>
                            <Button
                                type='button'
                                variant='outline'
                                onClick={() => {
                                    onOpenChange(false);
                                }}
                                disabled={isSubmitting}
                                className='cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold border-2 hover:bg-gray-50'
                            >
                                Cancel
                            </Button>
                            <Button
                                type='submit'
                                disabled={isSubmitting || !!prefixError}
                                className={cn(
                                    "cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold text-white",
                                    isSubmitting || prefixError
                                        ? "bg-gray-300 cursor-not-allowed"
                                        : "bg-emerald-600 hover:bg-emerald-700"
                                )}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <Shield className='mr-2 h-4 w-4' />
                                        Create Rule
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Dialog for Folder Creation */}
            <Dialog
                open={confirmState.open}
                onOpenChange={(open) => {
                    if (!open) resolveConfirmation(false);
                }}
            >
                <DialogContent
                    className="[&>button]:cursor-pointer sm:max-w-[480px] max-w-[96%] rounded-xl p-4 sm:p-6"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                >
                    {/* Icon */}
                    <div className='flex justify-center'>
                        <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg'>
                            <FolderPlus className='w-7 h-7 sm:w-8 sm:h-8 text-white' />
                        </div>
                    </div>

                    <DialogHeader className="space-y-2">
                        <DialogTitle className="text-center text-xl sm:text-2xl font-semibold">
                            {confirmState.title}
                        </DialogTitle>
                        <DialogDescription className="text-center text-sm text-gray-600">
                            {confirmState.description}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Highlighted Paths */}
                    {confirmState.highlightedPaths && confirmState.highlightedPaths.length > 0 && (
                        <div className="space-y-2">
                            <Label className="text-sm font-semibold text-gray-700">
                                Folder Path:
                            </Label>
                            <div className="rounded-lg border-2 border-amber-200 bg-amber-50/50 p-3">
                                {confirmState.highlightedPaths.map((path) => (
                                    <div
                                        key={path}
                                        className="font-mono text-sm bg-white border border-amber-300 rounded-md px-3 py-2 text-amber-900 flex items-center gap-2"
                                    >
                                        <Globe className="w-4 h-4 text-amber-600 flex-shrink-0" />
                                        <span className="truncate">{path}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-2">
                        <Button
                            variant="outline"
                            onClick={() => resolveConfirmation(false)}
                            className="cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold border-2 hover:bg-gray-50"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => resolveConfirmation(true)}
                            className="cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            <FolderPlus className="mr-2 h-4 w-4" />
                            {confirmState.confirmText || "Confirm"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}