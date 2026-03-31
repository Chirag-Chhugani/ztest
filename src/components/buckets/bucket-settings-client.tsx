"use client";

import { Database, Shield, BarChart3, HardDrive, Package, Calendar, Clock, Tag, GitBranch, ChevronDown, Info, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

import {
    useBucketSettings,
    type BucketVersioningState
} from "@/hooks/use-bucket-settings";
import PublicAccessToggle from "./public-access-toggle";
import BucketQuotaSettings from "./bucket-quota-settings";

// Shadcn components
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardAction } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// ============ TYPE DEFINITIONS ============

interface BucketSettingsClientProps {
    region: string;
    bucketName: string;
}

// ============ HELPERS ============

/**
 * Maps region codes to human-readable names
 */
const getRegionDisplayName = (regionCode: string): string => {
    const regionMap: Record<string, string> = {
        'idr01': 'Indore',
        // Add more region mappings as needed
    };

    return regionMap[regionCode] || regionCode;
};

// ============ SUB-COMPONENTS ============

interface CollapsibleCardProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    isCollapsed: boolean;
    onToggle: () => void;
    children: React.ReactNode;
    color?: "default" | "blue" | "violet" | "amber" | "emerald" | "rose";
}

function CollapsibleCard({ icon, title, description, isCollapsed, onToggle, children, color = "default" }: Readonly<CollapsibleCardProps>) {
    const colorStyles = {
        default: "bg-background border-border/50 text-foreground",
        blue: "bg-blue-100 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 border-blue-200 dark:border-blue-800",
        violet: "bg-violet-100 text-violet-600 dark:bg-violet-900/20 dark:text-violet-400 border-violet-200 dark:border-violet-800",
        amber: "bg-amber-100 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 border-amber-200 dark:border-amber-800",
        emerald: "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
        rose: "bg-rose-100 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 border-rose-200 dark:border-rose-800",
    };

    return (
        <Card className="overflow-hidden py-0">
            <CardHeader
                className="py-4 border-b border-border/50 bg-muted/30 cursor-pointer transition-colors hover:bg-muted/50"
                onClick={onToggle}
            >
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-5">
                        <div className={cn("h-10 w-10 rounded-lg border flex items-center justify-center shadow-sm transition-colors", colorStyles[color])}>
                            {icon}
                        </div>
                        <div>
                            <CardTitle className="text-lg font-medium text-foreground">
                                {title}
                            </CardTitle>
                            <CardDescription className="text-muted-foreground">
                                {description}
                            </CardDescription>
                        </div>
                    </div>
                    <CardAction>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={onToggle}
                            className="text-muted-foreground hover:text-foreground"
                            aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                        >
                            <ChevronDown
                                className={cn(
                                    "h-5 w-5 transition-transform duration-200",
                                    isCollapsed && "-rotate-90"
                                )}
                            />
                        </Button>
                    </CardAction>
                </div>
            </CardHeader>

            {!isCollapsed && (
                <CardContent className="p-6 pt-0">
                    {children}
                </CardContent>
            )}
        </Card>
    );
}

interface InfoFieldProps {
    icon: React.ReactNode;
    label: string;
    value: React.ReactNode;
    isLoading?: boolean;
    color?: "default" | "blue" | "indigo" | "violet" | "amber" | "emerald" | "rose" | "orange";
}

function InfoField({ icon, label, value, isLoading = false, color = "default" }: Readonly<InfoFieldProps>) {
    const colorStyles = {
        default: "text-primary/70",
        indigo: "text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/10",
        violet: "text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-900/10",
        amber: "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/10",
        blue: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/10",
        emerald: "text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/10",
        rose: "text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/10",
        orange: "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-900/10",
    };

    return (
        <div className="group">
            <Label className="text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2">
                <div className={cn("flex items-center justify-center w-6 h-6 rounded-md transition-colors", color === "default" ? "" : colorStyles[color])}>
                    {icon}
                </div>
                {label}
            </Label>

            {isLoading ? (
                <Skeleton className="h-11 w-full rounded-lg" />
            ) : (
                <div className="border border-input bg-background/50 rounded-lg h-11 flex items-center px-4 text-sm font-medium text-foreground transition-all duration-200 group-hover:border-primary/50 group-hover:bg-accent/5">
                    <span className="truncate">{value}</span>
                </div>
            )}
        </div>
    );
}

// ============ COMPONENT ============

export default function BucketSettingsClient({
    region,
    bucketName,
}: Readonly<BucketSettingsClientProps>) {

    // Collapsible state for each card
    const [isBasicInfoCollapsed, setIsBasicInfoCollapsed] = useState(false);
    const [isVersioningCollapsed, setIsVersioningCollapsed] = useState(false);
    const [isSecurityCollapsed, setIsSecurityCollapsed] = useState(false);
    const [isStorageCollapsed, setIsStorageCollapsed] = useState(false);

    const {
        stats,
        isLoading,
        error,
        sectionErrors,
        isUpdatingVersioning,
        updateVersioning,
        refetch: refetchSettings,
    } = useBucketSettings({
        bucketName,
        region,
    });

    // -----------------------------
    // Versioning toggle
    // -----------------------------
    const currentState: BucketVersioningState =
        stats?.versioning === "Enabled" ? "Enabled" : "Suspended";
    const isVersioningEnabled = currentState === "Enabled";

    const handleToggle = async () => {
        if (!stats) return;

        const newState: BucketVersioningState = isVersioningEnabled
            ? "Suspended"
            : "Enabled";

        try {
            toast.loading("Updating Versioning...");
            await updateVersioning(newState);
            toast.dismiss();
            toast.success(
                `Versioning ${newState === "Enabled" ? "Enabled" : "Turned Off"} Successfully`
            );
            await refetchSettings();
        } catch (error) {
            toast.dismiss();
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : "Failed to update versioning";
            toast.error(errorMessage);
        }
    };

    // Helper functions for versioning state styling
    const getVersioningVariant = (): 'default' | 'secondary' | 'outline' => {
        const versioningStatus = stats?.versioning;
        if (versioningStatus === 'Enabled') return 'default';
        if (versioningStatus === 'Turned Off') return 'secondary';
        return 'outline';
    };

    const getVersioningBadgeText = () => {
        const versioningStatus = stats?.versioning;
        if (versioningStatus === 'Enabled') return 'Active';
        if (versioningStatus === 'Turned Off') return 'Suspended';
        return 'Never Enabled';
    };

    const getVersioningDescription = () => {
        const versioningStatus = stats?.versioning;
        if (versioningStatus === 'Enabled') {
            return 'Multiple versions of objects are being stored';
        }
        if (versioningStatus === 'Turned Off') {
            return 'New versions are not created, existing versions are retained';
        }
        return 'Versioning has never been enabled for this bucket';
    };

    const getVersioningStatusStyles = () => {
        const versioningStatus = stats?.versioning;
        if (versioningStatus === 'Enabled') {
            return {
                container: 'bg-green-50/50 border-green-200 dark:bg-green-950/20 dark:border-green-900',
                icon: 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400',
                title: 'text-green-900 dark:text-green-100',
                description: 'text-green-700 dark:text-green-300',
            };
        }
        if (versioningStatus === 'Turned Off') {
            return {
                container: 'bg-amber-50/50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900',
                icon: 'bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400',
                title: 'text-amber-900 dark:text-amber-100',
                description: 'text-amber-700 dark:text-amber-300',
            };
        }
        return {
            container: 'bg-muted/30 border-border',
            icon: 'bg-muted text-muted-foreground',
            title: 'text-foreground',
            description: 'text-muted-foreground',
        };
    };

    const versioningStyles = getVersioningStatusStyles();

    return (
        <div className='flex flex-col gap-5 pb-20'>
            {/* Total-failure error banner */}
            {error && (
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                        Failed to load bucket settings: {error.message}
                    </AlertDescription>
                </Alert>
            )}

            {/* Basic Information Card */}
            <CollapsibleCard
                icon={<Database className='h-5 w-5' />}
                title="Basic Information"
                description="Essential bucket properties and metadata"
                isCollapsed={isBasicInfoCollapsed}
                onToggle={() => setIsBasicInfoCollapsed(!isBasicInfoCollapsed)}
                color="blue"
            >
                {sectionErrors?.stats ? (
                    <Alert variant="destructive" className="bg-destructive/10">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription className="text-sm">
                            Unable to load bucket information. Please try again later.
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                        <InfoField
                            icon={<Package className='h-4 w-4' />}
                            label="Bucket Name"
                            value={stats?.bucketname ?? bucketName}
                            isLoading={isLoading}
                            color="blue"
                        />

                        <InfoField
                            icon={
                                <svg className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z' />
                                </svg>
                            }
                            label="Region"
                            value={getRegionDisplayName(region)}
                            isLoading={isLoading}
                            color="indigo"
                        />

                        <InfoField
                            icon={<HardDrive className='h-4 w-4' />}
                            label="Current Size"
                            value={stats?.["current-size"] ?? "0 B"}
                            isLoading={isLoading}
                            color="emerald"
                        />

                        <InfoField
                            icon={
                                <svg className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' />
                                </svg>
                            }
                            label="Total Objects"
                            value={stats?.["total-objects"]?.toLocaleString() ?? "0"}
                            isLoading={isLoading}
                            color="violet"
                        />

                        <InfoField
                            icon={<Calendar className='h-4 w-4' />}
                            label="Created On"
                            value={
                                stats?.["created-on"]
                                    ? new Date(stats["created-on"]).toLocaleString()
                                    : "N/A"
                            }
                            isLoading={isLoading}
                            color="amber"
                        />

                        <InfoField
                            icon={<Clock className='h-4 w-4' />}
                            label="Last Modified"
                            value={
                                stats?.["modified-on"]
                                    ? new Date(stats["modified-on"]).toLocaleString()
                                    : "N/A"
                            }
                            isLoading={isLoading}
                            color="orange"
                        />

                        {/* Tags */}
                        {stats?.tags && Object.keys(stats.tags).length > 0 && (
                            <div className='group md:col-span-2'>
                                <Label className='text-sm font-medium text-muted-foreground mb-2 flex items-center gap-2'>
                                    <div className="flex items-center justify-center w-6 h-6 rounded-md bg-rose-50 dark:bg-rose-900/10 text-rose-600 dark:text-rose-400">
                                        <Tag className='h-4 w-4' />
                                    </div>
                                    Tags
                                </Label>

                                {isLoading ? (
                                    <Skeleton className='h-auto min-h-14 w-full rounded-lg' />
                                ) : (
                                    <div className='border border-input bg-background/50 rounded-lg p-4 transition-all duration-200 hover:border-primary/50 hover:bg-accent/5'>
                                        <div className='flex flex-wrap gap-2'>
                                            {Object.entries(stats.tags).map(([key, value]) => (
                                                <Badge
                                                    key={key}
                                                    variant="outline"
                                                    className="px-3 py-1.5 bg-background border-input text-foreground hover:bg-accent hover:text-accent-foreground"
                                                >
                                                    <span className='text-muted-foreground font-normal'>{key}:</span>
                                                    <span className='ml-1 font-medium'>{value}</span>
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </CollapsibleCard>

            {/* Versioning Management Card */}
            <CollapsibleCard
                icon={<GitBranch className='h-5 w-5' />}
                title="Versioning Management"
                description="Control object versioning and version retention"
                isCollapsed={isVersioningCollapsed}
                onToggle={() => setIsVersioningCollapsed(!isVersioningCollapsed)}
                color="violet"
            >
                {isLoading ? (
                    <Skeleton className='h-32 w-full rounded-lg' />
                ) : (
                    <div className='space-y-4'>
                        {/* Current Status Banner */}
                        <div className={cn("p-4 rounded-lg border", versioningStyles.container)}>
                            <div className='flex items-center gap-3'>
                                <div className={cn("h-10 w-10 rounded-lg flex items-center justify-center shrink-0", versioningStyles.icon)}>
                                    <GitBranch className="h-5 w-5" />
                                </div>
                                <div className='flex-1'>
                                    <div className='flex items-center gap-2'>
                                        <h3 className={cn("text-sm font-semibold", versioningStyles.title)}>
                                            {stats?.versioning || 'Disabled'}
                                        </h3>
                                        <Badge variant={getVersioningVariant()}>
                                            {getVersioningBadgeText()}
                                        </Badge>
                                    </div>
                                    <p className={cn("text-xs mt-1", versioningStyles.description)}>
                                        {getVersioningDescription()}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Control Section */}
                        <div className='border border-input rounded-lg p-4 bg-background/50'>
                            <div className='flex items-center justify-between gap-4'>
                                <div className='flex-1'>
                                    <Label className='text-sm font-medium text-foreground'>
                                        Version Control
                                    </Label>
                                    <p className='text-xs text-muted-foreground mt-1'>
                                        {isVersioningEnabled
                                            ? 'Objects are being versioned. Turn off to suspend new versions.'
                                            : 'Enable versioning to keep multiple variants of objects.'}
                                    </p>
                                </div>
                                <div className='flex items-center gap-3'>
                                    <Switch
                                        checked={isVersioningEnabled}
                                        onCheckedChange={handleToggle}
                                        disabled={isUpdatingVersioning}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Information Box */}
                        <Alert className="bg-blue-50/50 border-blue-200">
                            <Info className="h-4 w-4 text-blue-600" />
                            <AlertDescription className="text-blue-800 text-xs">
                                <strong>Note:</strong> Once enabled, versioning cannot be completely disabled, only turned off.
                                <br />Turned off versioning stops creating new versions but keeps existing ones.
                            </AlertDescription>
                        </Alert>
                    </div>
                )}
            </CollapsibleCard>

            {/* Security Settings Card */}
            <CollapsibleCard
                icon={<Shield className='h-5 w-5' />}
                title="Security & Access"
                description="Manage public access and permissions"
                isCollapsed={isSecurityCollapsed}
                onToggle={() => setIsSecurityCollapsed(!isSecurityCollapsed)}
                color="amber"
            >
                <PublicAccessToggle
                    bucket={bucketName}
                    region={region}
                />
            </CollapsibleCard>

            {/* Storage Management Card */}
            <CollapsibleCard
                icon={<BarChart3 className='h-5 w-5' />}
                title="Storage Management"
                description="Configure storage quotas and limits"
                isCollapsed={isStorageCollapsed}
                onToggle={() => setIsStorageCollapsed(!isStorageCollapsed)}
                color="emerald"
            >
                <BucketQuotaSettings
                    bucket={bucketName}
                    region={region}
                />
            </CollapsibleCard>
        </div>
    );
}