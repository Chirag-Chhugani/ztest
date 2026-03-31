import axios from "axios";

export function buildDownloadUrl(
  userId: string,
  region: string,
  bucket: string,
  key: string,
  opts?: { inline?: boolean }
) {
  const keyPath = key.split("/").map(encodeURIComponent).join("/");
  const base = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucket)}/objects/download/${keyPath}`;
  return opts?.inline ? `${base}?disposition=inline` : base;
}

export function buildHeadUrl(
  userId: string,
  region: string,
  bucket: string,
  key: string
) {
  const keyPath = key.split("/").map(encodeURIComponent).join("/");
  return `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucket)}/objects/head/${keyPath}`;
}

export async function getShareLink(
  userId: string,
  region: string,
  bucket: string,
  key: string,
  opts?: { expiresIn?: number }
): Promise<string> {
  const keyPath = key.split("/").map(encodeURIComponent).join("/");
  const url = `/api/users/${encodeURIComponent(userId)}/regions/${encodeURIComponent(region)}/buckets/${encodeURIComponent(bucket)}/objects/share/${keyPath}`;
  const params = new URLSearchParams();
  if (opts?.expiresIn) params.set("expiresIn", String(opts.expiresIn));

  const res = await axios.get(url + (params.toString() ? `?${params.toString()}` : ""), {
    validateStatus: () => true,
  });
  // Try common shapes: {url}, {link}, or raw text
  if (typeof res.data === "string") return res.data;
  if (res.data?.url) return String(res.data.url);
  if (res.data?.link) return String(res.data.link);
  if (res.data?.Location) return String(res.data.Location);
  throw new Error("Share URL not returned by server");
}
