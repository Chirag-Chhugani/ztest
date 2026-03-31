export const dynamic = "force-dynamic";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { redirect } from "next/navigation";
import type { Session } from "next-auth";
import PoliciesClient from "@/components/policies/policies-client";


interface ExtendedSession extends Session {
    userId?: string;
    accessToken?: string;
}

export default async function PoliciesPage() {
  

    const session = (await getServerSession(
            authOptions
        )) as ExtendedSession | null;

     if (!session?.userId) {
        redirect("/signin");
    }

  return (
    <PoliciesClient userId={session.userId} />
  );
}
