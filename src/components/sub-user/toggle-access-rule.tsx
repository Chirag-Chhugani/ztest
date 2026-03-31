"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Ban, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { BucketAccessRule } from "@/lib/api";

interface ToggleAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: BucketAccessRule | null;
  onSuspend: () => Promise<void>;
  onResume: () => Promise<void>;
}

export function ToggleAccessDialog({
  open,
  onOpenChange,
  rule,
  onSuspend,
  onResume,
}: ToggleAccessDialogProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  if (!rule) return null;

  const isActive = rule.status === "active";

  const handleAction = async () => {
    setIsUpdating(true);
    try {
      if (isActive) {
        await onSuspend();
        toast.success("Access rule suspended successfully.");
      } else {
        await onResume();
        toast.success("Access rule resumed successfully.");
      }
      onOpenChange(false);
    } catch (error) {
      toast.error(
        isActive
          ? "Failed to suspend access rule"
          : "Failed to resume access rule"
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="[&>button]:cursor-pointer
          sm:max-w-xl w-[92%] 
          rounded-2xl 
          px-4 py-6 sm:p-8
          transition-all duration-300 
          max-h-[90vh] overflow-y-auto
        "
      >
        {/* Icon */}
        <div className="flex justify-center mb-4 sm:mb-6">
          <div
            className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${
              isActive
                ? "bg-gradient-to-br from-orange-500 to-yellow-600"
                : "bg-gradient-to-br from-emerald-500 to-green-600"
            }`}
          >
            {isActive ? (
              <Ban className="w-10 h-10 text-white" />
            ) : (
              <CheckCircle className="w-10 h-10 text-white" />
            )}
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            {isActive ? "Suspend Access Rule" : "Resume Access Rule"}
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            {isActive ? (
              <>
                Are you sure you want to suspend the{" "}
                <span className="font-semibold text-gray-900">
                  {rule.permission_display}
                </span>{" "}
                access rule for{" "}
                <span className="font-semibold text-gray-900 break-all">
                  {rule.grantee_display_name}
                </span>
                ?
                <br className="hidden sm:block" />
                <span className="block mt-2 text-sm text-gray-600">
                  Scope: {rule.scope_display}
                </span>
                <span className="block mt-2 text-orange-600 font-semibold">
                  This will temporarily block access.
                </span>
                <span className="block mt-1 text-gray-600">
                  You can resume it later.
                </span>
              </>
            ) : (
              <>
                Are you sure you want to resume the{" "}
                <span className="font-semibold text-gray-900">
                  {rule.permission_display}
                </span>{" "}
                access rule for{" "}
                <span className="font-semibold text-gray-900 break-all">
                  {rule.grantee_display_name}
                </span>
                ?
                <br className="hidden sm:block" />
                <span className="block mt-2 text-sm text-gray-600">
                  Scope: {rule.scope_display}
                </span>
                <span className="block mt-2 text-emerald-600 font-semibold">
                  This will restore access permissions.
                </span>
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {/* Footer Buttons */}
        <DialogFooter className="mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isUpdating}
            className="cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              border-2 hover:bg-gray-50 
              transition-all duration-200
            "
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleAction}
            disabled={isUpdating}
            className={`cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              text-white 
              transition-all duration-200
              ${
                isActive
                  ? "bg-orange-600 hover:bg-orange-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }
            `}
          >
            {isUpdating ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {isActive ? (
                  <>
                    <Ban className="mr-2 h-5 w-5" />
                    Suspend Access
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Resume Access
                  </>
                )}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}