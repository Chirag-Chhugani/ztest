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
import { Input } from "@/components/ui/input";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { deleteSubuser } from "@/lib/api";

// ============ TYPE DEFINITIONS ============

interface DeleteSubuserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subuser: {
    KC_id: string;
    username: string;
    email: string;
  } | null;
  onSubuserDeleted?: () => void;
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
        "Failed to delete subuser"
      );
    } catch {
      return error.message || "Failed to delete subuser";
    }
  }

  // Check if it's an object with error/message properties
  if (isErrorWithMessage(error)) {
    return error.error || error.message || "Failed to delete subuser";
  }

  // Fallback
  return "Failed to delete subuser";
}

// ============ COMPONENT ============

export function DeleteSubuserDialog({
  open,
  onOpenChange,
  subuser,
  onSubuserDeleted,
}: DeleteSubuserDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmUsername, setConfirmUsername] = useState("");

  const handleDelete = useCallback(async () => {
    if (!subuser) return;

    setIsDeleting(true);

    try {
      await deleteSubuser(subuser.KC_id);

      toast.success(`Subuser '${subuser.username}' deleted successfully.`);

      if (onSubuserDeleted) {
        onSubuserDeleted();
      }

      onOpenChange(false);
      setConfirmUsername(""); // Reset input on success
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  }, [subuser, onSubuserDeleted, onOpenChange]);

  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      setConfirmUsername(""); // Reset input when dialog closes
    }
    onOpenChange(newOpen);
  }, [onOpenChange]);

  const isDeleteDisabled = !subuser || confirmUsername !== subuser.username || isDeleting;

  if (!subuser) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg">
            <Trash2 className="w-10 h-10 text-white" />
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            Delete Subuser
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            Are you sure you want to delete subuser{" "}
            <span className="font-semibold text-gray-900 break-all">
              &ldquo;{subuser.username}&rdquo;
            </span>
            {" "}(
            <span className="text-gray-600">{subuser.email}</span>
            )?
            <br className="hidden sm:block" />
            <span className="block mt-2 text-red-600 font-semibold">
              This action cannot be undone.
            </span>
            <span className="block mt-1 text-gray-600">
              All their access permissions will be permanently removed.
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Confirmation Input */}
        <div className="mt-2 space-y-2">
          <Input
            id="confirm-username"
            type="text"
            placeholder={`Enter "${subuser.username}" to confirm`}
            value={confirmUsername}
            onChange={(e) => setConfirmUsername(e.target.value)}
            disabled={isDeleting}
            className="w-full"
            autoComplete="off"
          />
        </div>

        {/* Footer Buttons */}
        <DialogFooter className="mt-2 flex flex-col sm:flex-row justify-between gap-3 px-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isDeleting}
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
            onClick={handleDelete}
            disabled={isDeleteDisabled}
            className="cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              bg-red-600 hover:bg-red-700 text-white 
              disabled:opacity-50 disabled:cursor-not-allowed
              transition-all duration-200
            "
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Deleting...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-5 w-5" />
                Delete Subuser
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}