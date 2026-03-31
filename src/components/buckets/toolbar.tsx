// components/buckets/toolbar.tsx
"use client";
import React from "react";
import { Search, Filter, ChevronDown, SortDesc } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ToolbarProps {
    showVersions: boolean;
    versionSearchQuery: string;
    searchQuery: string;
    fileTypeFilter: string;
    sortOption: string;
    isVersioningEnabled: boolean;
    onVersionSearchChange: (value: string) => void;
    onSearchChange: (value: string) => void;
    onFileTypeFilterChange: (value: string) => void;
    onSortChange: (value: string) => void;
    onShowVersionsChange: (checked: boolean) => void;
}

export default function Toolbar({
    showVersions,
    versionSearchQuery,
    searchQuery,
    fileTypeFilter,
    sortOption,
    isVersioningEnabled,
    onVersionSearchChange,
    onSearchChange,
    onFileTypeFilterChange,
    onSortChange,
    onShowVersionsChange,
}: ToolbarProps) {
    return (
        <div className='flex flex-col sm:flex-row sm:flex-wrap items-stretch gap-2 sm:gap-3 lg:gap-4 w-full'>
            {/* Search */}
            <div className='relative w-full sm:flex-1 sm:max-w-xs'>
                <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
                <Input
                    type='text'
                    placeholder={
                        showVersions ? "Search versions..." : "Search objects..."
                    }
                    value={showVersions ? versionSearchQuery : searchQuery}
                    onChange={(e) =>
                        showVersions
                            ? onVersionSearchChange(e.target.value)
                            : onSearchChange(e.target.value)
                    }
                    className='pl-10 h-10 border border-gray-300 rounded-md focus-visible:ring-1 focus-visible:ring-blue-500 text-sm sm:text-base'
                />
            </div>

            <div className='flex items-center gap-2 sm:gap-3'>
                {/* Filter */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant='outline'
                            size='sm'
                            className='cursor-pointer h-10 text-xs sm:text-sm font-medium'
                        >
                            <Filter className='mr-2 h-4 w-4' />
                            {fileTypeFilter || "All Types"}
                            <ChevronDown className='ml-2 h-4 w-4' />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align='start' className='w-44'>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onFileTypeFilterChange("All Types")}
                        >
                            All Types
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onFileTypeFilterChange("Images")}
                        >
                            Images
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onFileTypeFilterChange("Documents")}
                        >
                            Documents
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onFileTypeFilterChange("Videos")}
                        >
                            Videos
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                {/* Sort */}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant='outline'
                            size='sm'
                            className='cursor-pointer h-10 text-xs sm:text-sm font-medium'
                        >
                            <SortDesc className='mr-2 h-4 w-4' />
                            {sortOption || "Sort"}
                            <ChevronDown className='ml-2 h-4 w-4' />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent align='start' className='w-56'>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onSortChange("Name (A-Z)")}
                        >
                            Name (A–Z)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onSortChange("Name (Z-A)")}
                        >
                            Name (Z–A)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onSortChange("Date (Newest First)")}
                        >
                            Date (Newest First)
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            className='cursor-pointer'
                            onClick={() => onSortChange("Date (Oldest First)")}
                        >
                            Date (Oldest First)
                        </DropdownMenuItem>

                        {!showVersions && (
                            <>
                                <DropdownMenuItem
                                    className='cursor-pointer'
                                    onClick={() => onSortChange("Size (Largest)")}
                                >
                                    Size (Largest)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    className='cursor-pointer'
                                    onClick={() => onSortChange("Size (Smallest)")}
                                >
                                    Size (Smallest)
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            {/* Versioning Toggle */}
            {isVersioningEnabled && (
                <div className='flex items-center gap-2 sm:gap-3 justify-between sm:justify-start'>
                    <span className='text-sm sm:text-[15px] text-gray-700 font-semibold select-none'>
                        Show Versions
                    </span>
                    <Switch
                        checked={showVersions}
                        onCheckedChange={onShowVersionsChange}
                        className='cursor-pointer scale-100 sm:scale-110 data-[state=checked]:bg-blue-600'
                    />
                </div>
            )}
        </div>
    );
}