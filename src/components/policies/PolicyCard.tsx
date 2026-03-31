"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  Clock,
  Database,
  Eye,
  Folder,
  Pause,
  Upload,
  ShieldCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { AccessRule, AccessStatus } from "@/types/access";

interface PolicyCardProps {
  rule: AccessRule;
  onSelect?: (rule: AccessRule) => void;
  isSelected?: boolean;
  className?: string;
}

const statusConfig: Record<AccessStatus, { label: string; short: string; className: string; icon: React.ElementType }> = {
  active: {
    label: "Active",
    short: "A",
    className: "bg-emerald-100 text-emerald-700",
    icon: CheckCircle,
  },
  suspended: {
    label: "Suspended",
    short: "S",
    className: "bg-amber-100 text-amber-700",
    icon: Pause,
  },
  expired: {
    label: "Expired",
    short: "E",
    className: "bg-slate-100 text-slate-700",
    icon: Clock,
  },
};

const permissionConfig: Record<string, { label: string; icon: React.ElementType }> = {
  view: { label: "View & Download", icon: Eye },
  upload: { label: "Upload Only", icon: Upload },
  view_upload: { label: "View & Upload", icon: Upload },
  full: { label: "Full Access", icon: ShieldCheck },
  view_only: { label: "View Only", icon: Eye },
  read_write: { label: "Read & Write", icon: Upload },
  custom: { label: "Custom", icon: ShieldCheck },
};

export function PolicyCard({ rule, onSelect, isSelected = false, className }: PolicyCardProps) {
  const status = statusConfig[rule.status] || statusConfig.active;
  const StatusIcon = status.icon;

  const preset = rule.permission_preset || "custom";
  const permission = permissionConfig[preset] || permissionConfig.custom;
  const PermissionIcon = permission.icon;
  const title = rule.notes || permission.label || "Policy";

  const resourcesLabel =
    rule.scope_type === "bucket"
      ? "Entire bucket"
      : rule.resources && rule.resources.length > 0
        ? rule.resources.join(", ")
        : "Scoped resources";

  return (
    <button
      type="button"
      onClick={() => onSelect?.(rule)}
      className={cn(
        "w-full rounded-xl border bg-card p-4 text-left transition-all",
        "hover:border-blue-200 hover:shadow-sm",
        isSelected && "border-blue-300 bg-blue-50/40 ring-1 ring-blue-200/60",
        className
      )}
    >
      {/* ── Header row ── */}
      <div className="mb-3 flex items-start justify-between gap-2">

        {/* Left: icon + title + bucket */}
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center gap-2">
            <div className="shrink-0 rounded-md bg-blue-400 p-1.5">
              <PermissionIcon className="h-3.5 w-3.5 text-white" />
            </div>
            {/* full title, wraps naturally — no truncation */}
            <h3 className="text-sm font-semibold text-[#23272E] sm:text-base leading-snug">
              {title}
            </h3>
          </div>
          <p className="truncate text-xs text-gray-500 sm:text-sm">{rule.bucket_name}</p>
        </div>

        {/* Full badge — shown everywhere except md (768–1024) */}
        <Badge className={cn("gap-1 text-sm sm:text-base shrink-0 md:hidden lg:flex", status.className)}>
          <StatusIcon className="h-4 w-4" />
          {status.label}
        </Badge>

        {/* Abbreviated badge — icon + single letter, only on md (768–1024) */}
        <Badge className={cn("gap-1 shrink-0 hidden md:flex lg:hidden", status.className)}>
          <StatusIcon className="h-3.5 w-3.5" />
          {status.short}
        </Badge>
      </div>

      {/* ── Meta rows ── */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-gray-500">
          <Database className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-xs sm:text-sm">
            Preset: {rule.permission_preset || "custom"}
          </span>
        </div>
        <div className="flex items-center gap-2 text-gray-500">
          <Folder className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate text-xs sm:text-sm">{resourcesLabel}</span>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-gray-500 sm:text-sm">
        <span>
          {rule.actions.length}{" "}
          {rule.actions.length === 1 ? "action" : "actions"}
        </span>
        <span className="shrink-0">
          {formatDistanceToNow(new Date(rule.createdAt), { addSuffix: true })}
        </span>
      </div>
    </button>
  );
}