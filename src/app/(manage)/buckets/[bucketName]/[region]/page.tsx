import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type { Session } from "next-auth";
import BucketObjectsClient from "@/components/buckets/bucket-objects-client";

type PageProps = {
    params: Promise<{ bucketName: string; region: string }>;
};

interface ExtendedSession extends Session {
    userId?: string;
}

export default async function BucketObjectsPage({ params }: PageProps) {
    const { bucketName, region } = await params;

    const session = await getServerSession(authOptions);
    const userId = (session as ExtendedSession)?.userId as string | undefined;

    if (!userId) {
        redirect("/signin");
    }

    return (
        <BucketObjectsClient
            bucketName={bucketName}
            userId={userId}
            region={region}
        />
    );
}
