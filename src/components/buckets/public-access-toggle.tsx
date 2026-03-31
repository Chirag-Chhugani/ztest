"use client";

import { useState } from "react";
import { Globe, Lock, Copy, Check, ExternalLink, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useBucketSettings, getPublicObjectUrl } from "@/hooks/use-bucket-settings";

interface PublicAccessToggleProps {
  bucket: string;
  region: string;
}

export function PublicAccessToggle({ bucket, region }: Readonly<PublicAccessToggleProps>) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [copied, setCopied] = useState(false);

  const { 
    publicAccess, 
    isLoading, 
    error,
    isUpdatingPublic,
    enablePublicAccess,
    disablePublicAccess 
  } = useBucketSettings({ bucketName: bucket, region });

  const isPublic = publicAccess?.is_public ?? false;

  const handleToggle = () => {
    if (isPublic) {
      // Disable public access directly
      handleDisable();
    } else {
      // Show confirmation before enabling
      setShowConfirmDialog(true);
    }
  };

  const handleEnable = async () => {
    try {
      await enablePublicAccess({
        bucket_region: region,
      });
      toast.success("Public access enabled");
      setShowConfirmDialog(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to enable public access");
    }
  };

  const handleDisable = async () => {
    try {
      await disablePublicAccess({
        bucket_region: region,
      });
      toast.success("Public access disabled");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to disable public access");
    }
  };

  const copyUrl = async () => {
    const url = getPublicObjectUrl(bucket, region);
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("URL copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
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
            Failed to load public access status
        </div>
    );
  }

  return (
    <div className="space-y-6">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {isPublic ? (
                <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 dark:bg-green-900/30 dark:text-green-400">
                    <Globe className="h-5 w-5" />
                </div>
              ) : (
                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                    <Lock className="h-5 w-5" />
                </div>
              )}
              <div>
                <h3 className="text-base font-medium text-foreground">Public Access</h3>
                <p className="text-sm text-muted-foreground">
                  {isPublic
                    ? "Anyone with the link can access this bucket"
                    : "Only authorized users can access this bucket"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="public-toggle" className="sr-only">
                Public Access
              </Label>
              <Switch
                id="public-toggle"
                checked={isPublic}
                onCheckedChange={handleToggle}
                disabled={isUpdatingPublic}
              />
            </div>
       </div>

        {isPublic && (
          <div className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Public Warning */}
            <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-900 rounded-lg flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-yellow-600 dark:text-yellow-500 mt-0.5 shrink-0" />
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                <strong>Warning:</strong> This bucket is publicly accessible. Anyone with the URL can view and download files.
              </p>
            </div>

            {/* Public URL */}
            <div className="space-y-2">
              <Label className="text-xs font-medium uppercase text-muted-foreground">Public URL</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={getPublicObjectUrl(bucket, region)}
                  className="font-mono text-sm bg-background"
                />
                <Button variant="outline" size="icon" onClick={copyUrl} className="shrink-0 bg-background hover:bg-muted">
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-muted-foreground" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => window.open(getPublicObjectUrl(bucket, region), "_blank")}
                  className="shrink-0 bg-background hover:bg-muted"
                >
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground font-mono bg-muted/30 p-2 rounded border border-border/50">
                {getPublicObjectUrl(bucket, region, "<object-key>")}
              </p>
            </div>
          </div>
        )}

      {/* Enable Public Access Confirmation */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-yellow-600 dark:text-yellow-500">
              <AlertTriangle className="h-5 w-5" />
              Enable Public Access?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  Making this bucket public means <strong>anyone on the internet</strong> can:
                </p>
                <ul className="list-disc list-inside text-sm space-y-1 mt-2 marker:text-muted-foreground">
                  <li>View and list all files in this bucket</li>
                  <li>Download any file without authentication</li>
                  <li>Access files using the public URL</li>
                </ul>
                <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-md border border-yellow-100 dark:border-yellow-900/50">
                    <p className="text-yellow-700 dark:text-yellow-400 font-medium text-xs">
                    ⚠️ Verify that this bucket does not contain PII or sensitive data before proceeding.
                    </p>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleEnable}
              className="bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              {isUpdatingPublic ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Enabling...
                </>
              ) : (
                "Yes, Make Public"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default PublicAccessToggle;
