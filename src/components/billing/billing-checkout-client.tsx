"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Check, Shield, Lock, Package } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
    type BillingProfileForm,
    type ProratedPlanResponse,
} from "@/lib/services/billing-service";
import { usePaymentSystem } from "@/hooks/use-payment-system";
import { useUserAccess } from "@/hooks/use-account-status";

type SelectedPlan = {
    name: string;
    size: number;  
    price: number; 
};

type BillingCheckoutClientProps = {
    initialPlan: SelectedPlan;
    billingProfile: BillingProfileForm;
    proration: ProratedPlanResponse | null;
    loading: boolean;
    error: string | null;
};

export function BillingCheckoutClient({
    initialPlan,
    billingProfile,
    proration,
    loading,
    error,
}: BillingCheckoutClientProps) {
    const router = useRouter();
    const { initiatePayment } = usePaymentSystem();
    const { invalidateCache } = useUserAccess();

    const [submitting, setSubmitting] = React.useState(false);

    const totalDue = proration?.amounts.total ?? initialPlan.price;

    const handlePayment = async () => {
        if (!billingProfile || !proration) {
            return;
        }

        setSubmitting(true);

        try {
            const fullName = `${billingProfile.firstname} ${billingProfile.lastname}`.trim();

            await initiatePayment(
                {
                    amount: proration.newPlan.originalPrice * 100,
                    email: billingProfile.email,
                    contact: billingProfile.contact_no,
                    duration: 1,
                    storage: proration.newPlan.size,
                    plan_Name: proration.newPlan.name,
                    razorpayName: fullName || billingProfile.email,
                },
                {
                    onSuccess: async () => {
                        toast.success("Payment completed successfully!");
                        await invalidateCache();
                        router.push("/billing");
                    },
                    onFailure: (err) => {
                        const message =
                            err instanceof Error
                                ? err.message
                                : "Payment was not completed.";
                        toast.error(message);
                        router.push("/billing");
                    },
                },
            );
        } finally {
            setSubmitting(false);
        }
    };

    React.useEffect(() => {
        if (error) {
            toast.error(error);
            router.push("/billing");
        }
    }, [error, router]);

    if (loading) {
        return (
            <div className="flex min-h-[70vh] items-center justify-center">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Preparing checkout…</span>
                </div>
            </div>
        );
    }

    if (error) {
        return null;
    }

    const subtotal = proration?.type === "mid-cycled"
        ? proration.amounts.adjustedAmount
        : proration?.newPlan.originalPrice ?? initialPlan.price;

    return (
        <div className="mx-auto flex min-h-screen w-full max-w-8xl items-center justify-center px-4 py-8 md:py-12">
            <div className="w-full max-w-6xl">
                {/* Progress Indicator */}
                <div className="mb-8 flex items-center justify-center">
                    <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white">
                            <Check className="h-5 w-5" />
                        </div>
                        <div className="h-0.5 w-16 bg-violet-600"></div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white">
                            <Check className="h-5 w-5" />
                        </div>
                        <div className="h-0.5 w-16 bg-violet-600"></div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-600 text-white font-semibold">
                            3
                        </div>
                    </div>
                </div>

                {/* Header */}
                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-slate-900">
                        Complete Your Purchase
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                        Review your order and add payment details
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
                    {/* Left Column - Order Details & Billing Info */}
                    <div className="space-y-6">
                        {/* Order Details Card */}
                        <Card className="shadow-lg">
                            <CardHeader className="border-b bg-slate-50/50">
                                <CardTitle className="text-lg font-semibold">Order Details</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="flex items-start gap-4">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-100">
                                        <Package className="h-7 w-7 text-violet-600" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-semibold text-slate-900">
                                            {initialPlan.name}
                                        </h3>
                                        <p className="text-sm text-slate-600">
                                            Prepaid subscription • {initialPlan.size} TB storage
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xl font-bold text-slate-900">
                                            ₹{initialPlan.price.toLocaleString()}
                                        </p>
                                        <p className="text-xs text-slate-600">One-time payment</p>
                                    </div>
                                </div>

                                <Separator className="my-6" />

                                <div className="space-y-3 text-sm">
                                    {proration?.type === "mid-cycled" ? (
                                        <>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-600">Original Price:</span>
                                                <span className="font-medium text-slate-900">
                                                    ₹{proration.newPlan.originalPrice.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-emerald-600">Mid-cycle Adjustment:</span>
                                                <span className="font-medium text-emerald-600">
                                                    -₹{proration.amounts.unusedAmount.toLocaleString()}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-slate-600">Adjusted Amount:</span>
                                                <span className="font-medium text-slate-900">
                                                    ₹{proration.amounts.adjustedAmount.toLocaleString()}
                                                </span>
                                            </div>
                                            <Separator className="my-2" />
                                        </>
                                    ) : null}

                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-600">Subtotal:</span>
                                        <span className="font-medium text-slate-900">
                                            ₹{subtotal.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-600">Tax (18%):</span>
                                        <span className="font-medium text-slate-900">
                                            ₹{(proration?.amounts.taxAmount ?? 0).toLocaleString()}
                                        </span>
                                    </div>
                                </div>

                                <Separator className="my-6" />

                                <div className="flex items-start justify-between">
                                    <span className="text-lg font-bold text-slate-900">Total:</span>
                                    <div className="text-right">
                                        <span className="text-2xl font-bold text-indigo-600">
                                            ₹{totalDue.toLocaleString()}
                                        </span>
                                        <p className="text-xs text-slate-500 mt-1">Includes all taxes</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Billing Information Card */}
                        <Card className="shadow-lg">
                            <CardHeader className="border-b bg-slate-50/50">
                                <div className="flex items-center justify-between">
                                    <CardTitle className="text-lg font-semibold">Billing Information</CardTitle>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="text-violet-600 hover:text-violet-700"
                                        onClick={() => {
                                            const params = new URLSearchParams({
                                                name: initialPlan.name,
                                                edit: "1",
                                            });
                                            router.push(`/billing/profile?${params.toString()}`);
                                        }}
                                    >
                                        Edit information
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="p-6">
                                <div className="grid gap-4 text-sm">
                                    {billingProfile.companyName && (
                                        <div className="flex justify-between border-b border-slate-100 pb-3">
                                            <span className="text-slate-600">Company Name</span>
                                            <span className="font-medium text-slate-900 text-right">
                                                {billingProfile.companyName}
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-b border-slate-100 pb-3">
                                        <span className="text-slate-600">Billing Email</span>
                                        <span className="font-medium text-slate-900 text-right">
                                            {billingProfile.email}
                                        </span>
                                    </div>
                                    <div className="flex justify-between border-b border-slate-100 pb-3">
                                        <span className="text-slate-600">Address</span>
                                        <span className="font-medium text-slate-900 text-right max-w-xs">
                                            {billingProfile.address_line_1}, {billingProfile.city}, {billingProfile.state} {billingProfile.zip_code}
                                        </span>
                                    </div>
                                    {billingProfile.gst_number && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-600">VAT ID</span>
                                            <span className="font-medium text-slate-900 text-right">
                                                {billingProfile.gst_number}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column - Secure Payment Card */}
                    <div className="lg:sticky lg:top-6 h-fit">
                        <Card className="overflow-hidden shadow-xl border-violet-200 bg-linear-to-br from-violet-600 to-violet-700 text-white">
                            <CardContent className="p-8">
                                <div className="mb-6 flex items-center gap-3">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
                                        <Shield className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-semibold">Secure Payment</h3>
                                        <p className="text-xs text-violet-100">
                                            Your payment is protected by 256-bit SSL encryption.
                                        </p>
                                    </div>
                                </div>

                                <Separator className="my-6 bg-white/20" />

                                <div className="mb-6">
                                    <p className="mb-2 text-sm text-violet-100">Total Due Today</p>
                                    <p className="text-4xl font-bold">₹{totalDue.toLocaleString()}</p>
                                    <p className="mt-1 text-xs text-violet-100">
                                        One-time charge for this prepaid plan
                                    </p>
                                </div>

                                <Button
                                    onClick={handlePayment}
                                    disabled={submitting}
                                    className="w-full cursor-pointer bg-white text-violet-700 hover:bg-violet-50 h-12 text-base font-semibold"
                                    size="lg"
                                >
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                            Processing...
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="mr-2 h-5 w-5" />
                                            Complete Secure Payment
                                        </>
                                    )}
                                </Button>

                                <div className="mt-6 space-y-3">
                                    <div className="flex items-center gap-2 text-xs text-violet-100">
                                        <Check className="h-4 w-4" />
                                        <span>256-bit SSL Encrypted</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-violet-100">
                                        <Check className="h-4 w-4" />
                                        <span>PCI Compliant</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
}