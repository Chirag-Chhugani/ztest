import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { BillingPlansClient } from "@/components/billing/billing-plans-client";
import type { UserStatusResponse } from "@/lib/services/billing-service";
import { redirect } from "next/navigation";

async function getUserStatusOnServer(): Promise<UserStatusResponse | null> {
    try {
        const session = await getServerSession(authOptions);
        if (!session?.userId || !session.accessToken) {
            return null;
        }

        const base = process.env.SERVER_BASE_URL;
        if (!base) {
            return null;
        }

        const origin = base.replace(/\/$/, "");
        const upstreamUrl = `${origin}/api/region-access/${encodeURIComponent(
            session.userId
        )}`;
        const authHeader = `Bearer ${session.accessToken}`;

        const res = await fetch(upstreamUrl, {
            headers: { authorization: authHeader },
            cache: "no-store",
        });
        if (!res.ok) {
            return null;
        }

        return (await res.json()) as UserStatusResponse;
    } catch {
        return null;
    }
}

export default async function BillingPage() {
    const status = await getUserStatusOnServer();
    const idr = status?.idr ?? null;
    const trial = status?.trial ?? null;

    const trialActive = Boolean(trial?.active);
    const trialCreatedAt = trial?.createdAt ?? null;

    const idrAllowed = Boolean(idr?.allowed);
    const idrReason = idr?.reason?.toLowerCase() ?? "";
    const isActiveForNow = idrReason.includes("active");

    const shouldShowDashboard = idrAllowed && isActiveForNow && !trialActive;

    if (shouldShowDashboard) {
        redirect("/billing/dashboard"); // or whatever your billing dashboard path is
    }

    return (
        <BillingPlansClient
            trialActive={trialActive}
            trialCreatedAt={trialCreatedAt}
        />
    );
}
