// app/(manage)/subusers/[subuser]/buckets/[bucketName]/[region]/page.tsx
export const dynamic = "force-dynamic";

import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import BucketAcessRulesManager from "@/components/sub-user/bucket-acess-rules-manager";

interface PageProps {
  params: Promise<{
    subuser: string;
    bucketName: string;
    region: string;
  }>;
}

export default async function BucketPermissionsPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);

  // 🔒 Auth guard
  if (!session?.userId) {
    redirect("/signin");
  }

  const { subuser: subuserUsername, bucketName ,region } = await params;

  if (!subuserUsername || !bucketName || !region) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <BucketAcessRulesManager
        rootUserId={session.userId}
        subuserUsername={subuserUsername}
        bucketName={bucketName}
        region={region}
      />
    </div>
  );
}