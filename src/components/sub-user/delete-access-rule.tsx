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
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { BucketAccessRule } from "@/lib/api";

interface DeleteAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rule: BucketAccessRule | null;
  onConfirm: () => Promise<void>;
}

export function DeleteAccessDialog({
  open,
  onOpenChange,
  rule,
  onConfirm,
}: DeleteAccessDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!rule) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
      toast.success("Access rule revoked successfully.");
      onOpenChange(false);
    } catch (error) {
      toast.error("Failed to revoke access rule");
    } finally {
      setIsDeleting(false);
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
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-red-500 to-pink-600 flex items-center justify-center shadow-lg">
            <Trash2 className="w-10 h-10 text-white" />
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            Revoke Access Rule
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            Are you sure you want to revoke the{" "}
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
            <span className="block mt-2 text-red-600 font-semibold">
              This action cannot be undone.
            </span>
            <span className="block mt-1 text-gray-600">
              All associated permissions will be permanently removed.
            </span>
          </DialogDescription>
        </DialogHeader>

        {/* Footer Buttons */}
        <DialogFooter className="mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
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
            disabled={isDeleting}
            className="cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              bg-red-600 hover:bg-red-700 text-white 
              transition-all duration-200
            "
          >
            {isDeleting ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Revoking...
              </>
            ) : (
              <>
                <Trash2 className="mr-2 h-5 w-5" />
                Revoke Access
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}