"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Globe2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { type PrepaidPlan, prepaidPlans } from "@/lib/billing/plans";
import PlanCard from "./plan-card";

type RegionOption = {
    id: "idr" | "bom";
    label: string;
};

const REGION_OPTIONS: RegionOption[] = [
    { id: "idr", label: "Indore" },
    // { id: "bom", label: "Bombay" },
];

const TRIAL_DURATION_DAYS = 14;

const getTrialEndDate = (createdAt: string) => {
    const start = new Date(createdAt);
    if (Number.isNaN(start.getTime())) return null;
    const end = new Date(start);
    end.setDate(end.getDate() + TRIAL_DURATION_DAYS);
    return end;
};

type BillingPlansClientProps = {
    trialActive?: boolean;
    trialCreatedAt?: string | null;
};

export function BillingPlansClient({
    trialActive,
    trialCreatedAt,
}: BillingPlansClientProps) {
    const [selectedRegion, setSelectedRegion] =
        useState<RegionOption["id"]>("idr");
    const router = useRouter();

    const selectedRegionLabel = useMemo(
        () =>
            REGION_OPTIONS.find((region) => region.id === selectedRegion)
                ?.label ?? "Indore",
        [selectedRegion],
    );

    const trialEndDate =
        trialCreatedAt != null ? getTrialEndDate(trialCreatedAt) : null;

    const handlePlanSelect = (plan: PrepaidPlan) => {
        const params = new URLSearchParams({ name: plan.name });
        router.push(`/billing/profile?${params.toString()}`);
    };

    return (
        <div className="mx-auto w-full max-w-8xl space-y-10 px-4 py-8 md:py-12">
            <section className="relative overflow-hidden rounded-3xl bg-linear-to-r from-indigo-700 via-violet-700 to-purple-600 px-6 py-10 text-white shadow-xl lg:px-10 lg:py-12">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.2)_0,transparent_60%)]" />
                <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
                    <div className="max-w-xl space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
                            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                            Trusted secure object storage
                        </div>
                        <div className="space-y-2">
                            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                                Secure S3 Object Storage Built for Scale
                            </h1>   
                            <p className="text-sm text-indigo-100 sm:text-base">
                                Choose the perfect prepaid plan for your team.
                                Enterprise-grade security, predictable billing,
                                and 99.99% uptime backed by SLAs.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Button
                                type="button"
                                className="cursor-pointer bg-white text-indigo-700 hover:bg-indigo-50"
                                onClick={() => {
                                    const el =
                                        document.getElementById("plans-section");
                                    if (el) {
                                        el.scrollIntoView({
                                            behavior: "smooth",
                                            block: "start",
                                        });
                                    }
                                }}
                            >
                                View Pricing Plans
                                <ArrowRight className="ml-1.5 h-4 w-4" />
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                className="cursor-pointer border-white/40 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                                onClick={() => {
                                    window.open("https://zataai.freshdesk.com/support/tickets/new", "_blank");
                                }}
                            >
                                Contact Sales
                            </Button>
                        </div>
                        <div className="flex flex-wrap gap-4 text-xs text-indigo-100">
                            <div className="flex items-center gap-2 font-medium text-sm">
                                <span className="inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                All systems operational
                            </div>
                            <div className="flex items-center gap-2 font-medium text-sm">
                                <Sparkles className="h-3 w-3" />
                                Prepaid, predictable billing. No hidden fees.
                            </div>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-4 rounded-2xl bg-white/10 p-4 text-sm md:mt-0 md:w-64">
                        <div className="flex items-center gap-2 text-xs font-medium text-white">
                            <Globe2 className="h-4 w-4" />
                            <span>Select your billing region</span>
                        </div>
                        <Select
                            value={selectedRegion}
                            onValueChange={(value) =>
                                setSelectedRegion(value as RegionOption["id"])
                            }
                        >
                            <SelectTrigger className="border-white/30 bg-white/10 text-sm text-white placeholder:text-white/70">
                                <SelectValue placeholder={selectedRegionLabel} />
                            </SelectTrigger>
                            <SelectContent>
                                {REGION_OPTIONS.map((region) => (
                                    <SelectItem
                                        key={region.id}
                                        value={region.id}
                                    >
                                        {region.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-indigo-100/90">
                            Prices shown in your selected region. Prepaid
                            monthly billing in ₹.
                        </p>
                    </div>
                </div>
            </section>

            <section id="plans-section" className="space-y-6">
                <div className="space-y-2 text-center">
                    <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                        Choose Your Perfect Plan
                    </h2>
                    <p className="text-sm text-muted-foreground sm:text-base">
                        Prepaid storage plans designed to grow with your
                        business. No hidden fees.
                    </p>
                </div>

                {trialActive ? (
                    <div className="mx-auto max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:text-sm">
                        <span className="font-medium">Trial active.</span>{" "}
                        Upgrade now to lock in your preferred plan before your
                        trial ends on{" "}
                        <span className="font-semibold">
                            {trialEndDate
                                ? trialEndDate.toLocaleDateString()
                                : "soon"}
                        </span>
                        .
                    </div>
                ) : null}

                <div className="grid gap-5 md:grid-cols-3 lg:grid-cols-3">
                    {prepaidPlans.filter((plan) => !plan.isCustom)
                    .map((plan) => (
                        <PlanCard
                            key={plan.name}
                            plan={plan}
                            onSelect={handlePlanSelect}
                        />
                    ))}
                </div>

                <p className="mb-4 text-center text-sm">
                    Need a custom plan or higher limits?{" "}
                    <button
                        type="button"
                        className="cursor-pointer font-medium text-indigo-600 underline-offset-2 hover:underline"
                        onClick={() => {
                            window.open("https://zataai.freshdesk.com/support/tickets/new", "_blank");
                        }}
                    >
                        Talk to our sales team
                    </button>
                    .
                </p>
            </section>
        </div>
    );
}

