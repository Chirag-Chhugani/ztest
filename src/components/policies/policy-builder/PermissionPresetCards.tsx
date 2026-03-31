"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Eye, Edit, Key, Upload } from "lucide-react";
import type { PermissionPreset, PermissionLevel } from "@/types/access";

interface PermissionPresetCardsProps {
  value: PermissionLevel;
  onChange: (level: PermissionLevel) => void;
  presets?: Record<string, PermissionPreset>;
  showPolicyTabPresetsOnly?: boolean;
  isForSubuser?: boolean;
  className?: string;
}

// Default presets for when backend data isn't loaded
const defaultPresets: Record<string, PermissionPreset> = {
  view_only: {
    id: "view_only",
    name: "View Only",
    description: "Download and list files only",
    icon: "eye",
    color: "emerald",
    actions: ["s3:GetObject", "s3:ListBucket"],
    category: "safe",
    forPolicyTab: true,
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
    forPolicyTab: true,
  },
  full: {
    id: "full",
    name: "Full Access",
    description: "View, upload, and delete files",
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
    category: "dangerous",
    forSubuser: true, // Only show for subuser grantee
    warning: "Includes delete permissions",
  },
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
      "s3:ListBucketVersions",
      "s3:GetObjectTagging",
    ],
    category: "safe",
  },
  upload: {
    id: "upload",
    name: "Upload Only",
    description: "Can add new files but not view existing ones",
    icon: "upload",
    color: "blue",
    actions: ["s3:PutObject", "s3:AbortMultipartUpload"],
    category: "safe",
  },
};

const iconMap: Record<string, React.ElementType> = {
  eye: Eye,
  edit: Edit,
  key: Key,
  upload: Upload,
};

const colorMap: Record<string, { bg: string; border: string; gradient: string; ring: string }> = {
  emerald: {
    bg: "bg-emerald-50 dark:bg-emerald-950",
    border: "border-emerald-200 dark:border-emerald-800",
    gradient: "from-emerald-500 to-emerald-600",
    ring: "ring-emerald-500",
  },
  sky: {
    bg: "bg-sky-50 dark:bg-sky-950",
    border: "border-sky-200 dark:border-sky-800",
    gradient: "from-sky-500 to-sky-600",
    ring: "ring-sky-500",
  },
  green: {
    bg: "bg-green-50 dark:bg-green-950",
    border: "border-green-200 dark:border-green-800",
    gradient: "from-green-500 to-green-600",
    ring: "ring-green-500",
  },
  blue: {
    bg: "bg-blue-50 dark:bg-blue-950",
    border: "border-blue-200 dark:border-blue-800",
    gradient: "from-blue-500 to-blue-600",
    ring: "ring-blue-500",
  },
  orange: {
    bg: "bg-orange-50 dark:bg-orange-950",
    border: "border-orange-200 dark:border-orange-800",
    gradient: "from-orange-500 to-orange-600",
    ring: "ring-orange-500",
  },
  purple: {
    bg: "bg-purple-50 dark:bg-purple-950",
    border: "border-purple-200 dark:border-purple-800",
    gradient: "from-purple-500 to-purple-600",
    ring: "ring-purple-500",
  },
};

export function PermissionPresetCards({
  value,
  onChange,
  presets,
  showPolicyTabPresetsOnly = true,
  isForSubuser = false,
  className,
}: PermissionPresetCardsProps) {
  const allPresets = { ...defaultPresets, ...presets };

  // Filter presets based on context
  const filteredPresets = Object.values(allPresets).filter((preset) => {
    // For subusers, show policyTab presets + full
    if (isForSubuser) {
      return preset.forPolicyTab || preset.forSubuser;
    }
    // For public/others, only show policyTab presets
    return showPolicyTabPresetsOnly ? preset.forPolicyTab : true;
  });

  return (
    <div className={cn("grid grid-cols-2 gap-3", className)}>
      {filteredPresets.map((preset) => {
        const Icon = iconMap[preset.icon] || Eye;
        const colors = colorMap[preset.color] || colorMap.green;
        const isSelected = value === preset.id;

        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange(preset.id as PermissionLevel)}
            className={cn(
              "relative flex flex-col items-start p-4 rounded-xl border-2 transition-all duration-200",
              "hover:shadow-md cursor-pointer text-left",
              colors.bg,
              colors.border,
              isSelected && `ring-2 ${colors.ring}`
            )}
          >
            {/* Icon */}
            <div
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center mb-3",
                "bg-gradient-to-br",
                colors.gradient
              )}
            >
              <Icon className="w-5 h-5 text-white" />
            </div>

            {/* Text */}
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {preset.name}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {preset.description}
            </p>

            {/* Warning badge */}
            {preset.warning && (
              <span className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                ⚠️ {preset.warning}
              </span>
            )}

            {/* Selection indicator */}
            {isSelected && (
              <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                <svg
                  className="w-3 h-3 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
