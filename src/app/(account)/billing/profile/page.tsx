import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { prepaidPlans } from "@/lib/billing/plans";
import { BillingProfileClient } from "@/components/billing/billing-profile-client";
import { getBillingProfileServer } from "@/lib/server/billing";
import { authOptions } from "@/lib/auth-options";

type BillingProfilePageSearchParams = {
    name?: string;
    edit?: string;
};

type BillingProfilePageProps = {
    searchParams: Promise<BillingProfilePageSearchParams>;
};

export default async function BillingProfilePage({
    searchParams,
}: BillingProfilePageProps) {
    const { name: planName, edit } = await searchParams;
    const isEditMode = edit === "1";

    if (!planName) {
        redirect("/billing");
    }

    const plan = prepaidPlans.find((p) => p.name === planName);

    if (!plan) {
        redirect("/billing");
    }

    const session = await getServerSession(authOptions);
    const userEmail = session?.user?.email ?? undefined;

    const existingProfile = await getBillingProfileServer();

    if (!isEditMode && existingProfile) {
        const params = new URLSearchParams({ name: planName });
        redirect(`/billing/checkout?${params.toString()}`);
    }

    return (
        <BillingProfileClient
            initialPlan={{
                name: plan.name,
                size: plan.size,
                price: plan.price,
            }}
            userEmail={userEmail}
            existingProfile={isEditMode ? existingProfile ?? undefined : undefined}
        />
    );
}
