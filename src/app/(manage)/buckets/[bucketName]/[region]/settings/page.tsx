export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";

import BucketSettingsClient from "@/components/buckets/bucket-settings-client";

export default async function BucketSettingsPage({
    params,
}: Readonly<{
    params: Promise<{ bucketName: string; region: string }>;
}>) {
    const { bucketName, region } = await params;
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/signin");
    }

    return (
        <BucketSettingsClient
            bucketName={bucketName}
            region={region}
        />
    );
}
