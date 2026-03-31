"use client";

import React from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pause, Play, Loader2 } from "lucide-react";

import type { AccessRule } from "@/types/access";

interface SuspendPolicyDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    rule: AccessRule | null;
    isPending: boolean;
    onConfirm: () => void;
}

export function SuspendPolicyDialog({
    open,
    onOpenChange,
    rule,
    isPending,
    onConfirm,
}: SuspendPolicyDialogProps) {
    if (!rule) return null;

    const isSuspended = rule.status === "suspended";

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
                    <div
                        className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg ${isSuspended
                                ? "bg-gradient-to-br from-emerald-500 to-green-600"
                                : "bg-gradient-to-br from-orange-500 to-yellow-600"
                            }`}
                    >
                        {isSuspended ? (
                            <Play className="w-10 h-10 text-white" />
                        ) : (
                            <Pause className="w-10 h-10 text-white" />
                        )}
                    </div>
                </div>

                {/* Header */}
                <DialogHeader>
                    <DialogTitle className="text-center text-xl sm:text-2xl font-semibold text-gray-900">
                        {isSuspended ? "Resume Policy" : "Suspend Policy"}
                    </DialogTitle>
                    <DialogDescription className="text-center text-gray-700 mt-3 leading-relaxed text-sm sm:text-base">
                        {isSuspended ? (
                            <>
                                Are you sure you want to resume{" "}
                                <span className="font-semibold text-gray-900 break-all">
                                    &ldquo;{rule.notes || rule.permission_preset || "this policy"}&rdquo;
                                </span>
                                ?
                                <br className="hidden sm:block" />
                                <span className="block mt-2 text-emerald-600 font-semibold">
                                    This will restore all access permissions defined by this policy.
                                </span>
                            </>
                        ) : (
                            <>
                                Are you sure you want to suspend{" "}
                                <span className="font-semibold text-gray-900 break-all">
                                    &ldquo;{rule.notes || rule.permission_preset || "this policy"}&rdquo;
                                </span>
                                ?
                                <br className="hidden sm:block" />
                                <span className="block mt-2 text-orange-600 font-semibold">
                                    Access defined by this policy will be temporarily revoked.
                                </span>
                                <span className="block mt-1 text-gray-600">
                                    You can resume it at any time.
                                </span>
                            </>
                        )}
                    </DialogDescription>
                </DialogHeader>

                {/* Footer Buttons */}
                <DialogFooter className="mt-8 flex flex-col sm:flex-row justify-between gap-3 px-2">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isPending}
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
                        onClick={onConfirm}
                        disabled={isPending}
                        className={`cursor-pointer
              flex-1 h-11 sm:h-12
              rounded-xl text-base font-semibold
              text-white
              transition-all duration-200
              ${isSuspended
                                ? "bg-emerald-600 hover:bg-emerald-700"
                                : "bg-orange-600 hover:bg-orange-700"
                            }
            `}
                    >
                        {isPending ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Processing...
                            </>
                        ) : isSuspended ? (
                            <>
                                <Play className="mr-2 h-5 w-5" />
                                Resume
                            </>
                        ) : (
                            <>
                                <Pause className="mr-2 h-5 w-5" />
                                Suspend
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}