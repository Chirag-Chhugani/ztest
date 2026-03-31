// app/(manage)/subusers/page.tsx
export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type { Session } from "next-auth";
import { SubusersTable } from "@/components/sub-user/subuser-list";

interface ExtendedSession extends Session {
  userId?: string;
}

export default async function SubUsers() {
  const session = (await getServerSession(authOptions)) as ExtendedSession | null;

  if (!session?.userId) {
    redirect("/signin");
  }

  return (
    <div>
      <SubusersTable userId={session.userId} />
    </div>
  );
}


