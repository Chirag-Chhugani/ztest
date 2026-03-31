/**
 * Simple in-memory sliding-window rate limiter.
 *
 * Suitable for single-instance Next.js deployments.  For multi-instance setups
 * swap the backing store to Redis / Upstash.
 */

type Entry = { timestamps: number[] };

export class RateLimiter {
    /** Window length in milliseconds. */
    private readonly windowMs: number;
    /** Max hits allowed within the window. */
    private readonly maxHits: number;
    /** userId → hit timestamps */
    private readonly store = new Map<string, Entry>();

    constructor(opts: { windowMs: number; maxHits: number }) {
        this.windowMs = opts.windowMs;
        this.maxHits = opts.maxHits;
    }

    /**
     * Returns `true` if the request should be **allowed**, `false` if it should
     * be rate-limited (429).
     */
    check(key: string): boolean {
        const now = Date.now();
        const cutoff = now - this.windowMs;

        let entry = this.store.get(key);
        if (!entry) {
            entry = { timestamps: [] };
            this.store.set(key, entry);
        }

        // Purge timestamps outside the window
        entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

        if (entry.timestamps.length >= this.maxHits) {
            return false; // rate-limited
        }

        entry.timestamps.push(now);
        return true; // allowed
    }
}

/**
 * Shared limiter for profile security actions:
 *   - 5 requests per 60 seconds per user.
 */
export const securityActionLimiter = new RateLimiter({
    windowMs: 60_000,
    maxHits: 5,
});
