"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Shield, Lock, Clock, Globe, Settings } from "lucide-react";
import type { PolicyType } from "@/types/access";

interface PolicyTypeSelectorProps {
  value: PolicyType;
  onChange: (type: PolicyType) => void;
  className?: string;
}

const policyTypeConfig = [
  {
    id: "ip_restricted" as PolicyType,
    name: "IP Restricted",
    description: "Access from specific IPs or ranges",
    icon: Shield,
    color: "from-blue-500 to-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950",
    borderColor: "border-blue-200 dark:border-blue-800",
    selectedBorder: "ring-2 ring-blue-500",
  },
  {
    id: "https_only" as PolicyType,
    name: "HTTPS Only",
    description: "Require secure connections",
    icon: Lock,
    color: "from-green-500 to-green-600",
    bgColor: "bg-green-50 dark:bg-green-950",
    borderColor: "border-green-200 dark:border-green-800",
    selectedBorder: "ring-2 ring-green-500",
  },
  {
    id: "time_limited" as PolicyType,
    name: "Time Limited",
    description: "Temporary access with expiration",
    icon: Clock,
    color: "from-amber-500 to-amber-600",
    bgColor: "bg-amber-50 dark:bg-amber-950",
    borderColor: "border-amber-200 dark:border-amber-800",
    selectedBorder: "ring-2 ring-amber-500",
  },
  {
    id: "referer_based" as PolicyType,
    name: "Referer Based",
    description: "Allow from specific websites",
    icon: Globe,
    color: "from-purple-500 to-purple-600",
    bgColor: "bg-purple-50 dark:bg-purple-950",
    borderColor: "border-purple-200 dark:border-purple-800",
    selectedBorder: "ring-2 ring-purple-500",
  },
  {
    id: "custom" as PolicyType,
    name: "Custom Policy",
    description: "Combine multiple conditions",
    icon: Settings,
    color: "from-slate-500 to-slate-600",
    bgColor: "bg-slate-50 dark:bg-slate-900",
    borderColor: "border-slate-200 dark:border-slate-700",
    selectedBorder: "ring-2 ring-slate-500",
  },
];

export function PolicyTypeSelector({
  value,
  onChange,
  className,
}: PolicyTypeSelectorProps) {
  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3", className)}>
      {policyTypeConfig.map((type) => {
        const Icon = type.icon;
        const isSelected = value === type.id;

        return (
          <button
            key={type.id}
            type="button"
            onClick={() => onChange(type.id)}
            className={cn(
              "relative flex flex-col items-start p-4 rounded-xl border-2 transition-all duration-200",
              "hover:shadow-md cursor-pointer text-left",
              type.bgColor,
              type.borderColor,
              isSelected && type.selectedBorder
            )}
          >
            {/* Icon */}
            <div
              className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center mb-3",
                "bg-gradient-to-br",
                type.color
              )}
            >
              <Icon className="w-5 h-5 text-white" />
            </div>

            {/* Text */}
            <h4 className="font-semibold text-sm text-gray-900 dark:text-gray-100 mb-1">
              {type.name}
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
              {type.description}
            </p>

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
