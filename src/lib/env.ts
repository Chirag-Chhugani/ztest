import { z } from "zod";

const Env = z.object({
    SERVER_BASE_URL: z.string().url().optional(),
    NEXTAUTH_URL: z.string().url(),
    NEXTAUTH_SECRET: z.string(),
    KEYCLOAK_CLIENT_ID: z.string(),
    KEYCLOAK_CLIENT_SECRET: z.string(),
    KEYCLOAK_ISSUER: z.string().url(),
    CEPH_API_URL: z.string().url().optional(),
    DATABASE_API_URL: z.string().url().optional(),
    NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional(),
});

// Check if we're in build phase (no runtime env vars available)
const isBuildPhase =
    process.env.NODE_ENV === "production" &&
    !process.env.NEXTAUTH_URL &&
    !process.env.NEXTAUTH_SECRET;

// Use placeholder values during build, real values at runtime
const getEnvValue = (key: string, fallback?: string): string | undefined => {
    if (isBuildPhase) {
        // Return placeholder during build to pass validation
        const buildPlaceholders: Record<string, string> = {
            NEXTAUTH_URL: "http://localhost:3000",
            NEXTAUTH_SECRET: "build-time-placeholder",
            KEYCLOAK_CLIENT_ID: "build-placeholder",
            KEYCLOAK_CLIENT_SECRET: "build-placeholder",
            KEYCLOAK_ISSUER: "http://localhost:8080/realms/placeholder",
        };
        return process.env[key] || buildPlaceholders[key] || fallback;
    }
    return process.env[key] || fallback;
};

export const env = Env.parse({
    SERVER_BASE_URL: getEnvValue("SERVER_BASE_URL", "http://localhost:3000"),
    NEXTAUTH_URL: getEnvValue("NEXTAUTH_URL"),
    NEXTAUTH_SECRET: getEnvValue("NEXTAUTH_SECRET"),
    KEYCLOAK_CLIENT_ID: getEnvValue("KEYCLOAK_CLIENT_ID"),
    KEYCLOAK_CLIENT_SECRET: getEnvValue("KEYCLOAK_CLIENT_SECRET"),
    KEYCLOAK_ISSUER: getEnvValue("KEYCLOAK_ISSUER"),
    CEPH_API_URL: getEnvValue("CEPH_API_URL", "http://localhost:8080"),
    DATABASE_API_URL: getEnvValue("DATABASE_API_URL", "http://localhost:8081"),
    NEXT_PUBLIC_RAZORPAY_KEY_ID: getEnvValue("NEXT_PUBLIC_RAZORPAY_KEY_ID"),
});
