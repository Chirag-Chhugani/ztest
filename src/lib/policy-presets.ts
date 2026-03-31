export interface PermissionPreset {
    id: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    actions: string[];
    category: "safe" | "moderate" | "danger";
    warning?: string;
}

export const PERMISSION_PRESETS: Record<string, PermissionPreset> = {
    view: {
        id: "view",
        name: "View & Download",
        description: "Can browse and download files",
        icon: "eye",
        color: "green",
        actions: [
            "s3:GetObject",
            "s3:GetObjectVersion",
            "s3:ListBucket",
        ],
        category: "safe",
    },

    upload: {
        id: "upload",
        name: "Upload Only",
        description: "Can add new files but not view existing ones",
        icon: "upload",
        color: "blue",
        actions: [
            "s3:PutObject",
            "s3:AbortMultipartUpload",
        ],
        category: "safe",
    },

    view_upload: {
        id: "view_upload",
        name: "View & Upload",
        description: "Can browse, download, and add files",
        icon: "folder-plus",
        color: "blue",
        actions: [
            "s3:GetObject",
            "s3:GetObjectVersion",
            "s3:ListBucket",
            "s3:ListBucketVersions",
            "s3:GetObjectTagging",
            "s3:PutObject",
            "s3:PutObjectTagging",
            "s3:AbortMultipartUpload",
        ],
        category: "safe",
    },

    full: {
        id: "full",
        name: "Full Access",
        description: "Can view, upload, and delete files",
        icon: "key",
        color: "orange",
        actions: [
            "s3:GetObject",
            "s3:GetObjectVersion",
            "s3:ListBucket",
            "s3:ListBucketVersions",
            "s3:GetObjectTagging",
            "s3:PutObject",
            "s3:PutObjectTagging",
            "s3:AbortMultipartUpload",
            "s3:DeleteObject",
            "s3:DeleteObjectVersion",
            "s3:DeleteObjectTagging",
        ],
        category: "moderate",
        warning: "Users with this permission can permanently delete files",
    },

    read_write: {
        id: "read_write",
        name: "Read & Write",
        description: "View, download, and upload files (no delete)",
        icon: "edit",
        color: "sky",
        actions: [
            "s3:GetObject",
            "s3:GetObjectVersion",
            "s3:ListBucket",
            "s3:ListBucketVersions",
            "s3:GetObjectTagging",
            "s3:PutObject",
            "s3:PutObjectTagging",
            "s3:AbortMultipartUpload",
        ],
        category: "safe",
    },

    view_only: {
        id: "view_only",
        name: "View Only",
        description: "Download and list files only",
        icon: "eye",
        color: "emerald",
        actions: [
            "s3:GetObject",
            "s3:ListBucket",
        ],
        category: "safe",
    },
};
