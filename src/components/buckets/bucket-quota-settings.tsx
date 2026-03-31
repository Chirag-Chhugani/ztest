"use client";

import { useState, useEffect } from "react";
import { HardDrive, Package, Loader2, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  useBucketSettings,
  formatQuotaSize,
  formatObjectCount,
} from "@/hooks/use-bucket-settings";

interface BucketQuotaSettingsProps {
  bucket: string;
  region: string;
}

export function BucketQuotaSettings({ bucket, region }: Readonly<BucketQuotaSettingsProps>) {
  const [isEditing, setIsEditing] = useState(false);
  const [quotaEnabled, setQuotaEnabled] = useState(false);
  const [quotaGB, setQuotaGB] = useState<string>("");
  const [maxObjects, setMaxObjects] = useState<string>("");

  const {
    quota,
    isLoading,
    error,
    sectionErrors,
    isUpdatingQuota,
    updateQuota
  } = useBucketSettings({ bucketName: bucket, region });

  // Sync form state with fetched data
  useEffect(() => {
    if (quota) {
      setQuotaEnabled(quota.enabled);
      setQuotaGB(quota.max_size_gb > 0 ? quota.max_size_gb.toString() : "");
      setMaxObjects(quota.max_objects > 0 ? quota.max_objects.toString() : "");
    }
  }, [quota]);

  const handleSave = async () => {
    try {
      const quotaValue = quotaEnabled && quotaGB ? Number.parseInt(quotaGB, 10) : -1;
      const objectsValue = quotaEnabled && maxObjects ? Number.parseInt(maxObjects, 10) : -1;

      if (quotaEnabled && quotaGB && Number.isNaN(quotaValue)) {
        toast.error("Invalid quota value");
        return;
      }

      await updateQuota({
        quotaGB: quotaValue,
        maxObjects: objectsValue,
      });

      toast.success(quotaEnabled ? "Quota updated successfully" : "Quota disabled");
      setIsEditing(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update quota");
    }
  };

  const handleCancel = () => {
    // Reset to original values
    if (quota) {
      setQuotaEnabled(quota.enabled);
      setQuotaGB(quota.max_size_gb > 0 ? quota.max_size_gb.toString() : "");
      setMaxObjects(quota.max_objects > 0 ? quota.max_objects.toString() : "");
    }
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8 border border-dashed border-border rounded-lg bg-muted/20">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-4 text-destructive text-sm bg-destructive/10 rounded-lg">
        Failed to load bucket quota settings
      </div>
    );
  }

  if (sectionErrors?.quota) {
    return (
      <div className="text-center py-4 text-destructive text-sm bg-destructive/10 rounded-lg">
        Unable to load quota settings. Please try again later.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h3 className="text-base font-medium text-foreground flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-muted-foreground" />
            Bucket Quota
          </h3>
          <p className="text-sm text-muted-foreground">
            {quota?.enabled
              ? `Current Limit: ${formatQuotaSize(quota.max_size_gb)}`
              : "No storage limit is currently set for this bucket."}
          </p>
        </div>
        {!isEditing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsEditing(true)}
            className="ml-4"
          >
            Configure
          </Button>
        )}
      </div>

      {!isEditing ? (
        // Display mode
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-4 p-4 border border-border bg-muted/20 rounded-lg">
            <div className="p-2 bg-background rounded-md border border-border/50 shadow-sm">
              <HardDrive className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Storage Limit</p>
              <p className="font-semibold text-foreground text-lg">
                {quota?.enabled
                  ? formatQuotaSize(quota.max_size_gb)
                  : "Unlimited"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 p-4 border border-border bg-muted/20 rounded-lg">
            <div className="p-2 bg-background rounded-md border border-border/50 shadow-sm">
              <Package className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Object Limit</p>
              <p className="font-semibold text-foreground text-lg">
                {quota?.enabled && quota.max_objects > 0
                  ? formatObjectCount(quota.max_objects)
                  : "Unlimited"}
              </p>
            </div>
          </div>
        </div>
      ) : (
        // Edit mode
        <div className="space-y-6 border border-border rounded-lg p-4 bg-muted/10">
          {/* Enable/Disable toggle */}
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="quota-toggle" className="font-medium text-foreground">
                Enable Quota
              </Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Set storage and object limits for this bucket
              </p>
            </div>
            <Switch
              id="quota-toggle"
              checked={quotaEnabled}
              onCheckedChange={setQuotaEnabled}
            />
          </div>

          {quotaEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Storage limit */}
              <div className="space-y-2">
                <Label htmlFor="quota-size" className="text-xs font-medium uppercase text-muted-foreground">Storage Limit (GB)</Label>
                <Input
                  id="quota-size"
                  type="number"
                  min="1"
                  placeholder="e.g., 100"
                  value={quotaGB}
                  onChange={(e) => setQuotaGB(e.target.value)}
                  className="bg-background"
                />
                <p className="text-[10px] text-muted-foreground">
                  Leave empty for unlimited storage
                </p>
              </div>

              {/* Object limit */}
              <div className="space-y-2">
                <Label htmlFor="quota-objects" className="text-xs font-medium uppercase text-muted-foreground">Object Limit</Label>
                <Input
                  id="quota-objects"
                  type="number"
                  min="1"
                  placeholder="e.g., 10000"
                  value={maxObjects}
                  onChange={(e) => setMaxObjects(e.target.value)}
                  className="bg-background"
                />
                <p className="text-[10px] text-muted-foreground">
                  Leave empty for unlimited objects
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              variant="ghost"
              onClick={handleCancel}
              disabled={isUpdatingQuota}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={isUpdatingQuota}
            >
              {isUpdatingQuota ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default BucketQuotaSettings;
