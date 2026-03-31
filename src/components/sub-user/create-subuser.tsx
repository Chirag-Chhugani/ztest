"use client";

import React, { useState } from "react";
import { UserPlus, Globe, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { createSubuser } from "@/lib/api";
import type { CreateSubuserPayload } from "@/lib/api";
import { useInvalidateSubusers } from "@/hooks/use-subusers";
import { cn } from "@/lib/utils";

type FormData = {
  username: string;
  email: string;
  description: string;
  // op_mask: string;
  region: string;
};

type CreateSubuserDialogProps = {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubuserCreated?: () => void;
  userPrefix: string;
};

const AVAILABLE_REGIONS = [
  { value: "idr01", label: "Indore" },
  // { value: "bom01", label: "Mumbai" },
];

const PERMISSION_OPTIONS = [
  { value: "read", label: "Read Only" },
  { value: "write", label: "Write Only" },
  { value: "read,write", label: "Read & Write" },
];

export function CreateSubuserDialog({
  userId,
  open,
  onOpenChange,
  onSubuserCreated,
  userPrefix,
}: CreateSubuserDialogProps) {
  const invalidateSubusers = useInvalidateSubusers();
  const [formData, setFormData] = useState<FormData>({
    username: "",
    email: "",
    description: "",
    // op_mask: "read,write",
    region: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fullName = formData.username.trim()
    ? `${userPrefix}${formData.username.trim()}`
    : "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validation
      if (!formData.username.trim()) {
        throw new Error("Username is required");
      }
      if (!formData.email.trim()) {
        throw new Error("Email is required");
      }
      if (!formData.region) {
        throw new Error("A region must be selected");
      }

      const payload: CreateSubuserPayload = {
        parent_KC_id: userId,
        username: fullName,
        email: formData.email.trim(),
        description: formData.description.trim() || undefined,
        op_mask: "read,write,delete",
        regions: [formData.region],
      };

      const result = await createSubuser(payload);

      // Check if we have credentials in the response
      if (result?.credentials?.accessKey && result?.credentials?.secretKey) {
        // Get region name for display
        const regionName = formData.region === "idr01" ? "Indore" : "Mumbai";

        // Auto-download credentials file
        const fileContent = `Service URL: https://${formData.region}.zata.ai\nAccess Key: ${result.credentials.accessKey}\nSecret Key: ${result.credentials.secretKey}\nRegion: ${regionName} (${formData.region})\nUser: ${result.subuser.username}\nEmail: ${result.subuser.email}`;

        const blob = new Blob([fileContent], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `zata-subuser-credentials-${result.subuser.username}-${formData.region}-${new Date()
          .toISOString()
          .slice(0, 19)
          .replace(/[:T]/g, "-")}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        toast.success(
          `Subuser ${result.subuser.username} created successfully. Credentials downloaded.`
        );
      } else {
        toast.success(`Subuser created successfully`);
      }

      // Invalidate the query to refetch subusers list
      invalidateSubusers(userId);

      // Call the callback to refetch in parent component
      if (onSubuserCreated) {
        onSubuserCreated();
      }

      // Close dialog
      onOpenChange(false);

      // Reset form
      setFormData({
        username: "",
        email: "",
        description: "",
        // op_mask: "read_write",
        region: "",
      });
    } catch (error) {
      const errorMsg =
        error instanceof Error ? error.message : "Failed to create subuser";
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="[&>button]:cursor-pointer sm:max-w-[600px] w-[95%] rounded-2xl p-4 sm:p-6 max-h-[90vh] overflow-auto">
        {/* Icon */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
            <UserPlus className="w-10 h-10 text-white" />
          </div>
        </div>

        {/* Header */}
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-semibold">
            Create Subuser
          </DialogTitle>
          <DialogDescription className="text-center text-gray-600">
            Add a new subuser with custom permissions and regional access.
          </DialogDescription>
        </DialogHeader>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm font-medium">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username Field */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">
              Username <span className="text-red-500">*</span>
            </Label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center rounded-lg border-2 border-gray-200 focus-within:border-blue-500 transition-all overflow-hidden">
              <div className="px-3 sm:px-4 py-2 bg-gray-50 text-sm text-gray-600 border-b sm:border-b-0 sm:border-r border-gray-200 font-medium">
                {userPrefix}
              </div>
              <Input
                className="border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 py-2.5 text-base flex-1"
                placeholder="username"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                required
                maxLength={64}
                disabled={isLoading}
              />
            </div>
            <span className="text-xs text-gray-500">
              1-64 characters: letters, numbers, dot, underscore, dash only
            </span>
          </div>

          {/* Email Field */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">
              Email <span className="text-red-500">*</span>
            </Label>
            <Input
              type="email"
              placeholder="user@example.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              required
              disabled={isLoading}
              className="h-10 rounded-lg border-2 focus:border-blue-500"
            />
          </div>

          {/* Permissions Field */}
          {/* <div className="space-y-2">
            <Label className="text-sm font-semibold">
              Permissions <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.op_mask}
              onValueChange={(value) =>
                setFormData({ ...formData, op_mask: value })
              }
              disabled={isLoading}
            >
              <SelectTrigger className="h-10 rounded-lg border-2 focus:border-blue-500">
                <SelectValue placeholder="Select permissions" />
              </SelectTrigger>
              <SelectContent>
                {PERMISSION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div> */}

          {/* Region Field */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold flex items-center gap-2">
              <Globe className="w-4 h-4" /> Region{" "}
              <span className="text-red-500">*</span>
            </Label>
            <Select
              value={formData.region}
              onValueChange={(value) =>
                setFormData({ ...formData, region: value })
              }
              disabled={isLoading}
            >
              <SelectTrigger className="h-10 rounded-lg border-2 focus:border-blue-500">
                <SelectValue placeholder="Select a region" />
              </SelectTrigger>
              <SelectContent>
                {AVAILABLE_REGIONS.map((region) => (
                  <SelectItem key={region.value} value={region.value}>
                    {region.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description Field */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Description</Label>
            <Textarea
              placeholder="Enter description (optional)"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              disabled={isLoading}
              className="rounded-lg border-2 focus:border-blue-500 min-h-[70px] resize-none"
            />
          </div>

          {/* Auto-download Note */}
          <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded">
            <div className="flex items-start gap-2">
              <Download className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <p className="text-sm text-blue-800">
                <span className="font-semibold">Note:</span> Your credentials file,
                which includes both access and secret keys, will be automatically
                downloaded. You will not be able to retrieve the secret key later
                if you lose this file.
              </p>
            </div>
          </div>

          {/* Footer Buttons */}
          <DialogFooter className="flex flex-col sm:flex-row justify-between gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                setError(null);
              }}
              disabled={isLoading}
              className="cursor-pointer flex-1 h-11 text-base font-semibold border-2 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isLoading ||
                !formData.username.trim() ||
                !formData.email.trim() ||
                !formData.region
              }
              className={cn(
                "cursor-pointer flex-1 h-11 text-base font-semibold text-white",
                isLoading ||
                  !formData.username.trim() ||
                  !formData.email.trim() ||
                  !formData.region
                  ? "bg-gray-300 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              )}
            >
              {isLoading ? (
                <>
                  <UserPlus className="mr-2 h-5 w-5 animate-pulse" />
                  Creating...
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 h-5 w-5" />
                  Create Subuser
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}