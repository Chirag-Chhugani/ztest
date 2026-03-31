import { redirect } from "next/navigation";
import { prepaidPlans } from "@/lib/billing/plans";
import { BillingCheckoutClient } from "@/components/billing/billing-checkout-client";
import {
    calculateProratedPlanServer,
    getBillingProfileServer,
} from "@/lib/server/billing";

type BillingCheckoutPageSearchParams = {
    name?: string;
};

type BillingCheckoutPageProps = {
    searchParams: Promise<BillingCheckoutPageSearchParams>;
};

export default async function BillingCheckoutPage({
    searchParams,
}: BillingCheckoutPageProps) {
    const { name: planName } = await searchParams;

    if (!planName) {
        redirect("/billing");
    }

    const plan = prepaidPlans.find((p) => p.name === planName);

    if (!plan) {
        redirect("/billing");
    }
    
    if (plan.isCustom || plan.size === null || plan.price === null) {
        redirect("/billing");
    }

    const billingProfile = await getBillingProfileServer();

    if (!billingProfile) {
        const params = new URLSearchParams({ name: planName });
        redirect(`/billing/profile?${params.toString()}`);
    }

    const proration = await calculateProratedPlanServer({
        planSize: plan.size,
        planName: plan.name,
    });

    return (
        <BillingCheckoutClient
            initialPlan={{
                name: plan.name,
                size: plan.size,
                price: plan.price,
            }}
            billingProfile={billingProfile}
            proration={proration}
            loading={false}
            error={null}
        />
    );
}
