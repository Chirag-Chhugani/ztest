import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/signin", "/signup", "/verify", "/thank-you", "/auth/error", "/forgot-password", "/reset-password"] as const;
const STATIC_FILE_EXTENSIONS = /\.(.*)$/;

function isPublicPath(pathname: string): boolean {
    return PUBLIC_PATHS.some(path => pathname.startsWith(path));
}

export async function middleware(request: NextRequest) {
    const { nextUrl } = request;
    const pathname = nextUrl.pathname;

   

    /**
     * Intercept Keycloak's password reset action-token URL.
     *
     * When Keycloak sends the reset email, the link looks like:
     *   https://yourdomain.com/realms/{realm}/login-actions/action-token
     *     ?key=...&execution=UPDATE_PASSWORD&client_id=...&tab_id=...
     *
     * We catch it here and redirect to our custom /reset-password page
     * passing all the params along, before any auth logic runs.
     *
     * For this to work, set Keycloak's Frontend URL to your app domain:
     *   Keycloak Admin → Realm Settings → General → Frontend URL → https://yourdomain.com
     * And add a rewrite in next.config.js to proxy /realms/* to Keycloak
     * so all other Keycloak traffic still works.
     */
    // if (
    //     pathname.match(/^\/realms\/[^/]+\/login-actions\/action-token$/) &&
    //     nextUrl.searchParams.get("execution") === "UPDATE_PASSWORD"
    // ) {
    //     const key = nextUrl.searchParams.get("key");

    //     if (!key) {
    //         return NextResponse.redirect(new URL("/forgot-password?error=invalid-link", request.url));
    //     }

    //     const resetUrl = new URL("/reset-password", request.url);
    //     resetUrl.searchParams.set("key", key);

    //     const execution = nextUrl.searchParams.get("execution");
    //     const clientId = nextUrl.searchParams.get("client_id");
    //     const tabId = nextUrl.searchParams.get("tab_id");

    //     if (execution) resetUrl.searchParams.set("execution", execution);
    //     if (clientId) resetUrl.searchParams.set("client_id", clientId);
    //     if (tabId) resetUrl.searchParams.set("tab_id", tabId);

    //     return NextResponse.redirect(resetUrl);
    // }
    

    if (pathname.match(/^\/realms\/[^/]+\/login-actions\/action-token$/)) {
    const key = nextUrl.searchParams.get("key");

    if (!key) {
        return NextResponse.redirect(new URL("/forgot-password?error=invalid-link", request.url));
    }

    const resetUrl = new URL("/reset-password", request.url);
    resetUrl.searchParams.set("key", key);

    return NextResponse.redirect(resetUrl);
}

    // Allow auth API routes and static files
    if (pathname.startsWith("/api/auth") || STATIC_FILE_EXTENSIONS.test(pathname)) {
        return NextResponse.next();
    }

    const token = await getToken({
        req: request,
        secret: process.env.NEXTAUTH_SECRET,
    });

    const hasAuthError = token?.error === "RefreshAccessTokenError";

    // If user is authenticated and trying to access public pages (signin/signup)
    if (token && !hasAuthError && isPublicPath(pathname)) {
       return NextResponse.redirect(new URL("/", request.url));
    }

    // If user is not authenticated or has auth error, and trying to access protected route
    if ((!token || hasAuthError) && !isPublicPath(pathname)) {
        const signInUrl = new URL("/signin", request.url);

        const response = NextResponse.redirect(signInUrl);
        if (hasAuthError) {
            response.cookies.delete("next-auth.session-token");
            response.cookies.delete("__Secure-next-auth.session-token");
        }

        return response;
    }

    return NextResponse.next();
}

export const config: { matcher: string[] } = {
    matcher: [
        "/realms/:path*/login-actions/action-token",
        "/((?!signin|!api/auth|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)",
    ],
};