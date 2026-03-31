import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Minimal shadcn-style breadcrumb primitives
// API-compatible with shadcn/ui breadcrumb

function Breadcrumb({ className, ...props }: React.ComponentProps<"nav">) {
    return (
        <nav
            aria-label='breadcrumb'
            className={cn("w-full", className)}
            {...props}
        />
    );
}

function BreadcrumbList({ className, ...props }: React.ComponentProps<"ol">) {
    return (
        <ol
            className={cn(
                "flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground",
                className
            )}
            {...props}
        />
    );
}

function BreadcrumbItem({ className, ...props }: React.ComponentProps<"li">) {
    return (
        <li className={cn("inline-flex items-center", className)} {...props} />
    );
}

function BreadcrumbLink({
    className,
    href = "#",
    ...props
}: React.ComponentProps<typeof Link>) {
    return (
        <Link
            href={href}
            className={cn("transition-colors hover:text-foreground", className)}
            {...props}
        />
    );
}

function BreadcrumbPage({ className, ...props }: React.ComponentProps<"span">) {
    return (
        <span
            aria-current='page'
            className={cn("font-medium text-foreground", className)}
            {...props}
        />
    );
}

function BreadcrumbSeparator({
    className,
    children,
    ...props
}: React.ComponentProps<"span">) {
    return (
        <span
            className={cn("px-1 text-muted-foreground", className)}
            {...props}
        >
            {children ?? "/"}
        </span>
    );
}

export {
    Breadcrumb,
    BreadcrumbList,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbPage,
    BreadcrumbSeparator,
};
