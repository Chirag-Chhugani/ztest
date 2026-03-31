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
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { rotateUserKey, type UserKey } from "@/lib/api";

// ============ TYPE DEFINITIONS ============

interface RotateAccessKeyProps {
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
        "Failed to rotate access key"
      );
    } catch {
      return error.message || "Failed to rotate access key";
    }
  }

  // Check if it's an object with error/message properties
  if (isErrorWithMessage(error)) {
    return error.error || error.message || "Failed to rotate access key";
  }

  // Fallback
  return "Failed to rotate access key";
}

function getRegionName(region: string): string {
  const regionMap: Record<string, string> = {
    idr01: "Indore",
    bom01: "Bombay",
  };
  return regionMap[region] || region;
}

function generateKeyFileName(region: string): string {
  const timestamp = new Date()
    .toISOString()
    .slice(0, 19)
    .replace(/[:T]/g, "-");
  return `zata-rotated-key-${region}-${timestamp}.txt`;
}

// ============ COMPONENT ============

export default function RotateAccessKey({
  open,
  onOpenChange,
  keyData,
  onSuccess,
}: RotateAccessKeyProps) {
  const [isRotating, setIsRotating] = useState(false);


  const handleRotate = useCallback(async () => {
    if (!keyData) return;

    setIsRotating(true);

    try {
      const res = await rotateUserKey(keyData.owner_id, keyData.id);

      // ✅ Updated to use 'credentials' instead of 'ceph'
      if (!res?.credentials?.accessKey || !res?.credentials?.secretKey) {
        throw new Error("Invalid response: Missing access key or secret key");
      }

      const regionName = getRegionName(res.region);
      const userName =
        keyData.owner_type === "parent"
          ? "Root User"
          : keyData.owner_username || "Sub User";

      // Auto-download new key file
      const fileContent = `Service URL: https://${res.region}.zata.ai
Access Key: ${res.credentials.accessKey}
Secret Key: ${res.credentials.secretKey}
Region: ${regionName} (${res.region})
User: ${userName}`;

      const blob = new Blob([fileContent], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = generateKeyFileName(res.region);

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Access key '${keyData.access_key}' rotated successfully.`);
      // ✅ Call onSuccess first to refetch the list
      onSuccess();
      // Small delay to ensure the list refetches before modal closes
      setTimeout(() => {
        onOpenChange(false);
      }, 100);
    } catch (error) {
      console.error("Rotation error:", error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);

      // ✅ Auto-close modal if the key is inactive
      if (errorMessage.includes("Cannot rotate inactive key") ||
        errorMessage.includes("Activate first")) {
        setTimeout(() => {
          onOpenChange(false);
        }, 500);
      }

    } finally {
      setIsRotating(false);
    }
  }, [keyData, onSuccess, onOpenChange]);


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
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg">
            <RefreshCw className="w-10 h-10 text-white" />
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
            Rotate Access Key
          </DialogTitle>
          <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
            Are you sure you want to rotate{" "}
            <span className="font-semibold text-gray-900 break-all">
              &ldquo;{keyData.access_key}&rdquo;
            </span>
            ?
          </DialogDescription>
        </DialogHeader>

        {/* Warning Box */}
        <div className="mx-1 mt-2 p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
          <p className="text-amber-800 font-semibold text-sm flex items-center gap-2">
            ⚠️ Please read before proceeding
          </p>
          <ul className="text-amber-700 text-xs sm:text-sm space-y-1.5 list-disc pl-5">
            <li>The current access key and secret key will be <strong>permanently invalidated</strong>.</li>
            <li>Any applications or services using this key will <strong>stop working immediately</strong>.</li>
            <li>A new key file will be automatically downloaded — update your applications with the new credentials.</li>
          </ul>
        </div>

        {/* Footer Buttons */}
        <DialogFooter className="mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isRotating}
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
            onClick={handleRotate}
            disabled={isRotating}
            className="cursor-pointer
              flex-1 h-11 sm:h-12 
              rounded-xl text-base font-semibold 
              bg-blue-600 hover:bg-blue-700 text-white 
              transition-all duration-200
            "
          >
            {isRotating ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Rotating...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-5 w-5" />
                Rotate Key
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}