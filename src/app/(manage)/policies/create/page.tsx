import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth-options";
import CreatePolicyPage from "@/components/policies/CreatePolicyPage";
import type { Session } from "next-auth";

interface ExtendedSession extends Session {
  userId?: string;
}

export default async function CreatePolicyRoute() {
  const session = (await getServerSession(authOptions)) as ExtendedSession | null;
  
  if (!session?.userId) {
    redirect("/signin");
  }

  return <CreatePolicyPage userId={session.userId} />;
}
