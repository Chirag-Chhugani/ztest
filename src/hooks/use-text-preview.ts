import { useQuery } from "@tanstack/react-query";

export type TextPreview = {
    text: string;
    truncated: boolean;
    encoding?: string;
};

function parseCharset(contentType?: string | null): string | undefined {
    if (!contentType) return undefined;
    const m = /charset=([^;]+)/i.exec(contentType);
    return m?.[1]?.trim();
}

export function useTextPreview(
    href: string | undefined,
    opts?: { maxBytes?: number; enabled?: boolean }
) {
    const max = Math.max(1, opts?.maxBytes ?? 1_048_576); // 1 MB default
    const enabled = Boolean(href && (opts?.enabled ?? true));

    return useQuery<TextPreview, Error>({
        queryKey: ["textPreview", href, max],
        enabled,
        queryFn: async () => {
            if (!href) throw new Error("No href provided");
            const res = await fetch(href, {
                headers: { Range: `bytes=0-${max - 1}` },
                cache: "no-store",
            });

            // Accept both 206 and 200; some backends may ignore Range.
            const buf = await res.arrayBuffer();
            const length = buf.byteLength;
            const contentType = res.headers.get("content-type");
            const charset = parseCharset(contentType) || "utf-8";
            let text: string;
            try {
                const decoder = new TextDecoder(charset, { fatal: false });
                text = decoder.decode(buf);
            } catch {
                const decoder = new TextDecoder("utf-8");
                text = decoder.decode(buf);
            }

            let truncated = false;
            const contentRange = res.headers.get("content-range");
            if (contentRange) {
                // bytes start-end/total
                const m = /bytes\s+(\d+)-(\d+)\/(\d+)/i.exec(contentRange);
                if (m) {
                    const end = Number(m[2]);
                    const total = Number(m[3]);
                    const returned = end + 1; // inclusive
                    truncated = returned < total;
                }
            } else if (length >= max) {
                truncated = true;
            }

            return { text, truncated, encoding: charset };
        },
        staleTime: 60_000,
        refetchOnWindowFocus: false,
    });
}
