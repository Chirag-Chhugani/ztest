export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type { Session } from "next-auth";
import PreviewManagerClient from "@/components/media/preview-manager-client";

interface ExtendedSession extends Session {
    userId?: string;
    accessToken?: string;
}

export default async function PreviewManager() {
    const session = (await getServerSession(
        authOptions
    )) as ExtendedSession | null;

    if (!session?.userId) {
        redirect("/signin");
    }

    // Keep regions focused (disable problematic ones if needed)
    const regions = ["idr01" /*, "bom01"*/];

    return (
        <PreviewManagerClient
            userId={session.userId}
            regions={regions}
        />
    );
}
