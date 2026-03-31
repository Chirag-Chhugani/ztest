import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import type { Session } from "next-auth";
import ObjectExplorerClient from "@/components/media/object-explorer-client";

type PageProps = {
    params: Promise<{ bucketName: string; region: string }>;
};

interface ExtendedSession extends Session {
    userId?: string;
    accessToken?: string;
}

export default async function MediaBucketPage({ params }: PageProps) {
    const { bucketName, region } = await params;

    const session = (await getServerSession(
        authOptions
    )) as ExtendedSession | null;
    const userId = session?.userId;

    if (!userId) {
        redirect("/signin");
    }

    return (
        <ObjectExplorerClient
            userId={userId}
            bucketName={bucketName}
            region={region}
        />

    );
}
