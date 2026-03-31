// app/buckets/page.tsx
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import BucketsTable from "@/components/buckets/bucket-table";
import type { Session } from "next-auth";

// Extend the Session type to include your custom properties
interface ExtendedSession extends Session {
    userId?: string;
    accessToken?: string;
}

function getUserPrefix(session: Session): string {
    const preferredUsername = session?.user?.preferred_username;
    return (preferredUsername || "zata").substring(0, 4).toLowerCase();
}

export default async function BucketsPage() {
    const session = (await getServerSession(
        authOptions
    )) as ExtendedSession | null;

    if (!session?.userId) {
        redirect("/signin");
    }

    const userPrefix = getUserPrefix(session);
    const regions = ["idr01"];

    return (
        <div className='space-y-6 pb-16'>
            <BucketsTable
                userId={session.userId}
                userPrefix={userPrefix}
                regions={regions}
            />
        </div>
    );
}
