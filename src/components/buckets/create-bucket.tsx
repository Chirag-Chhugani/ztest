"use client";

import { useState, useEffect } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useCreateBucket } from "@/hooks/use-buckets";
import { checkBucketExist } from "@/lib/api";
import {
    Plus,
    X,
    Database,
    Settings,
    Tag,
    CheckCircle2,
    Check,
    Sparkles,
    Globe,
    AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

const StepIndicator = ({
    currentStep,
    totalSteps,
}: {
    currentStep: number;
    totalSteps: number;
}) => (
    <div className='flex items-center justify-center gap-1 sm:gap-2 mb-6 sm:mb-8'>
        {Array.from({ length: totalSteps }).map((_, i) => (
            <div key={i} className='flex items-center'>
                <div
                    className={cn(
                        "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold transition-all duration-300 ease-out",
                        i < currentStep
                            ? "bg-blue-600 text-white"
                            : i === currentStep
                              ? "bg-blue-600 text-white ring-2 ring-blue-200 scale-105"
                              : "bg-muted text-muted-foreground"
                    )}
                >
                    {i < currentStep ? (
                        <Check className='w-3.5 h-3.5 sm:w-4 sm:h-4' />
                    ) : (
                        i + 1
                    )}
                </div>
                {i < totalSteps - 1 && (
                    <div
                        className={cn(
                            "w-10 sm:w-12 h-1 mx-1 sm:mx-2 rounded-full",
                            i < currentStep ? "bg-blue-600" : "bg-muted"
                        )}
                    />
                )}
            </div>
        ))}
    </div>
);

export default function CreateBucket({
    open,
    onOpenChange,
    userId,
    userPrefix,
    regions,
    allowedRegions,
}: {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    userId: string;
    userPrefix: string;
    regions: string[];
    allowedRegions: Record<string, boolean>;
    accountStatus: "active" | "suspended";
}) {
    const [step, setStep] = useState<number>(0);
    const [bucketName, setBucketName] = useState<string>("");
    const [region, setRegion] = useState<string>(regions[0]);
    const [versioning, setVersioning] = useState<boolean>(false);
    const [checkingBucket, setCheckingBucket] = useState(false);
    const [tagPairs, setTagPairs] = useState<{ key: string; value: string }[]>([
        { key: "", value: "" },
    ]);
    const [error, setError] = useState<string>("");

    const createMutation = useCreateBucket(userId, regions);

    const regionDisplayNames: Record<string, string> = {
        idr01: "Indore",
        bom01: "Mumbai",
    };

    useEffect(() => {
        if (!open) {
            setTimeout(() => {
                setStep(0);
                setBucketName("");
                setRegion(regions[0]);
                setVersioning(false);
                setTagPairs([{ key: "", value: "" }]);
                setError("");
            }, 200);
        }
    }, [open, regions]);

    useEffect(() => {
        if (!regions.length) return;

        const firstAllowed = regions.find(r => allowedRegions[r]);
        if (firstAllowed) {
            setRegion(firstAllowed);
        }
    }, [regions, allowedRegions]);

    const fullName = bucketName.trim()
        ? `${userPrefix}${bucketName.trim()}`
        : "";

    /**
     * ✅ Bucket name validation logic (fully type-safe)
     */
    const validateBucketName = (name: string): string => {
        if (name.length < 3 || name.length > 63)
            return "Bucket name must be between 3 and 63 characters.";
        if (!/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(name))
            return "Bucket name must begin and end with a letter or number, and can only contain lowercase letters, numbers, periods (.), and hyphens (-).";
        if (/\.\./.test(name))
            return "Bucket name must not contain consecutive periods.";
        if (/^\d{1,3}(\.\d{1,3}){3}$/.test(name))
            return "Bucket name must not be formatted as an IP address.";
        return "";
    };

    const handleBucketChange = (value: string) => {
        const cleaned = value.trim();
        setBucketName(cleaned);
        setError(validateBucketName(cleaned));
    };

    const canNext = (): boolean =>
        step === 0 ? !validateBucketName(bucketName.trim()) : true;

    const handleCreate = async (): Promise<void> => {
        const tagsForApi = tagPairs
            .filter(p => p.key && p.value)
            .map(p => `${p.key}=${p.value}`)
            .join(",");

        await createMutation.mutateAsync({
            region,
            payload: { name: fullName, region, versioning, tags: tagsForApi },
        });
        onOpenChange(false);
    };

    const stepIcons = [Database, Settings, Tag, CheckCircle2];
    const stepTitles = ["Create Bucket", "Versioning", "Tagging", "Review"];
    const StepIcon = stepIcons[step];

    const handleNext = async () => {
        // Non-step-0 flow unchanged
        if (step !== 0) {
            setStep(step + 1);
            return;
        }

        if (error) {
        return;
    }

        const nameError = validateBucketName(bucketName.trim());
        if (nameError) {
            setError(nameError);
            return;
        }


        if (checkingBucket) {
        return;
    }

        setCheckingBucket(true);
        setError("");

        const result = await checkBucketExist(userId, region, fullName);

        setCheckingBucket(false);

        // ❌ Network / unexpected error
        if ("error" in result) {
            setError(result.message);
            return;
        }

        // ❌ Bucket exists (owned by you OR globally exists)
        if (result.exists) {
            /**
             * IMPORTANT:
             * - Stop user here
             * - Show inline error only
             * - NO toast here
             */
            setError(result.message);
            return;
        }

        // ✅ Bucket does not exist → proceed
        setStep(1);
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent
                    className='[&>button]:cursor-pointer
            w-[95vw] sm:w-[90vw] md:w-[620px] lg:w-[700px] xl:w-[750px]
            md:min-h-[620px] md:max-h-[620px]
            rounded-2xl overflow-y-auto md:overflow-hidden
            p-4 sm:p-6
            flex flex-col justify-between
          '
                >
                    {/* Icon */}
                    <div className='flex justify-center mb-4 sm:mb-6'>
                        <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-xl'>
                            <StepIcon className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                        </div>
                    </div>

                    {/* Header */}
                    <DialogHeader>
                        <DialogTitle className='text-center text-xl sm:text-2xl font-semibold'>
                            {stepTitles[step]}
                        </DialogTitle>
                        <DialogDescription className='text-center text-sm sm:text-base text-gray-600'>
                            {step === 0
                                ? "Choose a unique bucket name and region."
                                : step === 1
                                  ? "Enable or disable versioning."
                                  : step === 2
                                    ? "Add tags to organize your bucket."
                                    : "Review all your selections before creating."}
                        </DialogDescription>
                    </DialogHeader>

                    <StepIndicator currentStep={step} totalSteps={4} />

                    {/* Step Content */}
                    <div className='flex-1 overflow-y-auto px-1 sm:px-2 space-y-6'>
                        {step === 0 && (
                            <>
                                <div>
                                    <label className='block text-sm sm:text-base font-semibold mb-2'>
                                        Bucket Name
                                    </label>
                                    <div className='flex flex-col sm:flex-row items-stretch sm:items-center rounded-xl border-2 border-gray-200 focus-within:border-blue-500 transition-all overflow-hidden'>
                                        <div className='px-3 sm:px-4 py-2 sm:py-3 bg-gray-50 text-sm text-gray-600 border-b sm:border-b-0 sm:border-r border-gray-200 font-medium'>
                                            {userPrefix}
                                        </div>
                                        <Input
                                            className='border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0 py-3 text-base flex-1'
                                            placeholder='my-bucket'
                                            value={bucketName}
                                            onChange={e =>
                                                handleBucketChange(
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>

                                    {/* Validation message */}
                                    {error && (
                                        <div className='flex items-start gap-2 mt-2 text-red-600 text-sm font-medium'>
                                            <AlertCircle className='w-4 h-4 mt-0.5 flex-shrink-0' />
                                            <span>{error}</span>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className='block text-sm sm:text-base font-semibold mb-2 flex items-center gap-2'>
                                        <Globe className='w-4 h-4' /> Region
                                    </label>
                                    <Select
                                        value={region}
                                        onValueChange={setRegion}
                                    >
                                        <SelectTrigger className='w-full h-11 border-2 border-gray-200 rounded-xl px-3 bg-white focus:border-blue-500 focus:outline-none'>
                                            <SelectValue placeholder='Select a region' />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {regions.map(r => {
                                                const allowed =
                                                    allowedRegions[r];
                                                return (
                                                    <SelectItem
                                                        key={r}
                                                        value={r}
                                                        disabled={!allowed}
                                                        className={
                                                            !allowed
                                                                ? "opacity-50 cursor-not-allowed"
                                                                : ""
                                                        }
                                                    >
                                                        {regionDisplayNames[
                                                            r
                                                        ] || r.toUpperCase()}
                                                        {!allowed
                                                            ? " (No Plan for this Region)"
                                                            : ""}
                                                    </SelectItem>
                                                );
                                            })}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}

                        {step === 1 && (
                            <div className='bg-white rounded-2xl p-4 sm:p-6 border-2 border-gray-200 shadow-sm'>
                                <p className='text-xs sm:text-sm text-gray-600 leading-relaxed mb-4 sm:mb-6'>
                                    Versioning saves all changes and deletions,
                                    allowing you to restore previous versions of
                                    your objects for recovery and compliance.
                                </p>

                                <div className='flex items-center justify-between p-4 sm:p-5 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200'>
                                    <div>
                                        <label className='text-sm sm:text-base font-semibold text-gray-900 block mb-1'>
                                            Enable Versioning
                                        </label>
                                        <p className='text-xs text-gray-500'>
                                            Protect your data from accidental
                                            changes
                                        </p>
                                    </div>
                                    <Switch
                                        checked={versioning}
                                        onCheckedChange={setVersioning}
                                        className='scale-110 cursor-pointer'
                                    />
                                </div>
                            </div>
                        )}

                        {/* Tagging */}
                        {step === 2 && (
                            <div className='space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar'>
                                {tagPairs.map((pair, index) => (
                                    <div
                                        key={index}
                                        className='flex flex-col sm:flex-row gap-3 items-center p-4 bg-white rounded-xl border-2 border-gray-200'
                                    >
                                        <Input
                                            placeholder='Key'
                                            value={pair.key}
                                            onChange={e =>
                                                setTagPairs(p =>
                                                    p.map((x, i) =>
                                                        i === index
                                                            ? {
                                                                  ...x,
                                                                  key: e.target
                                                                      .value,
                                                              }
                                                            : x
                                                    )
                                                )
                                            }
                                            className='h-10 sm:h-11 bg-gray-50 border-gray-200 rounded-lg flex-1'
                                        />
                                        <Input
                                            placeholder='Value'
                                            value={pair.value}
                                            onChange={e =>
                                                setTagPairs(p =>
                                                    p.map((x, i) =>
                                                        i === index
                                                            ? {
                                                                  ...x,
                                                                  value: e
                                                                      .target
                                                                      .value,
                                                              }
                                                            : x
                                                    )
                                                )
                                            }
                                            className='h-10 sm:h-11 bg-gray-50 border-gray-200 rounded-lg flex-1'
                                        />
                                        <Button
                                            variant='ghost'
                                            size='icon'
                                            onClick={() =>
                                                setTagPairs(p =>
                                                    p.filter(
                                                        (_, i) => i !== index
                                                    )
                                                )
                                            }
                                            disabled={tagPairs.length === 1}
                                            className='cursor-pointer h-10 w-10 sm:h-11 sm:w-11 hover:bg-red-50 hover:text-red-600 rounded-lg'
                                        >
                                            <X className='h-4 w-4 sm:h-5 sm:w-5' />
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    variant='outline'
                                    onClick={() =>
                                        setTagPairs([
                                            ...tagPairs,
                                            { key: "", value: "" },
                                        ])
                                    }
                                    className='cursor-pointer w-full mt-3 h-11 sm:h-12 border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-xl font-semibold'
                                >
                                    <Plus className='h-5 w-5 mr-2' />
                                    Add Tag
                                </Button>
                            </div>
                        )}

                        {/* Review */}
                        {step === 3 && (
                            <div className='bg-white rounded-2xl p-4 sm:p-6 border-2 border-gray-200 shadow-sm space-y-4'>
                                <div className='flex justify-between items-center pb-4 border-b border-gray-100'>
                                    <span className='font-semibold text-gray-600 text-xs sm:text-sm'>
                                        Bucket Name
                                    </span>
                                    <span className='font-mono font-semibold text-gray-900 text-xs sm:text-sm break-all text-right max-w-[60%]'>
                                        {fullName || "—"}
                                    </span>
                                </div>
                                <div className='flex justify-between items-center pb-4 border-b border-gray-100'>
                                    <span className='font-semibold text-gray-600 text-xs sm:text-sm'>
                                        Region
                                    </span>
                                    <span className='font-semibold text-gray-900 text-xs sm:text-sm'>
                                        {regionDisplayNames[region] ||
                                            region.toUpperCase()}
                                    </span>
                                </div>
                                <div className='flex justify-between items-center pb-4 border-b border-gray-100'>
                                    <span className='font-semibold text-gray-600 text-xs sm:text-sm'>
                                        Versioning
                                    </span>
                                    <span
                                        className={cn(
                                            "font-semibold px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-xs",
                                            versioning
                                                ? "bg-green-100 text-green-700"
                                                : "bg-gray-100 text-gray-600"
                                        )}
                                    >
                                        {versioning ? "Enabled" : "Disabled"}
                                    </span>
                                </div>
                                <div className='flex justify-between items-start pt-2'>
                                    <span className='font-semibold text-gray-600 text-xs sm:text-sm'>
                                        Tags
                                    </span>
                                    <span className='text-xs text-right max-w-[65%] text-gray-700'>
                                        {tagPairs
                                            .filter(
                                                p =>
                                                    p.key.trim() &&
                                                    p.value.trim()
                                            )
                                            .map(
                                                p =>
                                                    `${p.key.trim()}: ${p.value.trim()}`
                                            )
                                            .join(", ") || (
                                            <span className='text-gray-400 italic'>
                                                No tags
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Footer */}
                    <DialogFooter className='mt-6 flex flex-col sm:flex-row justify-between gap-3 px-2 [&>button]:cursor-pointer'>
                        {step > 0 ? (
                            <Button
                                variant='outline'
                                onClick={() => setStep(step - 1)}
                                className='w-full sm:flex-1 h-12 text-base font-semibold border-2 hover:bg-gray-50'
                            >
                                Back
                            </Button>
                        ) : (
                            <Button
                                variant='outline'
                                onClick={() => onOpenChange(false)}
                                className='w-full sm:flex-1 h-12 text-base font-semibold border-2 hover:bg-gray-50'
                            >
                                Cancel
                            </Button>
                        )}

                        {step < 3 ? (
                            <Button
                                onClick={handleNext}
                                disabled={!canNext() || checkingBucket}
                                className={cn(
                                    "w-full sm:flex-1 h-12 text-base font-semibold text-white",
                                    !canNext() || checkingBucket
                                        ? "bg-gray-300 cursor-not-allowed"
                                        : "bg-blue-600 hover:bg-blue-700"
                                )}
                            >
                                {checkingBucket ? "Checking..." : "Next"}
                            </Button>
                        ) : (
                            <Button
                                onClick={handleCreate}
                                disabled={createMutation.isPending}
                                className='w-full sm:flex-1 h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white'
                            >
                                {createMutation.isPending ? (
                                    <>
                                        <Sparkles className='w-5 h-5 mr-2 animate-spin' />
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className='w-5 h-5 mr-2' />
                                        Create Bucket
                                    </>
                                )}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Scrollbar styling */}
            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `}</style>
        </>
    );
}
