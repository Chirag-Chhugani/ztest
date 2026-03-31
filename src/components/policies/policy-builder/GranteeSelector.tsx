"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Globe, User, Users } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface Subuser {
  KC_id: string;
  subuser_name: string;
  status: string;
}

interface GranteeSelectorProps {
  granteeType: "public" | "subuser";
  onGranteeTypeChange: (type: "public" | "subuser") => void;
  selectedSubuserId: string;
  onSubuserChange: (subuserId: string, displayName: string) => void;
  subusers: Subuser[];
  isLoading?: boolean;
  className?: string;
}

export function GranteeSelector({
  granteeType,
  onGranteeTypeChange,
  selectedSubuserId,
  onSubuserChange,
  subusers,
  isLoading = false,
  className,
}: GranteeSelectorProps) {
  const activeSubusers = subusers.filter((s) => s.status === "active");

  const handleSubuserSelect = (subuserId: string) => {
    const subuser = activeSubusers.find((s) => s.KC_id === subuserId);
    if (subuser) {
      onSubuserChange(subuser.KC_id, subuser.subuser_name);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Label className="text-base font-semibold text-[#23272E]">Who should get access?</Label>

      {/* Grantee Type Selection */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mt-6 ">
        {/* Public Access */}
        <button
          type="button"
          onClick={() => onGranteeTypeChange("public")}
          className={cn(
            "flex flex-col items-center gap-2 p-5 rounded-xl border transition-colors",
            "hover:bg-muted/30 cursor-pointer",
            granteeType === "public"
              ? "border-emerald-500 bg-emerald-50"
              : "border-border"
          )}
        >
          <div className="w-12 h-12 rounded-full bg-emerald-600 flex items-center justify-center">
            <Globe className="w-6 h-6 text-white" />
          </div>
          <div className="text-center">
            <p className="text-sm sm:text-base font-semibold text-[#23272E]">Public</p>
            <p className="text-xs sm:text-sm text-gray-600">Anyone on the internet</p>
          </div>
        </button>

        {/* Subuser Access */}
        <button
          type="button"
          onClick={() => onGranteeTypeChange("subuser")}
          className={cn(
            "flex flex-col items-center gap-2 p-5 rounded-xl border transition-colors",
            "hover:bg-muted/30 cursor-pointer",
            granteeType === "subuser"
              ? "border-blue-500 bg-blue-50"
              : "border-border"
          )}
        >
          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center">
            <User className="w-6 h-6 text-white" />
          </div>
          <div className="text-center">
            <p className="text-sm sm:text-base font-semibold text-[#23272E]">Subuser</p>
            <p className="text-xs sm:text-sm text-gray-600">A team member</p>
          </div>
        </button>
      </div>

      {/* Subuser Selector */}
      {granteeType === "subuser" && (
        <div className="space-y-2 pt-4">
          <Label className="text-base font-semibold text-[#23272E]">Select subuser</Label>
          {isLoading ? (
            <Skeleton className="h-10 w-full" />
          ) : activeSubusers.length === 0 ? (
            <div className="text-sm text-muted-foreground p-4 border rounded-lg bg-muted/50 text-center">
              <Users className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p>No active subusers found</p>
              <p className="text-xs mt-1">Create a subuser first to grant access.</p>
            </div>
          ) : (
            <Select
              value={selectedSubuserId}
              onValueChange={handleSubuserSelect}
            >
              <SelectTrigger className="w-[calc(50vw-16px)] sm:w-[450px] mt-2 overflow-hidden [&>span]:truncate [&>span]:max-w-full">
                <SelectValue className="" placeholder="Select a subuser..." />
              </SelectTrigger>
              <SelectContent className="w-[calc(50vw-16px)] sm:w-[400px]">
                {activeSubusers.map((subuser) => (
                  <SelectItem className="" key={subuser.KC_id} value={subuser.KC_id} >
                    <div className="flex items-center gap-2 ">
                      <div className="w-6 h-6 rounded-full bg-blue-500 flex items-center justify-center">
                      <User className="w-4 h-4 text-white" />
                      </div>
                      <span>{subuser.subuser_name}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      )}
    </div>
  );
}
