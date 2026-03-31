export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import AccessKeysList from "@/components/access-keys/access-keys-list";
import type { Session } from "next-auth";
import { authOptions } from "@/lib/auth-options";

// Extend the Session type to include your custom properties
interface ExtendedSession extends Session {
    userId?: string;

}

export default async function AccessKeysPage() {
    const session = (await getServerSession(
        authOptions
    )) as ExtendedSession | null;

    if (!session?.userId) {
        redirect("/signin");
    }

    return (
        <div className='space-y-6 pb-16'>
            <AccessKeysList
                userId={session.userId}
            />
        </div>
    );
}
