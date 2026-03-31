import {
    Plus,
    Upload,
    Key,
    TrendingUp,
    RefreshCcw,
    HelpCircle,
    Settings,
    Play,
    UserPlus,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface PageButton {
    text: string;
    icon?: LucideIcon;
    variant?:
        | "default"
        | "destructive"
        | "outline"
        | "secondary"
        | "ghost"
        | "link";
    size?: "default" | "sm" | "lg" | "icon";
    className?: string;
    action:
        | string
        | (() => void)
        | ((params?: Record<string, string>) => void | string);
    modalId?: string;
}

export interface PageCommonConfig {
    title: string;
    description: string;
    buttons: PageButton[];
    videoUrl: string;
    videoText?: string;
    showHeader: boolean;
    showVideo?: boolean;
    showBackButton?: boolean;
}

type RouteConfig = Record<string, PageCommonConfig>;

export const pageHeaderConfig: RouteConfig = {
    "/": {
        title: "Storage Dashboard",
        description:
            "Monitor your cloud storage usage, performance, and system health",
        buttons: [
            {
                text: "Zata Demo",
                icon: Play,
                variant: "default",
                className:
                    "cursor-pointer bg-[#8555fb] hover:bg-[#7446e6] text-white",
                action: () => {
                    globalThis.dispatchEvent(new CustomEvent("open-demo-video"));
                },
                modalId: "demo-video",
            },
            {
                text: "New Bucket",
                icon: Plus,
                variant: "default",
                className:
                    "cursor-pointer bg-blue-600 hover:bg-blue-700 text-white",
                action: "/buckets",
            },
            {
                text: "Upgrade Plan",
                icon: TrendingUp,
                variant: "default",
                className:
                    "cursor-pointer bg-green-600 hover:bg-green-700 text-white",
                action: "/billing",
            },
        ],
        videoUrl: "https://docs.zata.ai/dashboard",
        videoText: "Dashboard Tutorial",
        showHeader: true,
    },

    "/buckets": {
        title: "Storage Buckets",
        description:
            "Create and manage your storage containers for organizing files and data",
        buttons: [
            {
                text: "Create Bucket",
                icon: Plus,
                variant: "default",
                className:
                    "cursor-pointer bg-blue-600 hover:bg-blue-700 text-white",
                action: () => {
                    window.dispatchEvent(new CustomEvent("open-create-bucket"));
                },
                modalId: "create-bucket",
            },
            {
                text: "Refresh",
                icon: RefreshCcw,
                variant: "default",
                className:
                    "cursor-pointer bg-green-600 hover:bg-green-700 text-white",
                action: () => {
                    window.dispatchEvent(new CustomEvent("refetch-buckets"));
                },
                modalId: "refetch-buckets",
            },
        ],
        videoUrl: "https://docs.zata.ai/buckets",
        videoText: "Buckets Tutorial",
        showHeader: true,
    },

    "/media": {
        title: "Preview Manager",
        description:
            "Preview and manage your media files, images, and documents",
        buttons: [],
        videoUrl: "https://docs.zata.ai/media",
        videoText: "Media Tutorial",
        showHeader: true,
    },

    "/policies": {
        title: "Access Policies",
        description:
            "View and manage access policies for your object storage. ",
        buttons: [
            {
                text: "Create Policy",
                icon: Plus,
                variant: "default",
                className:
                    "cursor-pointer bg-blue-600 hover:bg-blue-700 text-white",
                action: "/policies/create",
            },
            {
                text: "Refresh",
                icon: RefreshCcw,
                variant: "default",
                className:
                    "cursor-pointer bg-green-600 hover:bg-green-700 text-white",
               action: () => {
                window.dispatchEvent(new CustomEvent("policies.refresh"));
            },
            },
            {
                text: "Help",
                icon: HelpCircle,
                variant: "outline",
                className: "cursor-pointer border-slate-300 hover:bg-slate-50",
                action: "event:policies.help",
            },
        ],
        videoUrl: "https://docs.zata.ai/policies",
        videoText: "Policies Tutorial",
        showHeader: true,
    },

    "/access-keys": {
        title: "Access Keys",
        description:
            "Generate and manage API keys for programmatic access to your storage",
        buttons: [
            {
                text: "Generate Key",
                icon: Key,
                variant: "default",
                className:
                    "cursor-pointer bg-amber-600 hover:bg-amber-700 text-white",
                action: () => {
                    window.dispatchEvent(
                        new CustomEvent("open-create-access-key")
                    );
                },
                modalId: "create-access-key",
            },
        ],
        videoUrl: "https://docs.zata.ai/access-keys",
        videoText: "Access Keys Tutorial",
        showHeader: true,
    },
    "/subusers": {
        title: "Sub-user Management",
        description:
            "Invite team members and manage user permissions for your organization",
        buttons: [
            {
                text: "Create Subuser",
                icon: UserPlus,
                variant: "default",
                className:
                    "cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white",
                action: "event:subusers.openCreateDialog",
            },
        ],
        videoUrl: "https://docs.zata.ai/users",
        videoText: "Users Tutorial",
        showHeader: true,
    },
   
    "/buckets/:bucketName/:region": {
        title: "Bucket Details",
        description:
            "Manage files, permissions, and settings for this storage bucket",
        buttons: [
            {
                text: "Upload File",
                icon: Upload,
                variant: "default",
                className: "cursor-pointer bg-blue-600 hover:bg-blue-700 text-white",
                action: () => {
                    window.dispatchEvent(new CustomEvent("open-upload-modal"));
                },
                modalId: "upload-file",
            },
            {
                text: "Create Folder",
                icon: Plus,
                variant: "default",
                className: "cursor-pointer bg-green-600 hover:bg-green-700 text-white",
                action: () => {
                    window.dispatchEvent(new CustomEvent("open-create-folder"));
                },
                modalId: "create-folder",
            },
            {
                text: "Bucket Settings",
                icon: Settings,
                variant: "outline",
                className: "cursor-pointer border-slate-300 hover:bg-slate-50",
                action: (params) => {
                    if (params?.bucketName && params?.region) {
                        return `/buckets/${params.bucketName}/${params.region}/settings`;
                    }
                    return "#";
                },
                modalId: "bucket-settings",
            },
        ],
        videoUrl: "https://docs.zata.ai/upload",
        videoText: "Upload Tutorial",
        showHeader: true,
    },

    "/buckets/:bucketName/:region/settings": {
        title: "Bucket Settings",
        description: "Configure your bucket properties, security settings, and access controls",
        buttons: [],
        videoUrl: "",
        videoText: "",
        showHeader: true,
        showBackButton: true,
    },
};

export function getConfigForPath(pathname: string): PageCommonConfig | null {
    const segments = pathname.split("/").filter(Boolean);
    // examples:
    // /buckets/mybucket/idr01  → ["buckets","mybucket","idr01"]
    // /buckets/mybucket/idr01/settings → ["buckets","mybucket","idr01","settings"]

    // 1. Direct match
    if (pageHeaderConfig[pathname]) {
        return pageHeaderConfig[pathname];
    }

    // 2. Bucket settings page
    if (
        segments.length === 4 &&
        segments[0] === "buckets" &&
        segments[3] === "settings"
    ) {
        return pageHeaderConfig["/buckets/:bucketName/:region/settings"];
    }

    // 3. Bucket detail page
    if (segments.length === 3 && segments[0] === "buckets") {
        return pageHeaderConfig["/buckets/:bucketName/:region"];
    }

    return null;
}
