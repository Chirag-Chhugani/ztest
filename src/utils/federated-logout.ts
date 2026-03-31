// lib/federated-logout.ts
"use client";

import { signOut } from "next-auth/react";

export async function federatedLogout() {
    try {
        // First, sign out from NextAuth to clear local session
        await signOut({ redirect: false });
        
        // Then get the Keycloak logout URL
        const response = await fetch("/api/auth/logout");
        const data = await response.json();

        if (response.ok && data.logoutUrl) {
            // Redirect to Keycloak logout
            window.location.href = data.logoutUrl;
        } else {
            console.error("Failed to get logout URL:", data.error);
            // If Keycloak logout fails, just redirect to signin
            window.location.href = "/signin";
        }
    } catch (error) {
        console.error("Federated logout failed:", error);
        // Fallback: just redirect to signin
        window.location.href = "/signin";
    }
}




