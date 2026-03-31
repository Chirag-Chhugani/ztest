"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Shield, Lock, Clock, Globe } from "lucide-react";
import type { PolicyType } from "@/types/access";

interface ConditionsPanelProps {
  policyType: PolicyType;
  ipAddresses: string;
  onIpAddressesChange: (value: string) => void;
  requireHttps: boolean;
  onRequireHttpsChange: (value: boolean) => void;
  expiresAt: string;
  onExpiresAtChange: (value: string) => void;
  referer: string;
  onRefererChange: (value: string) => void;
  className?: string;
}

export function ConditionsPanel({
  policyType,
  ipAddresses,
  onIpAddressesChange,
  requireHttps,
  onRequireHttpsChange,
  expiresAt,
  onExpiresAtChange,
  referer,
  onRefererChange,
  className,
}: ConditionsPanelProps) {
  const showIpRestriction = policyType === "ip_restricted" || policyType === "custom";
  const showHttps = policyType === "https_only" || policyType === "custom";
  const showTimeLimit = policyType === "time_limited" || policyType === "custom";
  const showReferer = policyType === "referer_based" || policyType === "custom";

  return (
    <div className={cn("space-y-6", className)}>
      {/* IP Restriction */}
      {showIpRestriction && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <Label className="text-sm font-medium">IP Address Restriction</Label>
              <p className="text-xs text-muted-foreground">
                Allow access only from these IPs or CIDR ranges
              </p>
            </div>
          </div>
          <Textarea
            placeholder="Enter IPs or CIDR ranges, one per line&#10;e.g., 192.168.1.0/24&#10;     10.0.0.5"
            value={ipAddresses}
            onChange={(e) => onIpAddressesChange(e.target.value)}
            className="min-h-[100px] font-mono text-sm"
          />
        </div>
      )}

      {/* HTTPS Required */}
      {showHttps && (
        <div className="flex items-center justify-between p-4 rounded-lg border bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Lock className="w-4 h-4 text-white" />
            </div>
            <div>
              <Label className="text-sm font-medium">Require HTTPS</Label>
              <p className="text-xs text-muted-foreground">
                Only allow secure connections
              </p>
            </div>
          </div>
          <Switch
            checked={requireHttps}
            onCheckedChange={onRequireHttpsChange}
          />
        </div>
      )}

      {/* Time Limit */}
      {showTimeLimit && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4 text-white" />
            </div>
            <div>
              <Label className="text-sm font-medium">Expiration Date</Label>
              <p className="text-xs text-muted-foreground">
                Access will automatically expire after this date
              </p>
            </div>
          </div>
          <Input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => onExpiresAtChange(e.target.value)}
            className="max-w-xs"
          />
        </div>
      )}

      {/* Referer Restriction */}
      {showReferer && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
              <Globe className="w-4 h-4 text-white" />
            </div>
            <div>
              <Label className="text-sm font-medium">Allowed Referers</Label>
              <p className="text-xs text-muted-foreground">
                Allow requests only from these websites (use * for wildcards)
              </p>
            </div>
          </div>
          <Textarea
            placeholder="Enter allowed referers, one per line&#10;e.g., https://mysite.com/*&#10;     https://*.example.org/*"
            value={referer}
            onChange={(e) => onRefererChange(e.target.value)}
            className="min-h-[100px] font-mono text-sm"
          />
        </div>
      )}

      {/* Empty state for custom when nothing selected */}
      {policyType === "custom" && !showIpRestriction && !showHttps && !showTimeLimit && !showReferer && (
        <div className="text-center py-8 text-muted-foreground">
          <p className="text-sm">Select conditions above to configure your custom policy</p>
        </div>
      )}
    </div>
  );
}
