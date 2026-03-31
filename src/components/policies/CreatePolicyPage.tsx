"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    Loader2,
    Sparkles,
    Shield,
    Database,
    Users,
    ClipboardList,
    FileCheck,
    FolderPlus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { BucketSelector } from "./policy-builder/BucketSelector";
import { GranteeSelector } from "./policy-builder/GranteeSelector";
import { ActionSelector } from "./policy-builder/ActionSelector";

import { useBuckets } from "@/hooks/use-buckets";
import { useSubusers } from "@/hooks/use-subusers";
import { useCreateAccessPolicy } from "@/hooks/use-access-policies";
import { createFolder, getObjects } from "@/lib/api";
import { PERMISSION_PRESETS } from "@/lib/policy-presets";

import type { CreateAccessRulePayload } from "@/types/access";

interface CreatePolicyPageProps {
    userId: string;
}

const STEPS = [
    {
        id: 1,
        title: "Bucket and scope",
        description: "Choose where to apply this access policy.",
        icon: Database,
        color: "bg-blue-500",
        lightColor: "bg-blue-50 dark:bg-blue-950/50",
        textColor: "text-blue-600 dark:text-blue-400",
    },
    {
        id: 2,
        title: "Grantee",
        description: "Choose who should get access.",
        icon: Users,
        color: "bg-indigo-500",
        lightColor: "bg-indigo-50 dark:bg-indigo-950/50",
        textColor: "text-indigo-600 dark:text-indigo-400",
    },
    {
        id: 3,
        title: "Permissions",
        description: "Choose what actions are allowed.",
        icon: Shield,
        color: "bg-violet-500",
        lightColor: "bg-violet-50 dark:bg-violet-950/50",
        textColor: "text-violet-600 dark:text-violet-400",
    },
    {
        id: 4,
        title: "Review",
        description: "Confirm details and create the policy.",
        icon: FileCheck,
        color: "bg-emerald-500",
        lightColor: "bg-emerald-50 dark:bg-emerald-950/50",
        textColor: "text-emerald-600 dark:text-emerald-400",
    },
];

function inferPermissionPreset(actions: string[]) {
    const normalized = [...actions].sort();
    for (const [key, preset] of Object.entries(PERMISSION_PRESETS)) {
        const presetActions = [...preset.actions].sort();
        if (
            normalized.length === presetActions.length &&
            normalized.every((value, index) => value === presetActions[index])
        ) {
            return key;
        }
    }
    return "custom";
}

function regionLabel(region: string) {
    const regionMap: Record<string, string> = {
        idr01: "Indore",
        // bom01: "Mumbai",
    };
    return regionMap[region] || region;
}

export default function CreatePolicyPage({
    userId,
}: Readonly<CreatePolicyPageProps>) {
    const router = useRouter();
    const createMutation = useCreateAccessPolicy();

    const [currentStep, setCurrentStep] = useState(1);

    const [selectedBucket, setSelectedBucket] = useState("");
    const [selectedRegion, setSelectedRegion] = useState("");
    const [scopeType, setScopeType] = useState<"bucket" | "prefix">("bucket");
    const [resources, setResources] = useState<string[]>([]);

    const [granteeType, setGranteeType] = useState<"public" | "subuser">(
        "public"
    );
    const [selectedSubuserId, setSelectedSubuserId] = useState("");
    const [selectedSubuserName, setSelectedSubuserName] = useState("");

    const [selectedActions, setSelectedActions] = useState<string[]>([]);
    const [effect, setEffect] = useState<"Allow" | "Deny">("Allow");
    const [policyName, setPolicyName] = useState("");
    const [confirmState, setConfirmState] = useState<{
        open: boolean;
        title: string;
        description: string;
        confirmText?: string;
        highlightedPaths?: string[];
    }>({
        open: false,
        title: "",
        description: "",
        confirmText: "Create",
        highlightedPaths: [],
    });
    const confirmResolver = useRef<((value: boolean) => void) | null>(null);
    const [currentPath, setCurrentPath] = useState("");
    const [isNavigating, setIsNavigating] = useState(false);

    const { data: bucketsData, isLoading: bucketsLoading } = useBuckets(
        userId,
        ["idr01"]
    );
    const { data: subusersData, isLoading: subusersLoading } = useSubusers({
        userId,
        enabled: currentStep >= 2 && granteeType === "subuser",
    });

    const buckets = useMemo(() => {
        if (!bucketsData) return [];
        return bucketsData.map(b => ({
            name: b.name,
            region: b.region || "idr01",
        }));
    }, [bucketsData]);

    const subusers = useMemo(() => {
        if (!subusersData?.subusers) return [];
        return subusersData.subusers.map(s => ({
            KC_id: s.KC_id,
            subuser_name: s.username,
            status: s.status,
        }));
    }, [subusersData]);

    const handleBucketChange = (bucket: string, region: string) => {
        setSelectedBucket(bucket);
        setSelectedRegion(region);
    };

    const handleSubuserChange = (id: string, name: string) => {
        setSelectedSubuserId(id);
        setSelectedSubuserName(name);
    };

    const handleActionChange = (actions: string[]) => {
        setSelectedActions(actions);
    };

    const askForConfirmation = (
        title: string,
        description: string,
        confirmText = "Create",
        highlightedPaths: string[] = []
    ) =>
        new Promise<boolean>(resolve => {
            confirmResolver.current = resolve;
            setConfirmState({
                open: true,
                title,
                description,
                confirmText,
                highlightedPaths,
            });
        });

    const resolveConfirmation = (value: boolean) => {
        setConfirmState(prev => ({ ...prev, open: false }));
        if (confirmResolver.current) {
            confirmResolver.current(value);
            confirmResolver.current = null;
        }
    };

    const checkAndCreateFolderIfMissing = async (path: string) => {
        if (!selectedBucket || !selectedRegion) {
            toast.error("Select bucket and region first");
            return false;
        }

        try {
            const listResult = await getObjects(
                userId,
                selectedRegion,
                selectedBucket,
                path,
                1
            );
            const hasAnyItem =
                Array.isArray(listResult.items) && listResult.items.length > 0;
            if (hasAnyItem) return true;

            const shouldCreate = await askForConfirmation(
                "Create Folder?",
                `The folder "${path}" does not exist in this bucket. Create it first, before adding the new policy.`,
                "Create Folder",
                [path]
            );
            if (!shouldCreate) return false;

            await createFolder(userId, selectedRegion, selectedBucket, path);
            toast.success(`Folder "${path}" created`);
            return true;
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : "Failed to check folder existence";
            toast.error(message);
            return false;
        }
    };

    const canProceed = useMemo(() => {
        switch (currentStep) {
            case 1:
                return selectedBucket && selectedRegion;
            case 2:
                return granteeType === "public" || selectedSubuserId;
            case 3:
                return selectedActions.length > 0;
            case 4:
                return true;
            default:
                return false;
        }
    }, [
        currentStep,
        selectedBucket,
        selectedRegion,
        granteeType,
        selectedSubuserId,
        selectedActions,
    ]);

    const normalizePath = (raw: string) => {
        const trimmed = raw.trim();
        return !trimmed.endsWith("/") && !trimmed.includes(".")
            ? trimmed + "/"
            : trimmed;
    };

    // ── Called by both the Add button and the Next button ─────────────────
    const handleAddPath = async () => {
        if (!currentPath.trim()) return;
        const pathToAdd = normalizePath(currentPath);

        if (resources.includes(pathToAdd)) {
            toast.error("Path already added");
            return;
        }

        const canAdd = await checkAndCreateFolderIfMissing(pathToAdd);
        if (!canAdd) return;

        setResources(prev => [...prev, pathToAdd]);
        setCurrentPath("");
    };

    // ── Next: if there's a pending path, run the same flow first ──────────
    const handleNext = async () => {
        if (isNavigating) return;
        setIsNavigating(true);
        try {
            if (
                currentStep === 1 &&
                scopeType === "prefix" &&
                currentPath.trim()
            ) {
                const pathToAdd = normalizePath(currentPath);
                if (!resources.includes(pathToAdd)) {
                    const canAdd =
                        await checkAndCreateFolderIfMissing(pathToAdd);
                    if (!canAdd) return; // user hit Cancel in dialog → stay on step 1
                    setResources(prev => [...prev, pathToAdd]);
                }
                setCurrentPath("");
            }
            setCurrentStep(prev => Math.min(prev + 1, STEPS.length));
        } finally {
            setIsNavigating(false);
        }
    };

    const handlePrevious = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const ensurePrefixFolders = async () => {
        if (scopeType !== "prefix" || resources.length === 0) return true;

        const missingFolders: string[] = [];

        for (const rawPrefix of resources) {
            const prefix = rawPrefix.trim();
            if (!prefix) continue;

            const listResult = await getObjects(
                userId,
                selectedRegion,
                selectedBucket,
                prefix,
                1
            );
            const hasAnyItem =
                Array.isArray(listResult.items) && listResult.items.length > 0;
            if (!hasAnyItem) {
                missingFolders.push(prefix);
            }
        }

        if (missingFolders.length === 0) return true;

        const shouldCreate = await askForConfirmation(
            "Create Missing Folders?",
            "These folders do not exist yet. Create them now?",
            "Create Folders",
            missingFolders
        );

        if (!shouldCreate) {
            return false;
        }

        for (const folderPath of missingFolders) {
            await createFolder(
                userId,
                selectedRegion,
                selectedBucket,
                folderPath
            );
        }

        return true;
    };

    const handleCreate = async () => {
        try {
            const foldersReady = await ensurePrefixFolders();
            if (!foldersReady) return;

            const payload: CreateAccessRulePayload = {
                bucket_name: selectedBucket,
                bucket_region: selectedRegion,
                grantee_type: granteeType,
                grantee_id:
                    granteeType === "subuser" ? selectedSubuserId : undefined,
                grantee_display_name:
                    granteeType === "subuser"
                        ? selectedSubuserName
                        : "Anyone (Public)",
                effect,
                permission_preset: inferPermissionPreset(selectedActions),
                actions: selectedActions,
                scope_type: scopeType,
                resources: scopeType === "prefix" ? resources : undefined,
                notes: policyName.trim() || undefined,
            };

            await createMutation.mutateAsync(payload);
            router.push("/policies");
        } catch (error) {
            console.error("Failed to create policy:", error);
        }
    };

    const summary = {
        bucket: selectedBucket,
        region: regionLabel(selectedRegion),
        grantee:
            granteeType === "public" ? "Public (Anyone)" : selectedSubuserName,
        effect,
    };

    const currentStepData = STEPS[currentStep - 1];
    const StepIcon = currentStepData.icon;

    return (
        <div className="">
            <div className='container mx-auto max-w-5xl'>
                {/* ── Header ──────────────────────────────────────────────────────── */}

                <div className='mb-6 sm:p-5'>
                    <div className='flex items-start gap-4'>
                        <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => router.push("/policies")}
                            className='rounded-full hover:bg-accent cursor-pointer mt-1 flex-shrink-0'
                        >
                            <ArrowLeft className='w-7 h-7 cursor-pointer' />
                        </Button>

                        <div className='min-w-0 w-full mt-1'>
                            {/* Title row */}
                            <div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
                                <h1 className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E]'>
                                    Create access policy
                                </h1>

                                <div
                                    className='inline-flex items-center gap-2 rounded-full 
                                        bg-blue-50 text-blue-700 border border-blue-200 
                                        px-3 py-1 text-xs font-medium whitespace-nowrap'
                                >
                                    <Sparkles className='h-3.5 w-3.5 text-blue-600 shrink-0' />
                                    Policy Setup
                                </div>
                            </div>

                            {/* Subtitle */}
                            <p className='text-sm sm:text-base text-gray-600 mt-1'>
                                Step {currentStep} of {STEPS.length}:{" "}
                                {currentStepData.title}
                            </p>
                        </div>
                    </div>
                </div>

                {/* ── Step indicator ──────────────────────────────────────────────── */}
                <div className='mb-8 px-2'>
                    <div className='flex items-center justify-center gap-2'>
                        {STEPS.map((step, idx) => {
                            const Icon = step.icon;
                            const isDone = step.id < currentStep;
                            const isCurrent = step.id === currentStep;
                            return (
                                <React.Fragment key={step.id}>
                                    <div className='flex flex-col items-center gap-2'>
                                        <button
                                            onClick={() =>
                                                isDone &&
                                                setCurrentStep(step.id)
                                            }
                                            disabled={!isDone}
                                            className={cn(
                                                "h-12 w-12 rounded-full flex items-center justify-center font-semibold text-base transition-all border-2",
                                                isCurrent
                                                    ? `${step.color} text-white border-transparent shadow-md`
                                                    : isDone
                                                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 border-emerald-300 dark:border-emerald-700 cursor-pointer hover:bg-emerald-100"
                                                      : "bg-muted text-muted-foreground border-transparent"
                                            )}
                                        >
                                            {isDone ? (
                                                <Check className='w-5 h-5' />
                                            ) : (
                                                <Icon className='w-5 h-5' />
                                            )}
                                        </button>
                                        <span
                                            className={cn(
                                                "hidden sm:block text-sm font-medium",
                                                isCurrent
                                                    ? "text-[#23272E]"
                                                    : "text-gray-600"
                                            )}
                                        >
                                            {step.title}
                                        </span>
                                    </div>
                                    {idx < STEPS.length - 1 && (
                                        <div
                                            className={cn(
                                                "w-12 h-0.5 rounded mb-4",
                                                step.id < currentStep
                                                    ? "bg-emerald-400"
                                                    : "bg-muted"
                                            )}
                                        />
                                    )}
                                </React.Fragment>
                            );
                        })}
                    </div>
                </div>

                {/* ── Step card ───────────────────────────────────────────────────── */}
                <Card className='mb-6 border-2 shadow-lg overflow-hidden p-0'>
                    <CardHeader className='bg-gradient-to-r from-blue-100/40 to-indigo-100/40 dark:from-blue-950/30 dark:to-indigo-950/30 border-b'>
                        <div className='flex items-center gap-3 mt-4'>
                            <div
                                className={cn(
                                    "h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0",
                                    currentStepData.color
                                )}
                            >
                                <StepIcon className='h-5 w-5 text-white' />
                            </div>
                            <div>
                                <CardTitle className='text-lg sm:text-xl md:text-2xl font-semibold text-[#23272E] mt-2'>
                                    {currentStepData.title}
                                </CardTitle>
                                <CardDescription className='text-sm sm:text-base text-gray-600'>
                                    {currentStepData.description}
                                </CardDescription>
                            </div>
                            {/* Step badge */}
                            <div className='ml-auto flex-shrink-0'>
                                <Badge
                                    variant='outline'
                                    className='text-sm text-gray-600'
                                >
                                    Step {currentStep}/{STEPS.length}
                                </Badge>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='p-6 -mt-4'>
                        {currentStep === 1 && (
                            <BucketSelector
                                buckets={buckets}
                                selectedBucket={selectedBucket}
                                selectedRegion={selectedRegion}
                                onBucketChange={handleBucketChange}
                                scopeType={scopeType}
                                onScopeTypeChange={setScopeType}
                                resources={resources}
                                onResourcesChange={setResources}
                                onAddPath={handleAddPath}
                                isLoading={bucketsLoading}
                                currentPath={currentPath}
                                onCurrentPathChange={setCurrentPath}
                            />
                        )}

                        {currentStep === 2 && (
                            <GranteeSelector
                                granteeType={granteeType}
                                onGranteeTypeChange={setGranteeType}
                                selectedSubuserId={selectedSubuserId}
                                onSubuserChange={handleSubuserChange}
                                subusers={subusers}
                                isLoading={subusersLoading}
                            />
                        )}

                        {currentStep === 3 && (
                            <div className='space-y-4'>
                                <ActionSelector
                                    selectedActions={selectedActions}
                                    onChange={handleActionChange}
                                    granteeType={granteeType}
                                />
                            </div>
                        )}

                        {currentStep === 4 && (
                            <div className='space-y-5'>
                                {/* Summary grid */}
                                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                                    <div className='flex items-start gap-3 p-4 rounded-lg border bg-muted/50'>
                                        <div className='h-12 w-12 rounded-lg bg-blue-100 dark:bg-blue-900 flex items-center justify-center flex-shrink-0'>
                                            <Database className='h-7 w-7 text-blue-600 dark:text-blue-400' />
                                        </div>
                                        <div className='min-w-0'>
                                            <p className='text-sm sm:text-base font-semibold text-[#23272E]'>
                                                {summary.bucket}
                                            </p>
                                            <p className='text-xs sm:text-sm text-gray-600'>
                                                Bucket
                                            </p>
                                        </div>
                                    </div>

                                    <div className='flex items-start gap-3 p-4 rounded-lg border bg-muted/50'>
                                        <div className='h-12 w-12 rounded-lg bg-purple-100 dark:bg-purple-900 flex items-center justify-center flex-shrink-0'>
                                            <ClipboardList className='h-7 w-7 text-purple-600 dark:text-purple-400' />
                                        </div>
                                        <div className='min-w-0'>
                                            <p className='text-sm sm:text-base font-semibold text-[#23272E]'>
                                                {summary.region}
                                            </p>
                                            <p className='text-xs sm:text-sm text-gray-600'>
                                                Region
                                            </p>
                                        </div>
                                    </div>

                                    <div className='flex items-start gap-3 p-4 rounded-lg border bg-muted/50'>
                                        <div className='h-12 w-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center flex-shrink-0'>
                                            <Users className='h-7 w-7 text-indigo-600 dark:text-indigo-400' />
                                        </div>
                                        <div className='min-w-0'>
                                            <p className='text-sm sm:text-base font-semibold text-[#23272E]'>
                                                {summary.grantee}
                                            </p>
                                            <p className='text-xs sm:text-sm text-gray-600'>
                                                Grantee
                                            </p>
                                        </div>
                                    </div>

                                    <div className='flex items-start gap-3 p-4 rounded-lg border bg-muted/50'>
                                        <div
                                            className={cn(
                                                "h-12 w-12 rounded-lg flex items-center justify-center flex-shrink-0",
                                                effect === "Allow"
                                                    ? "bg-emerald-100 dark:bg-emerald-900"
                                                    : "bg-red-100 dark:bg-red-900"
                                            )}
                                        >
                                            <Shield
                                                className={cn(
                                                    "h-7 w-7",
                                                    effect === "Allow"
                                                        ? "text-emerald-600 dark:text-emerald-400"
                                                        : "text-red-600 dark:text-red-400"
                                                )}
                                            />
                                        </div>
                                        <div className='min-w-0'>
                                            <p
                                                className={cn(
                                                    "text-sm sm:text-base font-semibold text-[#23272E]",
                                                    effect === "Allow"
                                                        ? "text-emerald-600"
                                                        : "text-red-600"
                                                )}
                                            >
                                                {summary.effect}
                                            </p>
                                            <p className='text-xs sm:text-sm text-gray-600'>
                                                Effect
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Selected actions */}
                                <div className='space-y-1'>
                                    <p className='text-base font-semibold text-[#23272E]'>
                                        Selected Actions
                                        <Badge
                                            variant='secondary'
                                            className='ml-2 text-xs'
                                        >
                                            {selectedActions.length}
                                        </Badge>
                                    </p>
                                    <div className='rounded-lg border bg-muted/50 p-3 max-h-40 overflow-auto space-y-1'>
                                        {selectedActions.map(action => (
                                            <div
                                                key={action}
                                                className='rounded border bg-background px-2 py-1 font-mono text-xs text-[#23272E]'
                                            >
                                                {action}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Effect + Scope Details + Policy Name */}
                                <div className='flex flex-col xl:flex-row gap-4 mt-4'>
                                    {/* Effect */}
                                    <div className='xl:flex-1 flex flex-col gap-1'>
                                        <div className='h-6 flex items-center'>
                                            <Label className='text-base font-semibold text-[#23272E]'>
                                                Effect
                                            </Label>
                                        </div>
                                        <Select
                                            value={effect}
                                            onValueChange={value =>
                                                setEffect(
                                                    value as "Allow" | "Deny"
                                                )
                                            }
                                        >
                                            <SelectTrigger className='h-10 w-full'>
                                                <SelectValue placeholder='Select effect' />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value='Allow'>
                                                    Allow
                                                </SelectItem>
                                                <SelectItem value='Deny'>
                                                    Deny
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Scope details */}
                                    <div className='xl:flex-1 min-w-0 flex flex-col gap-1'>
                                        <div className='h-6 flex items-center'>
                                            <p className='text-base font-semibold text-[#23272E]'>
                                                Scope Details
                                            </p>
                                        </div>
                                        <div className='h-10 rounded-lg border bg-muted/50 px-3 text-sm flex items-center overflow-hidden'>
                                            {scopeType === "bucket" ? (
                                                <span className='text-gray-600'>
                                                    Entire bucket
                                                </span>
                                            ) : resources.length > 0 ? (
                                                <span className='truncate font-mono text-xs text-[#23272E]'>
                                                    {resources.join(", ")}
                                                </span>
                                            ) : (
                                                <span className='text-gray-600'>
                                                    No folders selected
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Policy name */}
                                    <div className='xl:flex-1 min-w-0 flex flex-col gap-1'>
                                        <div className='h-6 flex items-center justify-between gap-2'>
                                            <Label className='text-base font-semibold text-[#23272E]'>
                                                Policy name{" "}
                                                <span className='font-normal text-gray-500 text-sm'>
                                                    (optional)
                                                </span>
                                            </Label>
                                            <span className='text-sm text-gray-600 shrink-0'>
                                                {policyName.length}/120
                                            </span>
                                        </div>
                                        <Input
                                            className='h-10 w-full'
                                            placeholder='e.g. Read access for analytics team'
                                            value={policyName}
                                            maxLength={120}
                                            onChange={e =>
                                                setPolicyName(e.target.value)
                                            }
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* ── Navigation ──────────────────────────────────────────────────── */}
                <div className={cn("flex justify-between pb-6")}>
                    <Button
                        variant='outline'
                        onClick={handlePrevious}
                        disabled={currentStep === 1}
                        className='cursor-pointer'
                    >
                        <ArrowLeft className='w-4 h-4' />
                        Previous
                    </Button>

                    {currentStep < STEPS.length ? (
                        <Button
                            onClick={() => void handleNext()}
                            disabled={!canProceed || isNavigating}
                            className='cursor-pointer bg-blue-600 hover:bg-blue-700 text-white'
                        >
                            {isNavigating ? (
                                <>
                                    <Loader2 className='w-4 h-4 animate-spin' />
                                    Checking...
                                </>
                            ) : (
                                <>
                                    Next
                                    <ArrowRight className='w-4 h-4' />
                                </>
                            )}
                        </Button>
                    ) : (
                        <Button
                            onClick={handleCreate}
                            disabled={createMutation.isPending}
                            className='cursor-pointer bg-blue-600 hover:bg-blue-700 text-white'
                        >
                            {createMutation.isPending ? (
                                <>
                                    <Loader2 className='w-4 h-4 animate-spin' />
                                    Creating...
                                </>
                            ) : (
                                <>
                                    <Check className='w-4 h-4' />
                                    Create access policy
                                </>
                            )}
                        </Button>
                    )}
                </div>
            </div>

            {/* ── Confirm dialog ──────────────────────────────────────────────── */}
            <Dialog
                open={confirmState.open}
                onOpenChange={open => {
                    if (!open) resolveConfirmation(false);
                }}
            >
                <DialogContent
                    className='[&>button]:cursor-pointer sm:max-w-[480px] max-w-[96%] rounded-xl p-4 sm:p-6'
                    onOpenAutoFocus={e => e.preventDefault()}
                >
                    {/* Icon */}
                    <div className='flex justify-center'>
                        <div className='w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg'>
                            <FolderPlus className='w-7 h-7 sm:w-8 sm:h-8 text-white' />
                        </div>
                    </div>

                    <DialogHeader className='space-y-2'>
                        <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                            {confirmState.title}
                        </DialogTitle>
                        <DialogDescription className='text-center text-sm text-gray-600'>
                            {confirmState.description}
                        </DialogDescription>
                    </DialogHeader>

                    {/* Highlighted Paths */}
                    {confirmState.highlightedPaths &&
                        confirmState.highlightedPaths.length > 0 && (
                            <div className='space-y-2'>
                                <Label className='text-sm font-semibold text-gray-700'>
                                    Folder Path:
                                </Label>
                                <div className='rounded-lg border-2 border-amber-200 bg-amber-50/50 p-3 space-y-1'>
                                    {confirmState.highlightedPaths.map(path => (
                                        <div
                                            key={path}
                                            className='font-mono text-sm bg-white border border-amber-300 rounded-md px-3 py-2 text-amber-900 flex items-center gap-2'
                                        >
                                            <FolderPlus className='w-4 h-4 text-amber-600 flex-shrink-0' />
                                            <span className='truncate'>
                                                {path}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    <DialogFooter className='flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 mt-2'>
                        <Button
                            variant='outline'
                            onClick={() => resolveConfirmation(false)}
                            className='cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold border-2 hover:bg-gray-50'
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={() => resolveConfirmation(true)}
                            className='cursor-pointer w-full sm:flex-1 h-9 sm:h-10 text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white'
                        >
                            <FolderPlus className='mr-2 h-4 w-4' />
                            {confirmState.confirmText || "Confirm"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
