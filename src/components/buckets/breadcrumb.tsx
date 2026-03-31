// components/buckets/breadcrumb.tsx
"use client";
import React from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";

interface Breadcrumb {
    label: string;
    value: string;
}

interface BreadcrumbProps {
    breadcrumbs: Breadcrumb[];
    onGoBack: () => void;
    onNavigateToPrefix: (value: string) => void;
}

export default function Breadcrumb({
    breadcrumbs,
    onGoBack,
    onNavigateToPrefix,
}: BreadcrumbProps) {
    return (
        <nav className='w-full text-sm sm:text-lg lg:text-xl flex items-center gap-2 sm:gap-3 text-gray-700 overflow-x-auto scrollbar-hide pb-1'>
            {/* Back Button */}
            <button
                onClick={onGoBack}
                className='cursor-pointer flex items-center gap-1 sm:gap-2 text-gray-500 hover:text-gray-600 font-normal transition-all duration-150 px-1 sm:px-2 py-1.5 rounded-lg hover:bg-[#f1f3f4] flex-shrink-0'
            >
                <ArrowLeft className='h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6' />
                <span className='text-sm sm:text-base'>Back</span>
            </button>

            <ChevronRight className='h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-gray-300 flex-shrink-0' />

            {/* Breadcrumb items */}
           {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                // last crumb gets a wider max, intermediate crumbs are narrower
                const maxW = isLast ? "max-w-[200px]" : "max-w-[120px]";
                return (
                    <React.Fragment key={crumb.value + idx}>
                        {idx > 0 && (
                            <ChevronRight className='h-4 w-4 sm:h-5 sm:w-5 lg:h-6 lg:w-6 text-gray-300 flex-shrink-0' />
                        )}
                        <span
                            onClick={() => onNavigateToPrefix(crumb.value)}
                            title={crumb.label}
                            className={`cursor-pointer px-2 sm:px-3 py-1.5 rounded-lg font-normal transition-colors duration-150 flex-shrink-0 truncate ${maxW} ${
                                isLast
                                    ? "text-gray-700 font-semibold"
                                    : "text-gray-500 hover:text-gray-600 hover:bg-[#f1f3f4]"
                            }`}
                        >
                            {crumb.label}
                        </span>
                    </React.Fragment>
                );
            })}
        </nav>
    );
}