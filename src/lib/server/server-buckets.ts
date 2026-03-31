// lib/server-buckets.ts
import { env } from "@/lib/env";

export async function fetchUserBuckets(
  userId: string,
  region: string,
  accessToken: string
): Promise<string[]> {
  const base = env.SERVER_BASE_URL?.replace(/\/$/, "");
  if (!base) throw new Error("SERVER_BASE_URL not configured");

  const storageTLD = process.env.STORAGE_BASE_TLD ?? "zata.ai";

  const upstreamUrl = `${base}/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets?t=${Date.now()}`;

  const res = await fetch(upstreamUrl, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!res.ok) throw new Error(`Failed to fetch buckets for region ${region}`);

  const json = await res.json();

  if (!Array.isArray(json.buckets)) {
    throw new Error(`Invalid bucket data for region ${region}`);
  }

  return (json.buckets as { name: string }[]).map(
    (b) => `${b.name}.${region}.${storageTLD}`
  );
}