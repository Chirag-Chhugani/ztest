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
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, X, Tag, AlertCircle, Check } from "lucide-react";
import { toast } from "sonner";
import {
    useFetchBucketTags,
    useUpdateBucketTags,
} from "@/hooks/use-bucket-tags";

type Props = {
    open: boolean;
    onOpenChange: (v: boolean) => void;
    userId: string;
    bucketName: string;
    region: string;
};
interface BucketTag {
    Key: string;
    Value: string;
    isExisting?: boolean;
}
type StepType = 0 | 1;

const StepIndicator = ({
    currentStep,
    totalSteps,
}: {
    currentStep: number;
    totalSteps: number;
}) => (
    <div className='flex items-center justify-center gap-2 mb-6 sm:mb-8'>
        {Array.from({ length: totalSteps }).map((_, i) => (
            <div key={i} className='flex items-center'>
                <div
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold
                        transition-all duration-300 ease-out
                        ${
                            i < currentStep
                                ? "bg-blue-600 text-white scale-100"
                                : i === currentStep
                                  ? "bg-blue-600 text-white ring-2 ring-blue-200 scale-110"
                                  : "bg-muted text-muted-foreground scale-90"
                        }`}
                >
                    {i < currentStep ? <Check className='w-3.5 h-3.5 sm:w-4 sm:h-4' /> : i + 1}
                </div>
                {i < totalSteps - 1 && (
                    <div
                        className={`w-10 sm:w-12 h-1 mx-1 rounded-full transition-all duration-300 ${i < currentStep ? "bg-blue-600" : "bg-muted"}`}
                    />
                )}
            </div>
        ))}
    </div>
);

export default function ManageBucketTags({
    open,
    onOpenChange,
    userId,
    bucketName,
    region,
}: Props) {
    const [step, setStep] = useState<StepType>(0);
    const [tagPairs, setTagPairs] = useState<BucketTag[]>([
        { Key: "", Value: "", isExisting: false },
    ]);
    const [deletedTags, setDeletedTags] = useState<string[]>([]);

    const { data: existingTags = [], isLoading: isLoadingTags } =
        useFetchBucketTags({ userId, bucketName, region });
    const updateTagsMutation = useUpdateBucketTags({
        userId,
        bucketName,
        region,
    });

    useEffect(() => {
        if (open && existingTags.length > 0) {
            const initialTags = existingTags.map(tag => ({
                Key: tag.Key,
                Value: tag.Value,
                isExisting: true,
            }));
            setTagPairs([
                ...initialTags,
                { Key: "", Value: "", isExisting: false },
            ]);
            setDeletedTags([]);
        }
    }, [open, existingTags]);

    useEffect(() => {
        if (!open) {
            setTimeout(() => {
                setStep(0);
                setTagPairs([{ Key: "", Value: "", isExisting: false }]);
                setDeletedTags([]);
            }, 200);
        }
    }, [open]);

    const addTagPair = () =>
        setTagPairs([...tagPairs, { Key: "", Value: "", isExisting: false }]);
    const removeTagPair = (index: number) => {
        const tagToRemove = tagPairs[index];
        if (tagToRemove?.isExisting && tagToRemove.Key) {
            setDeletedTags([...deletedTags, tagToRemove.Key]);
        }
        setTagPairs(tagPairs.filter((_, i) => i !== index));
    };
    const updateTagPair = (
        index: number,
        field: "Key" | "Value",
        value: string
    ) => {
        const updated = [...tagPairs];
        const tag = updated[index];
        if (tag) tag[field] = value;
        setTagPairs(updated);
    };
    const getValidTags = () =>
        tagPairs
            .filter(pair => pair.Key.trim() && pair.Value.trim())
            .map(pair => ({
                Key: pair.Key.trim(),
                Value: pair.Value.trim(),
            }));

    const handleSaveTags = async () => {
        const allTags = getValidTags();
        if (
            allTags.length === existingTags.length &&
            allTags.every(tag =>
                existingTags.some(
                    existing =>
                        existing.Key === tag.Key && existing.Value === tag.Value
                )
            ) &&
            deletedTags.length === 0
        ) {
            toast.info("No changes to save");
            return;
        }
        try {
            await updateTagsMutation.mutateAsync(allTags);
            setStep(0);
            onOpenChange(false);
        } catch (error) {
            console.error("Failed to save tags:", error);
        }
    };

    if (step === 0) {
        return (
            <>
                <Dialog open={open && step === 0} onOpenChange={onOpenChange}>
                    <DialogContent className='w-full max-w-[95vw] sm:max-w-xl mx-auto max-h-[90vh] overflow-y-auto  [&>button]:cursor-pointer'>
                        <div className='flex justify-center mb-3 sm:mb-4 pt-4 sm:pt-6'>
                            <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-linear-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-xl'>
                                <Tag className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                            </div>
                        </div>
                        <DialogHeader>
                            <DialogTitle className='text-center text-xl sm:text-2xl font-semibold px-4'>
                                Manage Bucket Tags
                            </DialogTitle>
                            <DialogDescription className='text-center text-sm sm:text-base px-4'>
                                View and manage tags for{" "}
                                <span className='font-mono font-semibold break-all'>
                                    {bucketName}
                                </span>
                            </DialogDescription>
                        </DialogHeader>
                        <StepIndicator currentStep={step} totalSteps={2} />
                        <div className='px-4 sm:px-6'>
                            {isLoadingTags ? (
                                <div className='space-y-2 sm:space-y-3'>
                                    <Skeleton className='h-14 sm:h-16 w-full rounded-lg sm:rounded-xl' />
                                    <Skeleton className='h-14 sm:h-16 w-full rounded-lg sm:rounded-xl' />
                                </div>
                            ) : existingTags.length === 0 ? (
                                <div className='bg-blue-50 rounded-lg sm:rounded-xl p-4 sm:p-6 border border-blue-200 text-center'>
                                    <AlertCircle className='w-5 h-5 sm:w-6 sm:h-6 text-blue-600 mx-auto mb-2' />
                                    <p className='text-xs sm:text-sm text-blue-800'>
                                        No tags currently assigned to this
                                        bucket
                                    </p>
                                </div>
                            ) : (
                                <div className='space-y-2 sm:space-y-3 max-h-[180px] sm:h-[180px] overflow-y-auto pr-2 custom-scrollbar'>
                                    {existingTags.map((tag, index) => (
                                        <div
                                            key={index}
                                            className='flex flex-col sm:flex-row gap-2 sm:gap-3 items-start sm:items-center p-3 sm:p-4 bg-white rounded-lg sm:rounded-xl border-2 border-gray-200 hover:border-gray-300 transition-all'
                                        >
                                            <div className='flex-1 w-full sm:w-auto'>
                                                <p className='font-semibold text-xs sm:text-sm text-gray-700 break-all'>
                                                    {tag.Key}
                                                </p>
                                            </div>
                                            <div className='flex-1 w-full sm:w-auto sm:text-right'>
                                                <p className='text-xs sm:text-sm text-gray-600 break-all'>
                                                    {tag.Value}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <DialogFooter className='mt-6 sm:mt-8 flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 px-4 sm:px-6 pb-4 sm:pb-6  [&>button]:cursor-pointer'>
                            <Button
                                variant='outline'
                                onClick={() => onOpenChange(false)}
                                className='w-full sm:flex-1 h-11 sm:h-12 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                            >
                                Close
                            </Button>
                            <Button
                                onClick={() => setStep(1)}
                                className='w-full sm:flex-1 h-11 sm:h-12 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white'
                            >
                                Edit Tags
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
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

    // Step 1: Edit & Save
   return (
    <>
        <Dialog
            open={open && step === 1}
            onOpenChange={v => !v && onOpenChange(false)}
        >
            <DialogContent className='w-full max-w-[95vw] sm:max-w-xl mx-auto max-h-[90vh] flex flex-col  [&>button]:cursor-pointer'>
                <div className='flex justify-center mb-3 sm:mb-4 pt-4 sm:pt-6'>
                    <div className='w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-linear-to-br from-orange-500 to-pink-600 flex items-center justify-center shadow-xl'>
                        <Tag className='w-8 h-8 sm:w-10 sm:h-10 text-white' />
                    </div>
                </div>
                <DialogHeader>
                    <DialogTitle className='text-center text-xl sm:text-2xl font-semibold px-4'>
                        Edit Tags
                    </DialogTitle>
                    <DialogDescription className='text-center text-sm sm:text-base px-4'>
                        Add new tags, edit values, or remove existing ones,
                        then save.
                    </DialogDescription>
                </DialogHeader>
                <StepIndicator currentStep={step} totalSteps={2} />
                
                {/* ✅ Scrollable content area - tags only */}
                <div className='flex-1 overflow-y-auto px-4 sm:px-6 min-h-0'>
                    <div className='space-y-2 sm:space-y-3 pr-2 custom-scrollbar'>
                        {tagPairs.map((pair, index) => (
                            <div
                                key={index}
                                className={`flex flex-col sm:flex-row gap-2 sm:gap-3 items-stretch sm:items-center p-3 sm:p-4 rounded-lg sm:rounded-xl border-2 transition-all ${
                                    pair.isExisting
                                        ? "bg-green-50 border-green-200 hover:border-green-300"
                                        : "bg-white border-gray-200 hover:border-gray-300"
                                }`}
                            >
                                {pair.isExisting && (
                                    <div className='px-2.5 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-md self-start sm:self-center'>
                                        Existing
                                    </div>
                                )}
                                <div className='flex-1 w-full sm:w-auto'>
                                    <Input
                                        placeholder='Key'
                                        value={pair.Key}
                                        onChange={e =>
                                            updateTagPair(
                                                index,
                                                "Key",
                                                e.target.value
                                            )
                                        }
                                        disabled={pair.isExisting}
                                        className='h-10 sm:h-11 bg-gray-50 border-gray-200 rounded-lg text-sm disabled:opacity-75'
                                    />
                                </div>
                                <div className='flex-1 w-full sm:w-auto'>
                                    <Input
                                        placeholder='Value'
                                        value={pair.Value}
                                        onChange={e =>
                                            updateTagPair(
                                                index,
                                                "Value",
                                                e.target.value
                                            )
                                        }
                                        className='h-10 sm:h-11 bg-gray-50 border-gray-200 rounded-lg text-sm'
                                    />
                                </div>
                                <Button
                                    variant='ghost'
                                    size='icon'
                                    onClick={() => removeTagPair(index)}
                                    disabled={tagPairs.length === 1}
                                    className='cursor-pointer h-10 sm:h-11 w-10 sm:w-11 hover:bg-red-50 hover:text-red-600 rounded-lg self-center'
                                >
                                    <X className='h-4 w-4 sm:h-5 sm:w-5' />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ✅ Add button - fixed outside scroll area */}
                <div className='px-4 sm:px-6 pt-3 pb-2'>
                    <Button
                        variant='outline'
                        onClick={addTagPair}
                        className='cursor-pointer w-full h-11 sm:h-12 border-2 border-dashed border-gray-300 hover:border-blue-400 hover:bg-blue-50 hover:text-blue-600 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold'
                    >
                        <Plus className='h-4 w-4 sm:h-5 sm:w-5 mr-2' />
                        Add New Tag
                    </Button>
                </div>

                {/* ✅ Fixed footer at bottom */}
                <DialogFooter className='flex flex-col sm:flex-row justify-between gap-2 sm:gap-3 px-4 sm:px-6 pb-4 sm:pb-6 border-t border-gray-200  [&>button]:cursor-pointer'>
                    <Button
                        variant='outline'
                        onClick={() => setStep(0)}
                        className='w-full sm:flex-1 h-11 sm:h-12 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold border-2 hover:bg-gray-50'
                        disabled={updateTagsMutation.isPending}
                    >
                        Back
                    </Button>
                    <Button
                        onClick={handleSaveTags}
                        disabled={updateTagsMutation.isPending}
                        className='w-full sm:flex-1 h-11 sm:h-12 rounded-lg sm:rounded-xl text-sm sm:text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white'
                    >
                        {updateTagsMutation.isPending ? (
                            <>Saving...</>
                        ) : (
                            <>Save Changes</>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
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
