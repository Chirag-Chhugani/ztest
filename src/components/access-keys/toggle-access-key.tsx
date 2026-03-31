"use client";

import React, { useState, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Power, PowerOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toggleUserKeyStatus } from "@/lib/api";
import type { UserKey } from "@/lib/api";

// ============ TYPE DEFINITIONS ============

interface ToggleAccessKeyProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  keyData: UserKey | null;
  onSuccess: () => void;
}

interface ErrorWithMessage {
  message?: string;
  error?: string;
}

interface ParsedErrorResponse {
  error?: string;
  message?: string;
}

// ============ HELPER FUNCTIONS ============

function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
  return (
    typeof error === "object" &&
    error !== null &&
    ("error" in error || "message" in error)
  );
}

function getErrorMessage(error: unknown): string {
  // Check if it's a standard Error
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as ParsedErrorResponse;
      return (
        parsed?.error ||
        parsed?.message ||
        error.message ||
        "Failed to update key status"
      );
    } catch {
      return error.message || "Failed to update key status";
    }
  }

  // Check if it's an object with error/message properties
  if (isErrorWithMessage(error)) {
    return error.error || error.message || "Failed to update key status";
  }

  // Fallback
  return "Failed to update key status";
}

function isLastActiveKeyError(message: string): boolean {
  const lowerMessage = message.toLowerCase();
  return (
    lowerMessage.includes("cannot deactivate the last active key") ||
    lowerMessage.includes("at least one active key must remain")
  );
}

// ============ COMPONENT ============

export default function ToggleAccessKey({
  open,
  onOpenChange,
  keyData,
  onSuccess,
}: ToggleAccessKeyProps) {
  const [isToggling, setIsToggling] = useState(false);

  const isActive = keyData?.status === "active";

  const handleToggle = useCallback(async () => {
    if (!keyData) return;

    setIsToggling(true);

    try {
      await toggleUserKeyStatus(
        keyData.owner_id,
        keyData.id,
        { active: !isActive }
      );

      toast.success(
        `Access key '${keyData.access_key}' ${isActive ? "deactivated" : "activated"
        } successfully.`
      );

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      const rawMessage = getErrorMessage(error);

      if (isLastActiveKeyError(rawMessage)) {
        toast.error(
          "Cannot deactivate the last active key. At least one active key must remain."
        );

        // ✅ Auto-close modal
        onOpenChange(false);
        return;
      }

      // Default error handling
      toast.error(rawMessage);
    } finally {
      setIsToggling(false);
    }
  }, [keyData, isActive, onSuccess, onOpenChange]);

  if (!keyData) return null;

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
            className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${isActive
              ? "bg-gradient-to-br from-orange-500 to-red-600"
              : "bg-gradient-to-br from-emerald-500 to-green-600"
              }`}
          >
            {isActive ? (
              <PowerOff className="w-10 h-10 text-white" />
            ) : (
              <Power className="w-10 h-10 text-white" />
            )}
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            {isActive ? "Deactivate Access Key" : "Activate Access Key"}
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            {isActive ? (
              <>
                Are you sure you want to deactivate{" "}
                <span className="font-semibold text-gray-900 break-all">
                  &ldquo;{keyData.access_key}&rdquo;
                </span>
                ? <br className="hidden sm:block" />
                This will temporarily disable the key&apos;s functionality.
              </>
            ) : (
              <>
                Are you sure you want to activate{" "}
                <span className="font-semibold text-gray-900 break-all">
                  &ldquo;{keyData.access_key}&rdquo;
                </span>
                ? <br className="hidden sm:block" />
                This will enable the key&apos;s functionality.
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
            disabled={isToggling}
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
            onClick={handleToggle}
            disabled={isToggling}
            className={`cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              text-white 
              transition-all duration-200
              ${isActive
                ? "bg-orange-600 hover:bg-orange-700"
                : "bg-emerald-600 hover:bg-emerald-700"
              }
            `}
          >
            {isToggling ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                {isActive ? "Deactivating..." : "Activating..."}
              </>
            ) : (
              <>
                {isActive ? (
                  <PowerOff className="mr-2 h-5 w-5" />
                ) : (
                  <Power className="mr-2 h-5 w-5" />
                )}
                {isActive ? "Deactivate" : "Activate"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}