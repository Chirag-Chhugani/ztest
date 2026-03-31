import type { LucideIcon } from "lucide-react";
import {
    LayoutDashboard,
    Database,
    Image as ImageIcon,
    Shield,
    Key,
} from "lucide-react";

// Allow icons to be provided as a Lucide component or by name for late binding
export type IconRef = LucideIcon | string;

export interface RouteConfig {
    path: string;
    title: string;
    description?: string;
    icon?: IconRef;
    section?: string; // e.g., "Manage"
    children?: RouteConfig[]; // nested routes
}

// Centralized route configuration used by sidebar, app shell and common UI
export const ROUTES: RouteConfig[] = [
    {
        path: "/",
        title: "Dashboard",
        description: "Overview of usage, health and quick actions",
        icon: LayoutDashboard,
        section: "Manage",
    },
    {
        path: "/buckets",
        title: "Buckets",
        description: "Create and manage object storage buckets",
        icon: Database,
        section: "Manage",
    },
    {
        path: "/media",
        title: "Preview Manager",
        description: "Preview and manage media files",
        icon: ImageIcon,
        section: "Manage",
    },
    {
        path: "/policies",
        title: "Policies",
        description: "Access control policies and permissions",
        icon: Shield,
        section: "Manage",
    },
    {
        path: "/access-keys",
        title: "Access Keys",
        description: "Manage programmatic access credentials",
        icon: Key,
        section: "Manage",
    },
    // Example nested route scaffold for future expansion
    // {
    //   path: "/buckets/[bucketName]",
    //   title: "Bucket Details",
    //   icon: Database,
    //   section: "Manage",
    //   children: [
    //     { path: "/buckets/[bucketName]/settings", title: "Settings" },
    //     { path: "/buckets/[bucketName]/objects", title: "Objects" },
    //   ],
    // },
];

export type { RouteConfig as TRouteConfig };







