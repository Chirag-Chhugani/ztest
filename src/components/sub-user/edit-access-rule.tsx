"use client";

import { useState, useEffect } from "react";
import {
    Loader2,
    Shield,
    Globe,
    Eye,
    Upload,
    ArrowUpDown,
    ShieldCheck,
    Edit,
    type LucideIcon,
} from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { BucketAccessRule, UpdateBucketAccessRuleInput } from "@/lib/api";
import { updateBucketAccessRule } from "@/lib/api";
import { PERMISSION_PRESETS } from "@/lib/policy-presets";

/* ---------------------------------- Types --------------------------------- */

type PermissionLevel = Exclude<
    NonNullable<UpdateBucketAccessRuleInput["permission_preset"]>,
    "custom"
>;

/* -------------------------------- Constants -------------------------------- */

const PERMISSION_LEVELS: ReadonlyArray<{
    value: PermissionLevel;
    label: string;
    description: string;
    icon: LucideIcon;
}> = [
    {
        value: "view",
        label: "View Only",
        description: "View and download objects",
        icon: Eye,
    },
    {
        value: "upload",
        label: "Upload Only",
        description: "Upload new objects",
        icon: Upload,
    },
    {
        value: "view_upload",
        label: "View & Upload",
        description: "View, download, and upload objects",
        icon: ArrowUpDown,
    },
    {
        value: "full",
        label: "Full Access",
        description: "Complete control over bucket",
        icon: ShieldCheck,
    },
] as const;

const PERMISSION_META: Record<
    PermissionLevel,
    { label: string; description: string; icon: LucideIcon }
> = {
    view: {
        label: "View Only",
        description: "Read and download objects",
        icon: Eye,
    },
    upload: {
        label: "Upload Only",
        description: "Upload new objects",
        icon: Upload,
    },
    view_upload: {
        label: "View & Upload",
        description: "View, download, and upload objects",
        icon: ArrowUpDown,
    },
    full: {
        label: "Full Access",
        description: "Complete control over bucket",
        icon: ShieldCheck,
    },
};

function isPermissionLevel(value: string): value is PermissionLevel {
    return PERMISSION_LEVELS.some(level => level.value === value);
}
/* ---------------------------------- Props ---------------------------------- */

interface EditAccessDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    rule: BucketAccessRule | null;
    bucketName: string;
    onSuccess?: () => void;
    subuserUsername: string;
}

/* -------------------------------- Component -------------------------------- */

export function EditAccessDialog({
    open,
    onOpenChange,
    rule,
    bucketName,
    onSuccess,
    subuserUsername,
}: EditAccessDialogProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [permissionLevel, setPermissionLevel] =
        useState<PermissionLevel>("view");
    const [prefix, setPrefix] = useState("");
    const [notes, setNotes] = useState("");

    /* -------------------------- Initialization logic -------------------------- */

    useEffect(() => {
        if (!rule || !open) return;

        setPermissionLevel(determinePermissionLevel(rule));
        setPrefix(rule.resources?.[0] ?? "");
        setNotes(rule.notes ?? "");
    }, [rule, open]);

    /* ------------------------------ Helpers ----------------------------------- */

    function determinePermissionLevel(rule: BucketAccessRule): PermissionLevel {
        if (
            rule.permission_preset &&
            rule.permission_preset !== "custom" &&
            isPermissionLevel(rule.permission_preset)
        ) {
            return rule.permission_preset;
        }

        const actions = rule.actions || [];
        const hasRead = actions.some(a => a === "s3:GetObject" || a === "s3:ListBucket");
        const hasWrite = actions.some(a => a === "s3:PutObject");
        const hasDelete = actions.some(a => a === "s3:DeleteObject" || a === "s3:DeleteObjectVersion");
        if (hasDelete) return "full";
        if (hasRead && hasWrite) return "view_upload";
        if (hasWrite) return "upload";

        return "view";
    }

    const selectedPermissionMeta = PERMISSION_META[permissionLevel];
    const SelectedPermissionIcon = selectedPermissionMeta.icon;

    /* ------------------------------- Submit ----------------------------------- */

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!rule || !permissionLevel) return;

        setIsSubmitting(true);

        try {
            // Map permission level to actions
            const selectedPreset = PERMISSION_PRESETS[permissionLevel];
            const actions = selectedPreset ? selectedPreset.actions : [];

            const payload: UpdateBucketAccessRuleInput = {
                bucket_region: rule.bucket_region,
                permission_preset: permissionLevel,
                notes: notes.trim() || null,
                resources: prefix.trim() ? [prefix.trim()] : null,
                scope_type: prefix.trim() ? "prefix" : "bucket",
                actions,
            };

            await updateBucketAccessRule(bucketName, rule.id, payload);

            toast.success("Access rule updated successfully");
            onOpenChange(false);
            onSuccess?.();
        } catch (err) {
            console.error(err);
            toast.error(
                err instanceof Error
                    ? err.message
                    : "Failed to update access rule"
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    /* ------------------------------- Reset ------------------------------------ */

    function resetForm() {
        setPermissionLevel("view");
        setPrefix("");
        setNotes("");
    }

    useEffect(() => {
        if (!open) {
            resetForm();
            return;
        }

        if (!rule) return;

        setPermissionLevel(determinePermissionLevel(rule));
        setPrefix(rule.resources?.[0] ?? "");
        setNotes(rule.notes ?? "");
    }, [open, rule]);

    if (!rule) return null;

    /* ---------------------------------- JSX ---------------------------------- */

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className='[&>button]:cursor-pointer sm:max-w-[500px] max-w-[96%] rounded-xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]'>
                {/* Compact Icon */}
                <div className='flex justify-center'>
                    <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg'>
                        <Edit className='w-7 h-7 sm:w-8 sm:h-8 text-white' />
                    </div>
                </div>

                {/* Header */}
                <DialogHeader className='space-y-1.5'>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                        Edit Access Rule
                    </DialogTitle>
                    <DialogDescription className='text-center text-sm text-gray-600'>
                        Modify permissions for{" "}
                        <strong className='text-[#23272E]'>
                            {subuserUsername}
                        </strong>
                    </DialogDescription>
                </DialogHeader>

                <form
                    onSubmit={handleSubmit}
                    className='space-y-3 sm:space-y-4'
                >
                    {/* Permission Level */}
                    <div className='space-y-1.5'>
                        <Label className='text-xs sm:text-sm font-semibold flex items-center gap-1.5'>
                            <Shield className='w-3.5 h-3.5 sm:w-4 sm:h-4' />{" "}
                            Permission <span className='text-red-500'>*</span>
                        </Label>
                        <Select
                            value={permissionLevel ?? ""}
                            onValueChange={v => {
                                if (isPermissionLevel(v)) {
                                    setPermissionLevel(v);
                                }
                            }}
                            disabled={isSubmitting}
                        >
                            <SelectTrigger className='h-9 sm:h-10 rounded-lg border-2 focus:border-blue-500 text-sm'>
                                <SelectValue>
                                    {permissionLevel ? (
                                        <span className='flex items-center gap-2 truncate'>
                                            <SelectedPermissionIcon className='h-4 w-4 shrink-0' />
                                            <span className='font-medium'>
                                                {selectedPermissionMeta.label}
                                            </span>
                                            <span className='text-gray-500'>
                                                ({selectedPermissionMeta.description})
                                            </span>
                                        </span>
                                    ) : (
                                        "Select permission level"
                                    )}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                                {PERMISSION_LEVELS.map(level => {
                                    const PermissionIcon = level.icon;
                                    return (
                                    <SelectItem
                                        key={level.value}
                                        value={level.value}
                                    >
                                        <div className='flex items-center gap-2'>
                                            <PermissionIcon className='h-4 w-4 shrink-0' />
                                            <span className='text-sm'>
                                                <span className='font-medium'>
                                                    {PERMISSION_META[level.value].label}
                                                </span>{" "}
                                                <span className='text-gray-500'>
                                                    ({PERMISSION_META[level.value].description})
                                                </span>
                                            </span>
                                        </div>
                                    </SelectItem>
                                    );
                                })}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Prefix */}
                    <div className='space-y-1.5'>
                        <Label className='text-xs sm:text-sm font-semibold flex items-center gap-1.5'>
                            <Globe className='w-3.5 h-3.5 sm:w-4 sm:h-4' />{" "}
                            Scope
                        </Label>
                        <Input
                            placeholder='e.g. photos/2024/'
                            value={prefix}
                            onChange={e => setPrefix(e.target.value)}
                            disabled={isSubmitting}
                            className='h-9 sm:h-10 rounded-lg border-2 focus:border-blue-500 text-sm'
                        />
                        <span className='text-xs text-gray-500'>
                            Optional: Restrict to specific folder paths
                        </span>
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
                            className='rounded-lg border-2 focus:border-blue-500 min-h-[60px] text-sm resize-none'
                        />
                    </div>

                    {/* Footer Buttons */}
                    <DialogFooter className='mt-4 flex flex-col-reverse sm:flex-row justify-between gap-2 sm:gap-3'>
                        <Button
                            type='button'
                            variant='outline'
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                            className='cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold border-2 hover:bg-gray-50'
                        >
                            Cancel
                        </Button>
                        <Button
                            type='submit'
                            disabled={isSubmitting}
                            className={cn(
                                "cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold text-white",
                                isSubmitting
                                    ? "bg-gray-300 cursor-not-allowed"
                                    : "bg-blue-600 hover:bg-blue-700"
                            )}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                    Updating...
                                </>
                            ) : (
                                <>
                                    <Shield className='mr-2 h-4 w-4' />
                                    Update Rule
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

