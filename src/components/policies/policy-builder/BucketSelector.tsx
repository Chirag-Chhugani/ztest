"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ChevronDown, Database, Folder, X } from "lucide-react";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";

interface Bucket {
    name: string;
    region: string;
}

interface BucketSelectorProps {
    buckets: Bucket[];
    selectedBucket: string;
    selectedRegion: string;
    onBucketChange: (bucket: string, region: string) => void;
    scopeType: "bucket" | "prefix";
    onScopeTypeChange: (scope: "bucket" | "prefix") => void;
    resources: string[];
    onResourcesChange: (resources: string[]) => void;
    onAddPath: () => Promise<void>;
    isLoading?: boolean;
    className?: string;
    currentPath: string;
    onCurrentPathChange: (v: string) => void;
}

export function BucketSelector({
    buckets,
    selectedBucket,
    selectedRegion,
    onBucketChange,
    scopeType,
    onScopeTypeChange,
    resources,
    onResourcesChange,
    onAddPath,
    isLoading = false,
    className,
    currentPath,
    onCurrentPathChange,
}: Readonly<BucketSelectorProps>) {
    const [bucketPickerOpen, setBucketPickerOpen] = useState(false);
    const selectedBucketObj =
        buckets.find(b => b.name === selectedBucket) || null;

    const handleBucketSelect = (bucket: Bucket | null) => {
        if (bucket) {
            onBucketChange(bucket.name, bucket.region);
        } else {
            onBucketChange("", "");
        }
    };

    const handleRemovePath = (pathToRemove: string) => {
        onResourcesChange(resources.filter(p => p !== pathToRemove));
    };

    const regionLabel = (region: string) => {
        const regionMap: Record<string, string> = {
            idr01: "Indore",
            bom01: "Mumbai",
        };
        return regionMap[region] || region;
    };

    return (
        <div className={cn("space-y-4 sm:space-y-5", className)}>
            {/* Bucket Selection */}

            <div className='space-y-2 flex flex-col'>
                <Label className='text-sm sm:text-base font-semibold text-[#23272E]'>
                    Select bucket
                </Label>

                <Popover
                    open={bucketPickerOpen}
                    onOpenChange={setBucketPickerOpen}
                >
                    <PopoverTrigger asChild>
                        <Button
                            variant='outline'
                            disabled={isLoading}
                            className='w-[calc(50vw-16px)] sm:w-[450px] justify-between h-9 sm:h-12 px-2 sm:px-3 cursor-pointer text-sm sm:text-base'
                        >
                            {selectedBucketObj ? (
                                <div className='flex flex-col items-start text-left min-w-0 flex-1'>
                                    <span className='font-semibold text-xs sm:text-sm truncate max-w-full'>
                                        {selectedBucketObj.name}
                                    </span>
                                </div>
                            ) : (
                                <span className='text-muted-foreground truncate'>
                                    Select a bucket...
                                </span>
                            )}

                            {/* Chevron */}
                            <ChevronDown
                                className={cn(
                                    "ml-1 sm:ml-3 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-muted-foreground transition-transform",
                                    bucketPickerOpen && "rotate-180"
                                )}
                            />
                        </Button>
                    </PopoverTrigger>

                    <PopoverContent
                        className='w-[calc(50vw-16px)] sm:w-[450px] p-0 bg-slate-900'
                        align='start'
                    >
                        <Command>
                            <CommandInput placeholder='Search buckets...' className='h-8 sm:h-9 text-sm' />

                            <CommandList>
                                <CommandEmpty className='py-2 sm:py-3 text-xs sm:text-sm'>No bucket found.</CommandEmpty>

                                <CommandGroup heading='Buckets'>
                                    {buckets.map(bucket => (
                                        <CommandItem
                                            key={`${bucket.name}-${bucket.region}`}
                                            value={bucket.name}
                                            onSelect={() => {
                                                handleBucketSelect(bucket);
                                                setBucketPickerOpen(false);
                                            }}
                                            className='cursor-pointer py-1.5 sm:py-2 text-xs sm:text-sm'
                                        >
                                            <Database className='mr-2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500 flex-shrink-0' />
                                            <span className='font-medium truncate'>
                                                {bucket.name}
                                            </span>
                                            <span className='ml-auto text-xs text-muted-foreground flex-shrink-0'>
                                                {regionLabel(bucket.region)}
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>

                {selectedBucket && selectedRegion && (
                    <p className='text-xs sm:text-sm font-medium text-gray-600 -mt-1'>
                        Region: {regionLabel(selectedRegion)}
                    </p>
                )}
            </div>

            {/* Resources Selection */}
            {selectedBucket && (
                <div className='space-y-3 sm:space-y-4 mt-4 sm:mt-5'>
                    <Label className='text-sm sm:text-base font-semibold text-[#23272E]'>
                        Access scope
                    </Label>
                    <RadioGroup
                        value={scopeType}
                        onValueChange={value =>
                            onScopeTypeChange(value as "bucket" | "prefix")
                        }
                        className='grid grid-cols-1 gap-2 sm:gap-3 sm:grid-cols-2 mt-1'
                    >
                        <div
                            className={cn(
                                "flex items-center gap-2 sm:gap-3 p-2 sm:p-4 rounded-lg sm:rounded-xl border cursor-pointer transition-colors text-sm",
                                scopeType === "bucket"
                                    ? "border-blue-500 bg-blue-50"
                                    : "border-border hover:bg-muted/40"
                            )}
                            onClick={() => onScopeTypeChange("bucket")}
                        >
                            <RadioGroupItem value='bucket' id='scope-bucket' />
                            <div className='flex items-center gap-1 sm:gap-2 min-w-0'>
                                <Database className='w-5 h-5 sm:w-7 sm:h-7 text-blue-600 flex-shrink-0' />
                                <div className='min-w-0'>
                                    <Label
                                        htmlFor='scope-bucket'
                                        className='text-sm sm:text-base font-medium cursor-pointer'
                                    >
                                        Entire bucket
                                    </Label>
                                    <p className='text-xs sm:text-sm text-gray-600 hidden sm:block'>
                                        Access all objects
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div
                            className={cn(
                                "flex items-center gap-2 sm:gap-3 p-2 sm:p-4 rounded-lg sm:rounded-xl border cursor-pointer transition-colors text-sm",
                                scopeType === "prefix"
                                    ? "border-emerald-500 bg-emerald-50"
                                    : "border-border hover:bg-muted/40"
                            )}
                            onClick={() => onScopeTypeChange("prefix")}
                        >
                            <RadioGroupItem value='prefix' id='scope-prefix' />
                            <div className='flex items-center gap-1 sm:gap-2 min-w-0'>
                                <Folder className='w-5 h-5 sm:w-7 sm:h-7 text-emerald-600 flex-shrink-0' />
                                <div className='min-w-0'>
                                    <Label
                                        htmlFor='scope-prefix'
                                        className='text-sm sm:text-base font-medium cursor-pointer'
                                    >
                                        Specific folders
                                    </Label>
                                    <p className='text-xs sm:text-sm text-gray-600 hidden sm:block'>
                                        Access specific paths
                                    </p>
                                </div>
                            </div>
                        </div>
                    </RadioGroup>

                    {scopeType === "prefix" && (
                        <div className='space-y-3 sm:space-y-4 pt-2 mt-2'>
                            <div className='space-y-2'>
                                <Label className='text-sm sm:text-base font-semibold text-[#23272E]'>
                                    Folder paths
                                </Label>
                                <div className='flex gap-1 sm:gap-2'>
                                    <div className='relative flex-1'>
                                        <Input
                                            placeholder='/path/to/folder/'
                                            value={currentPath}
                                            onChange={e =>
                                                onCurrentPathChange(
                                                    e.target.value
                                                )
                                            }
                                            onKeyDown={e => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    void onAddPath();
                                                }
                                            }}
                                            className='pl-5 sm:pl-6 font-mono text-xs sm:text-sm h-8 sm:h-10 mt-1'
                                        />
                                    </div>
                                    <Button
                                        className='mt-1 cursor-pointer bg-blue-600 hover:bg-blue-700 text-white h-8 sm:h-10 px-2 sm:px-4 text-xs sm:text-sm'
                                        type='button'
                                        variant='secondary'
                                        onClick={() => void onAddPath()}
                                        disabled={!currentPath.trim()}
                                    >
                                        Add
                                    </Button>
                                </div>
                                <p className='text-xs sm:text-sm text-gray-600'>
                                    Use a trailing slash for folder paths.
                                </p>
                            </div>

                            {resources.length > 0 && (
                                <div className='flex flex-wrap gap-1 sm:gap-2 p-2 sm:p-3 bg-muted/30 rounded-lg border border-border/50'>
                                    {resources.map((path, idx) => (
                                        <Badge
                                            key={idx}
                                            variant='secondary'
                                            className='bg-background border-border hover:bg-accent pr-1 gap-1 text-xs'
                                        >
                                            <span className='font-mono text-xs'>
                                                {path}
                                            </span>
                                            <button
                                                onClick={() =>
                                                    handleRemovePath(path)
                                                }
                                                className='cursor-pointer rounded-full hover:text-destructive-foreground p-0.5 transition-colors'
                                            >
                                                <X className='w-3 h-3' />
                                                <span className='sr-only'>
                                                    Remove
                                                </span>
                                            </button>
                                        </Badge>
                                    ))}
                                    <Button
                                        variant='ghost'
                                        size='sm'
                                        className='cursor-pointer h-5 sm:h-6 text-xs text-muted-foreground hover:text-foreground'
                                        onClick={() => onResourcesChange([])}
                                    >
                                        Clear all
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
