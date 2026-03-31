export function withAuth(init?: RequestInit): RequestInit {
    // Extract headers from the incoming RequestInit
    const existingHeaders =
        init?.headers instanceof Headers
            ? Object.fromEntries(init.headers.entries())
            : (init?.headers as Record<string, string>) || {};

    // Merge your Authorization header safely
    const headers = {
        ...existingHeaders,
    };

    // Return the updated RequestInit while preserving body and method
    return {
        ...init,
        headers,
    };
}
