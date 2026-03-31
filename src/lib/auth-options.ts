import { env } from "@/lib/env";
import CredentialsProvider from "next-auth/providers/credentials";
import type { JWT } from "next-auth/jwt";
import type { Account, AuthOptions, Session, Profile, User } from "next-auth";

// ============ TYPE DEFINITIONS ============

interface KeycloakProfile extends Profile {
    sub: string;
    email?: string;
    email_verified?: boolean;
    preferred_username?: string;
    given_name?: string;
    family_name?: string;
    name?: string;
    picture?: string;
    username?: string;
}

interface ExtendedAccount extends Account {
    access_token?: string;
    refresh_token?: string;
    id_token?: string;
    expires_at?: number;
    expires_in?: number;
}

interface RefreshTokenResponse {
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
    id_token?: string;
    refresh_expires_in?: number;
    error?: string;
}

interface UserCheckResponse {
    exists?: boolean;
    id?: string;
    _id?: string;
    [key: string]: unknown;
}

interface CephUserPayload {
    userId: string;
    display_name: string;
    email?: string;
}

interface DBUserPayload {
    KC_id: string;
    name: string;
    email?: string;
}

// Add CredentialsUser type
interface CredentialsUser extends User {
    accessToken?: string;
    refreshToken?: string;
    idToken?: string;
    expiresIn?: number;
    refreshExpiresIn?: number;
    firstName?: string;
    lastName?: string;
    username?: string;
}

// ============ MODULE AUGMENTATION ============

declare module "next-auth" {
    interface Session {
        accessToken?: string;
        idToken?: string;
        userId?: string;
        error?: "RefreshAccessTokenError";
        user: {
            id?: string;
            KC_id?: string;
            name?: string | null;
            email?: string | null;
            image?: string | null;
            username?: string;
            preferred_username?: string;
            firstName?: string;
            lastName?: string;
        };
    }
    
    interface User {
        accessToken?: string;
        refreshToken?: string;
        idToken?: string;
        expiresIn?: number;
        refreshExpiresIn?: number;
        firstName?: string;
        lastName?: string;
        username?: string;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        accessToken?: string;
        refreshToken?: string;
        expiresAt?: number;
        refreshExpiresAt?: number;
        idToken?: string;
        error?: "RefreshAccessTokenError";
        username?: string;
        preferred_username?: string;
        email?: string;
        name?: string;
        picture?: string;
        firstName?: string;
        lastName?: string;
    }
}

// ============ HELPER FUNCTIONS ============

/**
 * Global token cache that survives hot module reload in development
 * Uses globalThis to persist across module reloads
 */
interface TokenCacheEntry {
    refreshToken: string;
    accessToken: string;
    expiresAt: number;
    refreshExpiresAt: number;
    idToken?: string;
    updatedAt: number;
}

// Use globalThis to persist cache across hot reloads
const tokenCacheKey = '__nextauth_token_cache__';
if (!(globalThis as Record<string, unknown>)[tokenCacheKey]) {
    (globalThis as Record<string, unknown>)[tokenCacheKey] = {
        latestTokens: new Map<string, TokenCacheEntry>(),
        refreshPromises: new Map<string, Promise<JWT>>(),
        lastRefreshTimes: new Map<string, number>(),
    };
}
const tokenCache = (globalThis as Record<string, unknown>)[tokenCacheKey] as {
    latestTokens: Map<string, TokenCacheEntry>;
    refreshPromises: Map<string, Promise<JWT>>;
    lastRefreshTimes: Map<string, number>;
};

/**
 * Clear the token cache - should be called on logout
 * Prevents token leakage between sessions
 */
export function clearTokenCache(userId?: string): void {
    if (userId) {
        tokenCache.latestTokens.delete(userId);
        tokenCache.refreshPromises.delete(userId);
        tokenCache.lastRefreshTimes.delete(userId);
    } else {
        tokenCache.latestTokens.clear();
        tokenCache.refreshPromises.clear();
        tokenCache.lastRefreshTimes.clear();
    }
}

// ============ UPLOAD SESSION MANAGEMENT ============

/**
 * Initialize upload session after successful authentication
 * This should be called client-side after login
 */
export async function initializeUploadSession(userId: string): Promise<void> {
    if (typeof window === 'undefined') {
        console.warn('[Upload] Cannot initialize upload session on server');
        return;
    }

    try {
        // Import dynamically to avoid SSR issues
        const { uploadDB } = await import('@/lib/upload-persistence-db');
        await uploadDB.initSession(userId);
        console.log('[Upload] Session initialized for user:', userId);
    } catch (error) {
        console.error('[Upload] Failed to initialize session:', error);
    }
}

/**
 * End upload session on logout or session expiry
 * This should be called client-side before logout
 */
export async function endUploadSession(): Promise<void> {
    if (typeof window === 'undefined') {
        console.warn('[Upload] Cannot end upload session on server');
        return;
    }

    try {
        // Import dynamically to avoid SSR issues
        const { uploadDB } = await import('@/lib/upload-persistence-db');
        await uploadDB.endSession();
        console.log('[Upload] Session ended');
    } catch (error) {
        console.error('[Upload] Failed to end session:', error);
    }
}

const REFRESH_COOLDOWN = 10; // Seconds to wait before allowing another refresh

async function refreshAccessToken(token: JWT): Promise<JWT> {
    const userId = token.sub!;
    try {
        // Use cached refresh token if available (handles token rotation)
        const cachedEntry = tokenCache.latestTokens.get(userId);
        const refreshTokenToUse = cachedEntry?.refreshToken || (token.refreshToken as string);

        const url = `${env.KEYCLOAK_ISSUER}/protocol/openid-connect/token`;
        const response = await fetch(url, {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                client_id: env.KEYCLOAK_CLIENT_ID,
                client_secret: env.KEYCLOAK_CLIENT_SECRET,
                grant_type: "refresh_token",
                refresh_token: refreshTokenToUse,
            }),
            method: "POST",
        });

        const refreshedTokens = (await response.json()) as RefreshTokenResponse;

        if (!response.ok) {
            console.error(
                "[Auth] Token refresh failed:",
                refreshedTokens.error,
                "Status:",
                response.status
            );

            // All authentication errors should mark session as invalid
            const authErrors = [
                "invalid_grant",
                "invalid_token",
                "invalid_client",
                "unauthorized_client",
            ];

            if (authErrors.includes(refreshedTokens.error || "")) {
                void endUploadSession();
                return { ...token, error: "RefreshAccessTokenError" };
            }

            console.error(
                "[Auth] Unexpected token refresh error:",
                refreshedTokens.error
            );
            void endUploadSession();
            return { ...token, error: "RefreshAccessTokenError" };
        }

        const now = Math.floor(Date.now() / 1000);

        // Calculate expiry using expires_in (relative time)
        const expiresIn = refreshedTokens.expires_in ?? 300;
        const newExpiresAt = now + expiresIn;

        // Update the per-user cache with the full token state
        const newRefreshToken = refreshedTokens.refresh_token ?? (token.refreshToken as string);
        tokenCache.latestTokens.set(userId, {
            refreshToken: newRefreshToken,
            accessToken: refreshedTokens.access_token ?? '',
            expiresAt: newExpiresAt,
            refreshExpiresAt: refreshedTokens.refresh_expires_in
                ? now + refreshedTokens.refresh_expires_in
                : (token.refreshExpiresAt as number) ?? now + 1800,
            idToken: refreshedTokens.id_token ?? (token.idToken as string),
            updatedAt: now,
        });

        return {
            ...token,
            accessToken: refreshedTokens.access_token,
            expiresAt: newExpiresAt,
            refreshToken: newRefreshToken,
            idToken: refreshedTokens.id_token ?? token.idToken,
            refreshExpiresAt: refreshedTokens.refresh_expires_in
                ? now + refreshedTokens.refresh_expires_in
                : token.refreshExpiresAt,
        };
    } catch (error) {
        console.error(
            "[Auth] Error refreshing access token",
            error instanceof Error ? error.message : error
        );
        void endUploadSession();
        return { ...token, error: "RefreshAccessTokenError" };
    } finally {
        tokenCache.refreshPromises.delete(userId);
    }
}

async function checkUserExists(
    email: string,
    authHeaders: Record<string, string>
): Promise<boolean> {
    try {
        const checkRes = await fetch(
            `${env.SERVER_BASE_URL}/api/users?email=${encodeURIComponent(email)}`,
            { headers: authHeaders }
        );

        if (checkRes.ok) {
            const data = (await checkRes.json()) as
                | UserCheckResponse
                | UserCheckResponse[];
            if (Array.isArray(data)) {
                return data.length > 0;
            }
            if (data && typeof data === "object") {
                return Boolean(
                    data.exists ||
                    data.id ||
                    data._id ||
                    Object.keys(data).length > 0
                );
            }
        } else if ([404, 204].includes(checkRes.status)) {
            return false;
        } else {
            console.error(
                "Error checking user existence:",
                await checkRes.text()
            );
        }
    } catch (error) {
        console.error(
            "Error checking DB user:",
            error instanceof Error ? error.message : error
        );
    }
    return false;
}

async function createCephUser(
    payload: CephUserPayload,
    authHeaders: Record<string, string>
): Promise<void> {
    try {
        const cephRes = await fetch(`${env.SERVER_BASE_URL}/api/createUser`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders,
            },
            body: JSON.stringify(payload),
        });

        if (!cephRes.ok && cephRes.status !== 409) {
            const text = await cephRes.text();
            console.error(
                "Failed to create user in Ceph:",
                cephRes.status,
                text
            );
        }
    } catch (error) {
        console.error(
            "Network/Unexpected error creating Ceph user:",
            error instanceof Error ? error.message : error
        );
    }
}

async function createDBUser(
    payload: DBUserPayload,
    authHeaders: Record<string, string>
): Promise<boolean> {
    try {
        const dbRes = await fetch(`${env.SERVER_BASE_URL}/api/users`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...authHeaders,
            },
            body: JSON.stringify(payload),
        });

        if (!dbRes.ok && ![409, 400].includes(dbRes.status)) {
            const text = await dbRes.text();
            console.error("Failed to create user in DB:", dbRes.status, text);
            return false;
        }
        return true;
    } catch (error) {
        console.error(
            "Network/Unexpected error creating DB user:",
            error instanceof Error ? error.message : error
        );
        return false;
    }
}

// ============ AUTH OPTIONS ============

export const authOptions: AuthOptions = {
    providers: [
        // Replace KeycloakProvider with CredentialsProvider for custom login page
        CredentialsProvider({
            id: "keycloak",
            name: "Keycloak",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    throw new Error("Email and password required");
                }

                try {
                    console.log("[Auth] Attempting login for:", credentials.email);

                    // Exchange credentials for tokens using Keycloak's Direct Grant
                    const tokenResponse = await fetch(`${env.KEYCLOAK_ISSUER}/protocol/openid-connect/token`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: new URLSearchParams({
                            client_id: env.KEYCLOAK_CLIENT_ID,
                            client_secret: env.KEYCLOAK_CLIENT_SECRET,
                            grant_type: 'password',
                            username: credentials.email,
                            password: credentials.password,
                            scope: 'openid email profile',
                        }),
                    });

                    if (!tokenResponse.ok) {
                        const errorData = await tokenResponse.text();
                        console.error('[Auth] Keycloak token error:', errorData);
                        return null;
                    }

                    const tokens = await tokenResponse.json();

                    // Get user info from Keycloak
                    const userInfoResponse = await fetch(`${env.KEYCLOAK_ISSUER}/protocol/openid-connect/userinfo`, {
                        headers: {
                            'Authorization': `Bearer ${tokens.access_token}`,
                        },
                    });

                    if (!userInfoResponse.ok) {
                        console.error('[Auth] Failed to get user info');
                        return null;
                    }

                    const userInfo = await userInfoResponse.json();

                    console.log('[Auth] Successfully authenticated user:', userInfo.email);

                    // Return user object with all necessary data
                    return {
                        id: userInfo.sub,
                        email: userInfo.email,
                        name: userInfo.name || userInfo.preferred_username,
                        firstName: userInfo.given_name,
                        lastName: userInfo.family_name,
                        username: userInfo.preferred_username,
                        image: userInfo.picture,
                        // Store tokens for later use
                        accessToken: tokens.access_token,
                        refreshToken: tokens.refresh_token,
                        idToken: tokens.id_token,
                        expiresIn: tokens.expires_in,
                        refreshExpiresIn: tokens.refresh_expires_in,
                    } as CredentialsUser;
                } catch (error) {
                    console.error('[Auth] Authentication error:', error);
                    return null;
                }
            },
        }),
    ],
    pages: { 
        signIn: "/signin",
        error: "/auth/error",
    },
    session: { strategy: "jwt" },
    callbacks: {
        async signIn({ user, account }) {
            try {
                if (!user?.email || !user?.id) return false;

                console.log("[Auth] SignIn callback for user:", user.email);

                const email = user.email;
                const userId = user.id;
                const firstName = (user as CredentialsUser).firstName || "";
                const lastName = (user as CredentialsUser).lastName || "";
                const displayName = firstName || (user as CredentialsUser).username || email?.split("@")[0] || "";

                const cephPayload: CephUserPayload = {
                    userId,
                    display_name: displayName,
                    email,
                };

                const dbPayload: DBUserPayload = {
                    KC_id: userId,
                    name: `${firstName} ${lastName}`.trim() || displayName,
                    email,
                };

                if (!env.SERVER_BASE_URL) {
                    console.error("SERVER_BASE_URL is not defined");
                    return true; // Allow sign-in even if we can't create user in DB
                }

                // Build auth headers from the access token
                const authHeaders: Record<string, string> = {};
                if ((user as CredentialsUser).accessToken) {
                    authHeaders["Authorization"] = `Bearer ${(user as CredentialsUser).accessToken}`;
                }

                // Check if user exists in DB
                const userExists = await checkUserExists(email || "", authHeaders);

                // Create user if not exists
                if (!userExists) {
                    console.log("[Auth] Creating new user in Ceph/DB:", userId);
                    await createCephUser(cephPayload, authHeaders);
                    const dbCreated = await createDBUser(dbPayload, authHeaders);
                    if (!dbCreated) {
                        console.warn("[Auth] Failed to create user in DB, but continuing with authentication");
                    }
                }

                return true;
            } catch (error) {
                console.error(
                    "Error during signIn callback:",
                    error instanceof Error ? error.message : error
                );
                return true; // Allow sign-in even if callback fails
            }
        },

        async jwt({ token, user }): Promise<JWT> {
            // Initial sign-in: Store tokens from user object
            if (user) {
                const credentialsUser = user as CredentialsUser;
                
                // Validate required tokens exist
                if (!credentialsUser.accessToken || !credentialsUser.refreshToken) {
                    console.error("[Auth] Missing required tokens from Keycloak on initial sign-in");
                    return { ...token, error: "RefreshAccessTokenError" };
                }

                token.accessToken = credentialsUser.accessToken;
                token.refreshToken = credentialsUser.refreshToken;
                token.idToken = credentialsUser.idToken;

                // Calculate token expiry times based on CLIENT time
                const now = Math.floor(Date.now() / 1000);

                const expiresIn = credentialsUser.expiresIn ?? 300;
                token.expiresAt = now + expiresIn;

                // Refresh token expiry
                token.refreshExpiresAt = now + (credentialsUser.refreshExpiresIn ?? 1800);

                // Cache the initial token state
                tokenCache.latestTokens.set(token.sub!, {
                    refreshToken: credentialsUser.refreshToken,
                    accessToken: credentialsUser.accessToken,
                    expiresAt: token.expiresAt!,
                    refreshExpiresAt: token.refreshExpiresAt!,
                    idToken: credentialsUser.idToken,
                    updatedAt: now,
                });

                // Set user profile info
                    token.email = credentialsUser.email ?? undefined;
                    token.name = credentialsUser.name ?? undefined;
                    token.username = credentialsUser.username ?? undefined;
                    token.firstName = credentialsUser.firstName ?? undefined;
                    token.lastName = credentialsUser.lastName ?? undefined;
                    token.preferred_username = credentialsUser.username ?? undefined;
                    token.picture = credentialsUser.image ?? undefined;
            }

            const now = Math.floor(Date.now() / 1000);

            // Check if refresh token has expired
            const userCache = tokenCache.latestTokens.get(token.sub!);
            const refreshExpiresAt = userCache?.refreshExpiresAt ?? token.refreshExpiresAt;
            if (refreshExpiresAt && now >= refreshExpiresAt - 60) {
                console.warn("[Auth] Refresh token expired");
                void endUploadSession();
                return { ...token, error: "RefreshAccessTokenError" };
            }

            // Use cached expiresAt if available
            const cachedExpiresAt = userCache?.expiresAt;
            const effectiveExpiresAt = (cachedExpiresAt && cachedExpiresAt > (token.expiresAt ?? 0))
                ? cachedExpiresAt
                : token.expiresAt;

            // If no expiration time, refresh immediately
            if (!effectiveExpiresAt || typeof effectiveExpiresAt !== "number") {
                return await refreshAccessToken(token);
            }

            // Refresh 1 min before expiry
            const REFRESH_BUFFER = 60;
            if (now < effectiveExpiresAt - REFRESH_BUFFER) {
                return token;
            }

            // Cooldown check
            const lastRefresh = tokenCache.lastRefreshTimes.get(token.sub!) ?? 0;
            if (now - lastRefresh < REFRESH_COOLDOWN) {
                return token;
            }

            // Deduplicate refresh requests
            const existingPromise = tokenCache.refreshPromises.get(token.sub!);
            if (existingPromise) {
                return await existingPromise;
            }

            // Start new refresh
            tokenCache.lastRefreshTimes.set(token.sub!, now);
            const refreshPromise = refreshAccessToken(token);
            tokenCache.refreshPromises.set(token.sub!, refreshPromise);
            return await refreshPromise;
        },

        async session({ session, token }: { session: Session; token: JWT }) {
            // Use cached tokens if available
            const cachedToken = tokenCache.latestTokens.get(token.sub!);
            const accessToken = cachedToken?.accessToken || token.accessToken;
            const idToken = cachedToken?.idToken || (token.idToken as string);

            session.accessToken = accessToken;
            session.idToken = idToken;
            session.userId = token.sub;
            session.error = token.error;
            session.user = {
                id: token.sub,
                KC_id: token.sub,
                name: token.name || token.username || null,
                email: token.email || null,
                image: token.picture || null,
                username: token.username,
                preferred_username: token.preferred_username,
                firstName: token.firstName,
                lastName: token.lastName,
            };
            return session;
        },
    },
    secret: env.NEXTAUTH_SECRET,
};