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
import { Ban, CheckCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { suspendSubuser } from "@/lib/api";

// ============ TYPE DEFINITIONS ============

interface SuspendSubuserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subuser: {
    KC_id: string;
    username: string;
    email: string;
    status: "active" | "suspended" | "deleted";
  } | null;
  onSubuserUpdated?: () => void;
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
        "Failed to update subuser status"
      );
    } catch {
      return error.message || "Failed to update subuser status";
    }
  }

  // Check if it's an object with error/message properties
  if (isErrorWithMessage(error)) {
    return error.error || error.message || "Failed to update subuser status";
  }

  // Fallback
  return "Failed to update subuser status";
}

// ============ COMPONENT ============

export function SuspendSubuserDialog({
  open,
  onOpenChange,
  subuser,
  onSubuserUpdated,
}: SuspendSubuserDialogProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  const isSuspended = subuser?.status === "suspended";

  const handleSubmit = useCallback(async () => {
    if (!subuser) return;

    setIsUpdating(true);

    try {
      // To suspend an active user: send suspended: true
      // To activate a suspended user: send suspended: false
      const shouldBeSuspended = !isSuspended;

      const result = await suspendSubuser(subuser.KC_id, {
        suspended: shouldBeSuspended,
      });

      // Use the result status from API response for accurate feedback
      const actualStatus = result.status;
      const actionTaken = actualStatus === "suspended" ? "suspended" : "activated";

      toast.success(`Subuser '${subuser.username}' ${actionTaken} successfully.`);

      if (onSubuserUpdated) {
        onSubuserUpdated();
      }

      onOpenChange(false);
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    } finally {
      setIsUpdating(false);
    }
  }, [subuser, isSuspended, onSubuserUpdated, onOpenChange]);

  if (!subuser) return null;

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
              isSuspended
                ? "bg-gradient-to-br from-emerald-500 to-green-600"
                : "bg-gradient-to-br from-orange-500 to-yellow-600"
            }`}
          >
            {isSuspended ? (
              <CheckCircle className="w-10 h-10 text-white" />
            ) : (
              <Ban className="w-10 h-10 text-white" />
            )}
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            {isSuspended ? "Activate Subuser" : "Suspend Subuser"}
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            {isSuspended ? (
              <>
                Are you sure you want to activate{" "}
                <span className="font-semibold text-gray-900 break-all">
                  &ldquo;{subuser.username}&rdquo;
                </span>
                {" "}(
                <span className="text-gray-600">{subuser.email}</span>
                )?
                <br className="hidden sm:block" />
                <span className="block mt-2 text-emerald-600 font-semibold">
                  This will restore all their access permissions.
                </span>
              </>
            ) : (
              <>
                Are you sure you want to suspend{" "}
                <span className="font-semibold text-gray-900 break-all">
                  &ldquo;{subuser.username}&rdquo;
                </span>
                {" "}(
                <span className="text-gray-600">{subuser.email}</span>
                )?
                <br className="hidden sm:block" />
                <span className="block mt-2 text-orange-600 font-semibold">
                  They will temporarily lose access.
                </span>
                <span className="block mt-1 text-gray-600">
                  You can reactivate them later.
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
            onClick={handleSubmit}
            disabled={isUpdating}
            className={`cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              text-white 
              transition-all duration-200
              ${
                isSuspended
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-orange-600 hover:bg-orange-700"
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
                {isSuspended ? (
                  <>
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Activate
                  </>
                ) : (
                  <>
                    <Ban className="mr-2 h-5 w-5" />
                    Suspend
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