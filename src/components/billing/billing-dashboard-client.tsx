"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    ArrowRight,
    Loader2,
    RefreshCw,
    CheckCircle2,
    Database,
    PieChart,
    Calendar,
    Users,
    X,
    Send,
    TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    getBillingData,
    getInvoice,
    type BillingDataResponse,
    type BillingDataInvoice,
} from "@/lib/services/billing-service";
import { prepaidPlans } from "@/lib/billing/plans";
import { toast } from "sonner";
import PlanCard from "./plan-card";

type DashboardBillingState = {
    loading: boolean;
    error: string | null;
    data: BillingDataResponse | null;
};

export function BillingDashboardClient() {
    const router = useRouter();

    const [billingState, setBillingState] = useState<DashboardBillingState>({
        loading: true,
        error: null,
        data: null,
    });

    const [sendingInvoiceId, setSendingInvoiceId] = useState<number | null>(
        null
    );

    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                setBillingState(prev => ({
                    ...prev,
                    loading: true,
                    error: null,
                }));
                const billingData = await getBillingData();
                if (cancelled) return;
                setBillingState({ loading: false, error: null, data: billingData });
            } catch (err) {
                if (cancelled) return;
                const message =
                    err instanceof Error
                        ? err.message
                        : "Unable to load billing data.";
                setBillingState({ loading: false, error: message, data: null });
            }
        }

        load();
        return () => {
            cancelled = true;
        };
    }, []);

    // Extract billing data
    const billingData = billingState.data?.data ?? null;
    const bandwidthUsed = billingData?.bandwidth_used ?? 0;

    const { currentPlan, higherPlans, periodStart, endDate, daysRemaining, shouldShowRenew } = useMemo(() => {
    if (!billingData) {
        return {
            currentPlan: null as (typeof prepaidPlans)[number] | null,
            higherPlans: [] as (typeof prepaidPlans)[number][],
            periodStart: null as Date | null,
            endDate: null as Date | null,
            daysRemaining: null as number | null,
            shouldShowRenew: false,
        };
    }

    // Filter out custom plans for current plan logic
    const standardPlans = prepaidPlans.filter(p => !p.isCustom && p.size !== null);
    const customPlan = prepaidPlans.find(p => p.isCustom);

    const storageAllocated = billingData.plan_size ?? 0;
    const current =
        standardPlans.find(p => p.size === storageAllocated) ??
        standardPlans
            .slice()
            .sort((a, b) => (a.size ?? 0) - (b.size ?? 0))
            .find(p => (p.size ?? 0) >= storageAllocated) ??
        standardPlans[0];

    // Get higher standard plans
    const higherStandardPlans = standardPlans.filter(p => (p.size ?? 0) > (current.size ?? 0));
    
    // Always add custom plan to upgrade options
    const higher = customPlan 
        ? [...higherStandardPlans, customPlan] 
        : higherStandardPlans;

    const start = billingData.plan_startdate ? new Date(billingData.plan_startdate) : null;
    const end = billingData.plan_enddate ? new Date(billingData.plan_enddate) : null;

    let remaining: number | null = null;
    if (end) {
        const today = new Date();
        const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        const diffMs = endDay.getTime() - todayDay.getTime();
        remaining = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    }

    const showRenew = remaining !== null && remaining <= 5 && remaining >= 0;

    return {
        currentPlan: current,
        higherPlans: higher,
        periodStart: start,
        endDate: end,
        daysRemaining: remaining,
        shouldShowRenew: showRenew,
    };
}, [billingData]);

    const storageAllocatedTb = billingData?.plan_size ?? 0;
    const bandwidthAllocatedTb = billingData?.bandwidth_allocated ?? 0;

    // Bandwidth/Egress calculations (in TB)
    const bandwidthUsedTb = bandwidthUsed; // Already in TB from API
    const bandwidthRemainingTb = Math.max(bandwidthAllocatedTb - bandwidthUsedTb, 0);
    const bandwidthPercentage =
        bandwidthAllocatedTb > 0
            ? Math.round((bandwidthUsedTb / bandwidthAllocatedTb) * 100)
            : 0;

    // Donut chart stroke calculations
    const circleRadius = 40;
    const circleCircumference = 2 * Math.PI * circleRadius;

    const handleRenewOrUpgrade = (planName: string) => {
    if (planName === "Need A Custom Plan?") {
        window.open("https://zataai.freshdesk.com/support/tickets/new", "_blank");
    } else {
        const params = new URLSearchParams({ name: planName });
        router.push(`/billing/checkout?${params.toString()}`);
    }
};

    const formatInvoiceDate = (isoString?: string | null) => {
        if (!isoString) {
            return { date: "-", time: "" };
        }

        const d = new Date(isoString);
        if (Number.isNaN(d.getTime())) {
            return { date: isoString, time: "" };
        }

        const date = d.toLocaleDateString("en-US", {
            month: "short", // Jul
            day: "2-digit", // 25
            year: "numeric", // 2024
        });

        const time = d.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true, // 08:55 AM
        });

        return { date, time };
    };

    const handleSendInvoice = async (invoice: BillingDataInvoice) => {
        const record = invoice as {
            id?: number;
        };
        const invoiceId = record.id;
        if (!invoiceId) {
            toast.error("Unable to determine invoice ID for this record.");
            return;
        }
        try {
            setSendingInvoiceId(invoiceId);
            const response = await getInvoice(invoiceId);

            if (!response.success) {
                toast.error(
                    response.message || "Unable to send invoice. Please try again."
                );
                return;
            }

            toast.success(
                response.message || "Invoice will be sent to your email address."
            );
        } catch (err) {
            const message =
                err instanceof Error ? err.message : "Unable to send invoice.";
            toast.error(message);
        } finally {
            setSendingInvoiceId(null);
        }
    };

    const sortedInvoices = useMemo(() => {
        const invoices =
            billingState.data?.billingTransactions?.invoice ?? [];

        return [...invoices].sort((a, b) => {
            const aTime = a.created_at
                ? new Date(a.created_at).getTime()
                : 0;
            const bTime = b.created_at
                ? new Date(b.created_at).getTime()
                : 0;

            return bTime - aTime;
        });
    }, [billingState.data?.billingTransactions?.invoice]);


    if (billingState.loading) {
    return (
        <div className="mx-auto w-full max-w-8xl px-4 py-8 md:py-12 space-y-5 animate-pulse">

            {/* Top Stats */}
            <div className="grid gap-4 md:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="rounded-lg border bg-white p-6 space-y-3">
                        <div className="h-3 w-24 bg-slate-200 rounded" />
                        <div className="h-8 w-28 bg-slate-200 rounded" />
                        <div className="h-5 w-20 bg-slate-200 rounded-full" />
                    </div>
                ))}
            </div>

            {/* Plan + Bandwidth */}
            <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">

                {/* Current Plan */}
                <div className="rounded-lg border overflow-hidden">
                    <div className="p-6 bg-slate-200 space-y-4">
                        <div className="h-3 w-32 bg-slate-300 rounded" />
                        <div className="h-7 w-48 bg-slate-300 rounded" />
                        <div className="h-4 w-40 bg-slate-300 rounded" />

                        <div className="grid grid-cols-2 gap-4 mt-6">
                            <div className="h-10 bg-slate-300 rounded" />
                            <div className="h-10 bg-slate-300 rounded" />
                        </div>
                    </div>

                    <div className="p-6 space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="h-6 bg-slate-200 rounded" />
                            <div className="h-6 bg-slate-200 rounded" />
                        </div>
                        <div className="h-20 bg-slate-200 rounded-lg" />
                    </div>
                </div>

                {/* Bandwidth */}
                <div className="rounded-lg border p-6 space-y-6">
                    <div className="h-6 w-40 bg-slate-200 rounded" />
                    <div className="mx-auto h-48 w-48 rounded-full bg-slate-200" />
                    <div className="space-y-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="flex justify-between">
                                <div className="h-4 w-32 bg-slate-200 rounded" />
                                <div className="h-4 w-20 bg-slate-200 rounded" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Upgrade Plans */}
            <div>
                <div className="h-6 w-48 bg-slate-200 rounded mb-4" />
                <div className="grid gap-4 md:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="rounded-lg border p-6 space-y-4">
                            <div className="h-6 w-32 bg-slate-200 rounded" />
                            <div className="h-4 w-24 bg-slate-200 rounded" />
                            <div className="h-10 w-full bg-slate-200 rounded" />
                        </div>
                    ))}
                </div>
            </div>

            {/* Transactions */}
            <div className="rounded-lg border">
                <div className="border-b p-6 space-y-2">
                    <div className="h-6 w-40 bg-slate-200 rounded" />
                    <div className="h-4 w-56 bg-slate-200 rounded" />
                </div>

                <div className="divide-y">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="grid grid-cols-6 gap-4 px-6 py-4"
                        >
                            <div className="h-4 w-24 bg-slate-200 rounded" />
                            <div className="h-4 w-32 bg-slate-200 rounded" />
                            <div className="h-4 w-20 bg-slate-200 rounded" />
                            <div className="h-4 w-28 bg-slate-200 rounded" />
                            <div className="h-5 w-20 bg-slate-200 rounded-full" />
                            <div className="h-8 w-28 bg-slate-200 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}


    if (billingState.error) {
        return (
            <div className='flex min-h-[70vh] items-center justify-center'>
                <Card className='max-w-lg border-red-200 bg-red-50/70 text-red-900'>
                    <CardHeader className='flex flex-row items-center gap-2'>
                        <AlertCircle className='h-5 w-5' />
                        <CardTitle className='text-base'>
                            Unable to load billing dashboard
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className='text-sm'>{billingState.error}</p>
                        <Button
                            type='button'
                            variant='outline'
                            className='mt-4'
                            onClick={() => {
                                window.location.reload();
                            }}
                        >
                            <RefreshCw className='mr-2 h-4 w-4' />
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-8xl px-4 py-8 md:py-12 space-y-5">

            {/* Top Stats Cards */}
            <div className='grid gap-4 md:grid-cols-4'>
                <Card className='border-2 border-green-200 bg-linear-to-br from-green-50 to-white shadow-sm'>
                    <CardContent className='pt-4'>
                        <div className='flex items-start justify-between'>
                            <div className='flex-1'>
                                <p className='text-sm font-medium text-gray-500'>
                                    Account Status
                                </p>
                                <p className='mt-2 text-3xl font-bold text-gray-900 leading-tight'>
                                    {billingData?.account_status ?? "Active"}
                                </p>
                            </div>
                            <div className='flex h-12 w-12 mt-4 items-center justify-center rounded-full bg-green-100'>
                                <CheckCircle2 className='h-6 w-6 text-green-600' />
                            </div>
                        </div>
                        <Badge className='mt-2 bg-green-100 text-green-700 text-sm hover:bg-green-100'>
                            ACTIVE
                        </Badge>
                    </CardContent>
                </Card>

                <Card className='border-2 border-violet-200 bg-linear-to-br from-violet-50 to-white shadow-sm'>
                    <CardContent className='pt-4'>
                        <div className='flex items-start justify-between'>
                            <div className='flex-1'>
                                <p className='text-sm font-medium text-gray-500'>
                                    Storage Allocated
                                </p>
                                <p className='mt-2 text-3xl font-bold text-gray-900 leading-tight'>
                                    {storageAllocatedTb} TB
                                </p>
                            </div>
                            <div className='flex h-12 w-12 mt-4 items-center justify-center rounded-full bg-violet-100'>
                                <Database className='h-6 w-6 text-violet-600' />
                            </div>
                        </div>
                        <div className='mt-2 flex items-center gap-1 text-sm text-violet-600'>
                            <ArrowRight className='h-3 w-3 -rotate-45' />
                            <span>Upgrade available</span>
                        </div>
                    </CardContent>
                </Card>

                <Card className='border-2 border-blue-200 bg-linear-to-br from-blue-50 to-white shadow-sm'>
                    <CardContent className='pt-4'>
                        <div className='flex items-start justify-between'>
                            <div className='flex-1'>
                                <p className='text-sm font-medium text-gray-500'>
                                    Storage Used
                                </p>
                                <p className='mt-2 text-3xl font-bold text-gray-900 leading-tight'>
                                    {billingData?.storage_used ?? "-"}
                                </p>
                            </div>
                            <div className='flex h-12 w-12 mt-4 items-center justify-center rounded-full bg-blue-100'>
                                <PieChart className='h-6 w-6 text-blue-600' />
                            </div>
                        </div>
                        {/* <Badge className='mt-3 bg-blue-100 text-blue-700 hover:bg-blue-100'>
                                {usagePercentage}%
                            </Badge> */}
                    </CardContent>
                </Card>

                <Card className='border-2 border-orange-200 bg-linear-to-br from-orange-50 to-white shadow-sm'>
                    <CardContent className='pt-4'>
                        <div className='flex items-start justify-between'>
                            <div className='flex-1'>
                                <p className='text-sm font-medium text-gray-500'>
                                    Next Billing
                                </p>
                                <p className='mt-2 text-3xl font-bold text-gray-900 leading-tight'>
                                    {endDate
                                        ? endDate.toLocaleDateString(
                                            "en-US",
                                            {
                                                day: "numeric",
                                                month: "short",
                                                year: "numeric",
                                            }
                                        )
                                        : "N/A"}
                                </p>
                            </div>
                            <div className='flex h-12 w-12 mt-4 items-center justify-center rounded-full bg-orange-100'>
                                <Calendar className='h-6 w-6 text-orange-600' />
                            </div>
                        </div>
                        {daysRemaining !== null && daysRemaining >= 0 && (
                            <Badge className='mt-2 bg-orange-100 text-orange-700 text-sm hover:bg-orange-100'>
                                {daysRemaining} DAYS
                            </Badge>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Current Plan and Storage Usage */}
            <div className='mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]'>
                {/* Current Plan Card */}
                {currentPlan && (
                    <Card className='overflow-hidden shadow-lg py-0'>
                        <div className='bg-linear-to-r from-violet-600 to-violet-700 p-6 text-white'>
                            <div className='flex items-start justify-between'>
                                <div className='flex-1'>
                                    <p className='font-medium text-[16px] leading-[24px] tracking-[0]'>
                                        Current Plan
                                    </p>
                                    <h2 className='mt-2 font-semibold text-[28px] leading-[100%] tracking-[0]'>
                                        {currentPlan.name}
                                    </h2>
                                    <p className='mt-2 font-medium text-[16px] leading-[24px] tracking-[0]'>
                                        Great for small teams
                                    </p>
                                </div>
                                <div className='flex h-14 w-14 items-center justify-center rounded-full bg-white/20'>
                                    <Users className='h-7 w-7' />
                                </div>
                            </div>

                            <div className='mt-6 grid grid-cols-2 gap-4'>
                                <div>
                                    <p className='font-medium text-[16px] leading-[24px] tracking-[0]'>
                                        Monthly Price
                                    </p>
                                    <p className='mt-2 font-semibold text-[28px] leading-[100%] tracking-[0]'>
                                        ₹{currentPlan.price}
                                    </p>
                                </div>
                                <div>
                                    <p className='font-medium text-[16px] leading-[24px] tracking-[0]'>
                                        Storage
                                    </p>
                                    <p className='mt-2 font-semibold text-[28px] leading-[100%] tracking-[0]'>
                                        {currentPlan.size} TB
                                    </p>
                                </div>
                            </div>
                        </div>

                        <CardContent className='bg-white p-6'>
                            <div className='grid grid-cols-2 gap-4 text-sm'>
                                <div>
                                    <p className='font-medium text-[16px] leading-[24px] tracking-[0] text-[#7A8093]'>
                                        Period Start
                                    </p>
                                    <p className='mt-2 font-semibold text-[20px] leading-[100%] tracking-[0] text-[#20232C]'>
                                        {periodStart
                                            ? periodStart.toLocaleDateString(
                                                "en-US",
                                                {
                                                    month: "short",
                                                    day: "numeric",
                                                    year: "numeric",
                                                }
                                            )
                                            : "Not available"}
                                    </p>
                                </div>
                                <div>
                                    <p className='font-medium text-[16px] leading-[24px] tracking-[0] text-[#7A8093]'>
                                        End Date
                                    </p>
                                    <p className='mt-2 font-semibold text-[20px] leading-[100%] tracking-[0] text-[#20232C]'>
                                        {endDate
                                            ? endDate.toLocaleDateString(
                                                "en-US",
                                                {
                                                    month: "short",
                                                    day: "numeric",
                                                    year: "numeric",
                                                }
                                            )
                                            : "Not available"}
                                    </p>
                                </div>
                            </div>

                            {shouldShowRenew && (
                                <div className='mt-6 rounded-lg border-2 border-orange-200 bg-orange-50 p-4'>
                                    <div className='flex items-start gap-3'>
                                        <AlertCircle className='h-5 w-5 shrink-0 text-orange-600' />
                                        <div className='flex-1'>
                                            <p className='font-semibold text-orange-900'>
                                                Renewal Due in{" "}
                                                {daysRemaining} Day
                                                {daysRemaining === 1
                                                    ? ""
                                                    : "s"}
                                            </p>
                                            <p className='mt-1 text-sm text-orange-700'>
                                                Your plan expires on{" "}
                                                {endDate?.toLocaleDateString(
                                                    "en-US",
                                                    {
                                                        month: "long",
                                                        day: "numeric",
                                                        year: "numeric",
                                                    }
                                                )}
                                                . Renew now to avoid service
                                                interruption.
                                            </p>
                                        </div>
                                    </div>
                                    <div className='mt-4 flex gap-2'>
                                        <Button
                                            className='bg-violet-600 hover:bg-violet-700'
                                            onClick={() =>
                                                handleRenewOrUpgrade(
                                                    currentPlan.name
                                                )
                                            }
                                        >
                                            <RefreshCw className='mr-2 h-4 w-4' />
                                            Renew Now
                                        </Button>
                                        <Button variant='ghost' size='icon'>
                                            <X className='h-4 w-4' />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}

                {/* Bandwidth Egress Card */}
                <Card className='shadow-lg'>
                    <CardHeader>
                        <div className='flex items-center gap-3'>
                            <TrendingUp className='h-8 w-8 text-violet-600' />
                            <CardTitle className='font-semibold text-xl sm:text-2xl md:text-[28px] text-[#20232C]'>
                                Egress
                            </CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className='space-y-6'>
                        <div className='relative mx-auto h-48 w-48'>
                            <svg
                                viewBox='0 0 100 100'
                                className='h-full w-full'
                            >
                                {/* Background circle - allocated capacity */}
                                <circle
                                    cx='50'
                                    cy='50'
                                    r='40'
                                    fill='none'
                                    stroke='#e5e7eb'
                                    strokeWidth='20'
                                />
                                {/* Used portion */}
                                <circle
                                    cx='50'
                                    cy='50'
                                    r='40'
                                    fill='none'
                                    stroke='#8b5cf6'
                                    strokeWidth='20'
                                    strokeDasharray={`${(bandwidthPercentage / 100) * circleCircumference} ${circleCircumference - (bandwidthPercentage / 100) * circleCircumference}`}
                                    strokeDashoffset={circleCircumference * 0.25}
                                    strokeLinecap='round'
                                />
                            </svg>
                            <div className='absolute inset-0 flex flex-col items-center justify-center'>
                                <p className='text-sm sm:text-[15px] md:text-[16px] text-[#7A8093]'>
                                    Used
                                </p>
                                <p className='text-xl font-bold text-slate-900'>
                                    {bandwidthPercentage}%
                                </p>
                            </div>
                        </div>

                        <div className='space-y-3 text-sm'>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-2'>
                                    <span className='h-3 w-3 rounded-full bg-violet-500' />
                                    <span className='mt-0.5 text-sm sm:text-[15px] md:text-[16px] text-[#7A8093]'>
                                       Utilised
                                    </span>
                                </div>
                                <span className='font-semibold text-sm sm:text-[15px] md:text-base text-slate-900'>
                                    {bandwidthUsedTb.toFixed(2)} TB
                                </span>
                            </div>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-2'>
                                    <span className='h-3 w-3 rounded-full bg-emerald-500' />
                                    <span className='mt-0.5 text-sm sm:text-[15px] md:text-[16px] text-[#7A8093]'>
                                        Remaining
                                    </span>
                                </div>
                                <span className='font-semibold text-sm sm:text-[15px] md:text-base text-slate-900'>
                                    {bandwidthRemainingTb.toFixed(2)} TB
                                </span>
                            </div>
                            <div className='flex items-center justify-between'>
                                <div className='flex items-center gap-2'>
                                    <span className='h-3 w-3 rounded-full bg-blue-500' />
                                    <span className='mt-0.5 text-sm sm:text-[15px] md:text-[16px] text-[#7A8093]'>
                                        Allocated
                                    </span>
                                </div>
                                <span className='font-semibold text-sm sm:text-[15px] md:text-base text-slate-900'>
                                    {bandwidthAllocatedTb.toFixed(2)} TB
                                </span>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Upgrade Plans */}
            {higherPlans.length > 0 && (
                <div>
                    <div className='mb-4 flex items-center justify-between mt-8 ml-2'>
                        <div>
                            <h2 className='font-semibold text-xl sm:text-2xl md:text-[28px] text-[#20232C]'>
                                Upgrade Your Plan
                            </h2>
                            <p className='font-medium text-[16px] leading-[24px] tracking-[0] text-[#7A8093] mt-1'>
                                Get more storage and advanced features
                            </p>
                        </div>
                    </div>

                    <div className='grid gap-5 md:grid-cols-3 py-2'>
                        {higherPlans.map(plan => (
                            <PlanCard
                                key={plan.name}
                                plan={plan}
                                buttonLabel={plan.name === "Need A Custom Plan?" ? "Contact Sales" : `Upgrade to ${plan.name} Plan`}
                                onSelect={selected =>
                                    handleRenewOrUpgrade(selected.name)
                                }
                            />
                        ))}
                    </div>
                </div>
            )}

            {/* Transaction History */}
            <Card className='shadow-lg mt-8'>
                <CardHeader className='border-b -mb-8'>
                    <div className='flex items-center justify-between'>
                        <div>
                            <CardTitle className='font-semibold text-xl sm:text-2xl md:text-[28px] text-[#20232C]'>
                                Transaction History
                            </CardTitle>
                            <p className='mt-1 font-medium text-[16px] leading-[24px] tracking-[0] text-[#7A8093]'>
                                View your billing invoices
                            </p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className='p-0'>
                    {billingState.loading ? (
                        <div className='flex items-center justify-center p-8'>
                            <div className='flex items-center gap-2 text-sm text-muted-foreground'>
                                <Loader2 className='h-4 w-4 animate-spin' />
                                <span>Loading transactions…</span>
                            </div>
                        </div>
                    ) : sortedInvoices.length === 0 ? (
                        <div className='p-8 text-center'>
                            <p className='text-sm text-muted-foreground'>
                                No transactions found yet.
                            </p>
                        </div>
                    ) : (
                       <div className='overflow-x-auto'>
                            <table className='w-full mt-2'>
                                <thead className='border-b bg-slate-50'>
                                    <tr>
                                        <th className='px-6 py-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Date
                                        </th>
                                        <th className='px-6 py-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Plan
                                        </th>
                                        <th className='px-6 py-4  text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Amount
                                        </th>
                                        <th className='px-6 py-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Payment Method
                                        </th>
                                        <th className='px-6 py-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Status
                                        </th>
                                        <th className='px-8 py-4 text-left text-sm sm:text-base font-semibold leading-none tracking-normal text-[#23272E] uppercase'>
                                            Invoice
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className='divide-y divide-slate-200 bg-white'>
                                    {sortedInvoices.map((inv: BillingDataInvoice) => (
                                        <tr
                                            key={inv.id}
                                            className='hover:bg-slate-50'
                                        >
                                            <td className='px-6 py-4 text-sm text-slate-900'>
                                                {(() => {
                                                    const { date, time } =
                                                        formatInvoiceDate(
                                                            inv.created_at
                                                        );
                                                    return (
                                                        <>
                                                            <p className='text-xs sm:text-sm md:text-base font-semibold text-[#23272E]'>
                                                                {date}
                                                            </p>
                                                            {time && (
                                                                <p className='text-xs sm:text-sm font-medium text-gray-600'>
                                                                    {time}
                                                                </p>
                                                            )}
                                                        </>
                                                    );
                                                })()}
                                            </td>

                                            <td className='px-6 py-4 text-sm'>
                                                {(() => {
                                                    const subtotalValue =
                                                        inv.subtotal
                                                            ? Number(
                                                                inv.subtotal
                                                            )
                                                            : NaN;
                                                    const matchedPlan =
                                                        !Number.isNaN(
                                                            subtotalValue
                                                        )
                                                            ? prepaidPlans.find(
                                                                plan =>
                                                                    plan.price ===
                                                                    subtotalValue
                                                            )
                                                            : undefined;

                                                    const planName =
                                                        matchedPlan?.name ??
                                                        currentPlan?.name ??
                                                        "Standard Plan";
                                                    const planSizeTb =
                                                        matchedPlan?.size ??
                                                        storageAllocatedTb;

                                                    return (
                                                        <div>
                                                            <p className='text-xs sm:text-sm md:text-base font-semibold text-[#23272E]'>
                                                                {planName}
                                                            </p>
                                                            <p className='text-xs sm:text-sm font-medium text-gray-600'>
                                                                {planSizeTb.toFixed(
                                                                    2
                                                                )}{" "}
                                                                TB Storage
                                                            </p>
                                                        </div>
                                                    );
                                                })()}
                                            </td>
                                            <td className='px-6 py-4 text-sm'>
                                                <p className='text-xs sm:text-sm md:text-base font-semibold text-[#23272E]'>
                                                    {inv.total !== null
                                                        ? `₹${inv.total}`
                                                        : "—"}
                                                </p>
                                                <p className='text-xs sm:text-sm font-medium text-gray-600'>
                                                    Inc. tax
                                                </p>
                                            </td>
                                            <td className='px-6 py-4 text-xs sm:text-sm md:text-base font-semibold text-[#23272E]'>
                                                {inv.paymentmethod ?? "—"}
                                            </td>
                                            <td className='px-6 py-4'>
                                                <Badge className='bg-green-100 text-green-700 hover:bg-green-100 text-xs sm:text-sm md:text-base'>
                                                    ✓ {inv.status ?? "Paid"}
                                                </Badge>
                                            </td>
                                            <td className='px-6 py-4'>
                                                <Button
                                                    variant='ghost'
                                                    size='sm'
                                                    className='text-violet-600 hover:text-violet-700 cursor-pointer text-xs sm:text-sm md:text-base font-semibold'
                                                    disabled={
                                                        !inv.id ||
                                                        sendingInvoiceId ===
                                                        inv.id
                                                    }
                                                    onClick={() =>
                                                        handleSendInvoice(
                                                            inv
                                                        )
                                                    }
                                                >
                                                    {sendingInvoiceId ===
                                                        inv.id ? (
                                                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                                    ) : (
                                                        <Send className='mr-2 h-4 w-4' />
                                                    )}
                                                    Send invoice
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
