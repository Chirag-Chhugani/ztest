"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, File, Database } from "lucide-react";


const ACTION_DEFINITIONS = {
    object: {
        label: "Object operations",
        description: "Actions related to files and objects",
        icon: File,
        actions: [
            { id: "s3:GetObject", label: "Download files", safe: true },
            {
                id: "s3:GetObjectVersion",
                label: "Download file versions",
                safe: true,
            },
            { id: "s3:PutObject", label: "Upload files", safe: true },
            { id: "s3:DeleteObject", label: "Delete files", safe: false },
            {
                id: "s3:DeleteObjectVersion",
                label: "Delete file versions",
                safe: false,
            },
            { id: "s3:GetObjectTagging", label: "View file tags", safe: true },
            {
                id: "s3:PutObjectTagging",
                label: "Add/edit file tags",
                safe: true,
            },
            {
                id: "s3:DeleteObjectTagging",
                label: "Remove file tags",
                safe: true,
            },
            {
                id: "s3:AbortMultipartUpload",
                label: "Cancel uploads",
                safe: true,
            },
            {
                id: "s3:ListMultipartUploadParts",
                label: "View upload parts",
                safe: true,
            },
            {
                id: "s3:RestoreObject",
                label: "Restore archived files",
                safe: true,
            },
        ],
    },
    bucket: {
        label: "Bucket operations",
        description: "Actions related to the bucket listing and metadata",
        icon: Database,
        actions: [
            { id: "s3:ListBucket", label: "List files", safe: true },
            {
                id: "s3:ListBucketVersions",
                label: "List file versions",
                safe: true,
            },
            {
                id: "s3:ListBucketMultipartUploads",
                label: "List in-progress uploads",
                safe: true,
            },
            {
                id: "s3:GetBucketVersioning",
                label: "View versioning status",
                safe: true,
            },
            {
                id: "s3:GetBucketTagging",
                label: "View bucket tags",
                safe: true,
            },
        ],
    },
};

interface ActionSelectorProps {
    selectedActions: string[];
    onChange: (actions: string[]) => void;
    granteeType: "public" | "subuser";
    className?: string;
}

export function ActionSelector({
    selectedActions,
    onChange,
    granteeType,
    className,
}: ActionSelectorProps) {
    const groups = useMemo(() => {
        return Object.entries(ACTION_DEFINITIONS).map(([key, group]) => {
            const actions = group.actions.filter(action => {
                if (granteeType === "public") {
                    return action.safe;
                }
                return true;
            });

            return {
                ...group,
                key,
                actions,
            };
        });
    }, [granteeType]);

    const toggleAction = (actionId: string, checked: boolean) => {
        if (checked) {
            onChange([...selectedActions, actionId]);
        } else {
            onChange(selectedActions.filter(id => id !== actionId));
        }
    };

    const toggleGroup = (groupActions: { id: string }[], checked: boolean) => {
        const groupIds = groupActions.map(a => a.id);
        if (checked) {
            const newActions = [...new Set([...selectedActions, ...groupIds])];
            onChange(newActions);
        } else {
            onChange(selectedActions.filter(id => !groupIds.includes(id)));
        }
    };

    const getGroupState = (groupActions: { id: string }[]) => {
        const groupIds = groupActions.map(a => a.id);
        const selectedCount = groupIds.filter(id =>
            selectedActions.includes(id)
        ).length;

        if (selectedCount === 0) return "none";
        if (selectedCount === groupIds.length) return "all";
        return "some";
    };

    return (
        <div className={cn("space-y-6", className)}>
            {granteeType === "public" ? (
                <div className='rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700'>
                    Public access only allows non-destructive actions.
                </div>
            ) : null}
            <Accordion
                type='multiple'
                defaultValue={["object", "bucket"]}
                className='w-full'
            >
                {groups.map(group => {
                    const groupState = getGroupState(group.actions);
                    const isAllSelected = groupState === "all";
                    const isIndeterminate = groupState === "some";

                    return (
                        <AccordionItem
                            key={group.key}
                            value={group.key}
                            className='border rounded-lg px-4 mb-6 bg-card'
                        >
                            <AccordionTrigger className='hover:no-underline py-3'>
                                <div className='flex items-center gap-3 w-full min-w-0'>
                                    <div
                                        className={`shrink-0 p-2 rounded-md ${
                                            isAllSelected
                                                ? "bg-blue-500"
                                                : isIndeterminate
                                                  ? "bg-amber-500"
                                                  : "bg-violet-500"
                                        }`}
                                    >
                                        <group.icon className='w-6 h-6 text-white' />
                                    </div>

                                    <div className='flex-1 text-left min-w-0'>
                                        <h4 className='text-sm sm:text-base font-semibold text-[#23272E] truncate'>
                                            {group.label}
                                        </h4>
                                        <p className='text-xs sm:text-sm text-gray-600'>
                                            {group.description}
                                        </p>
                                    </div>

                                    {/* Badge: hidden on xs, visible on sm+ */}
                                    {isIndeterminate && (
                                        <Badge className='hidden sm:inline-flex shrink-0 mr-2 bg-amber-500'>
                                            Partial
                                        </Badge>
                                    )}
                                    {isAllSelected && (
                                        <Badge className='hidden sm:inline-flex shrink-0 mr-2 bg-blue-500'>
                                            All selected
                                        </Badge>
                                    )}
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className='pt-2 pb-4'>
                                {/* Select All for Group */}
                                <div className='flex items-center space-x-2 pl-2 mb-4 mt-2 pb-3 border-b border-dashed'>
                                    <Checkbox
                                        id={`group-${group.key}`}
                                        checked={
                                            isAllSelected ||
                                            (isIndeterminate
                                                ? "indeterminate"
                                                : false)
                                        }
                                        onCheckedChange={c =>
                                            toggleGroup(
                                                group.actions,
                                                c as boolean
                                            )
                                        }
                                    />

                                    <Label className='text-[14px] font-semibold text-[#23272E]'>
                                        Select all {group.label.toLowerCase()}
                                    </Label>
                                </div>

                                <div className='grid grid-cols-1 md:grid-cols-2 gap-3 pl-2'>
                                    {group.actions.map(action => {
                                        const isSelected =
                                            selectedActions.includes(action.id);
                                        return (
                                            <div
                                                key={action.id}
                                                className={cn(
                                                    "flex items-start space-x-3 p-3 rounded-md border transition-colors",
                                                    isSelected
                                                        ? "border-primary/50 bg-primary/5"
                                                        : "border-transparent hover:bg-muted/50"
                                                )}
                                            >
                                                <Checkbox
                                                    id={action.id}
                                                    checked={isSelected}
                                                    onCheckedChange={c =>
                                                        toggleAction(
                                                            action.id,
                                                            c as boolean
                                                        )
                                                    }
                                                    className='mt-0.5 shrink-0'
                                                />
                                                <div className='grid gap-1.5 leading-none min-w-0'>
                                                    <Label
                                                        htmlFor={action.id}
                                                        className='text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer'
                                                    >
                                                        {action.label}
                                                    </Label>
                                                    <p className='text-xs text-muted-foreground font-mono break-all'>
                                                        {action.id}
                                                    </p>
                                                    {!action.safe && (
                                                        <div className='flex items-center gap-1 text-[12px] text-amber-600 font-medium'>
                                                            <AlertCircle className='w-3 h-3 shrink-0' />
                                                            <span>
                                                                Destructive
                                                                action
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    );
                })}
            </Accordion>
        </div>
    );
}