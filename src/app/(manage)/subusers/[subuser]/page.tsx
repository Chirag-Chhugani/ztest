// app/(manage)/subusers/[subuser]/page.tsx
export const dynamic = "force-dynamic";

import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import SubuserDetails from "@/components/sub-user/subuser-details";

interface PageProps {
  params: Promise<{
    subuser: string;
  }>;
}

export default async function SubuserPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);

  // 🔒 Auth guard
  if (!session?.userId) {
    redirect("/signin");
  }

  const { subuser: subuserUsername } = await params;

  if (!subuserUsername) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <SubuserDetails
        userId={session.userId}
        subuserUsername={subuserUsername}
      />
    </div>
  );
}
