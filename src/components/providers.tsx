// "use client";

// import { SessionProvider } from "next-auth/react";
// import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
// import { ThemeProvider } from "./theme-provider";
// import { TooltipProvider } from "@/components/ui/tooltip";
// import type { Session } from "next-auth";
// import SessionErrorHandler from "./session-error-handler";

// type Props = {
//     children: React.ReactNode;
//     initialSession?: Session | null;
// };

// const queryClient = new QueryClient({
//     defaultOptions: {
//         queries: {
//             staleTime: 60 * 1000,
//             gcTime: 5 * 60 * 1000,
            
//             // ✅ EXCELLENT: Smart retry logic for 401s
//             retry: (failureCount, error) => {
//                 // Don't retry 401/auth errors - let session handler take over
//                 if (error?.message?.includes("401") || 
//                     error?.message?.includes("Session expired") ||
//                     error?.message?.includes("Unauthorized")) {
//                     return false;
//                 }
//                 // Retry other errors once
//                 return failureCount < 1;
//             },
            
//             refetchOnWindowFocus: false,
//         },
//         mutations: {
//             retry: (failureCount, error) => {
//                 // Same logic for mutations
//                 if (error?.message?.includes("401") || 
//                     error?.message?.includes("Session expired") ||
//                     error?.message?.includes("Unauthorized")) {
//                     return false;
//                 }
//                 return failureCount < 1;
//             },
//         },
//     },
// });

// export default function Providers({ children, initialSession }: Props) {
//     return (
//         <QueryClientProvider client={queryClient}>
//             <ThemeProvider
//                 attribute='class'
//                 defaultTheme='light'
//                 enableSystem={false}
//                 disableTransitionOnChange
//             >
//                 <SessionProvider
//                     session={initialSession}
//                     // ✅ CRITICAL: Let NextAuth manage session lifecycle
//                     refetchOnWindowFocus={true}   // Check session when tab refocuses
//                     refetchInterval={300}         // Check every 5 minutes
//                 >
//                     <TooltipProvider delayDuration={0}>
//                         {children}
//                         <SessionErrorHandler />
//                     </TooltipProvider>
//                 </SessionProvider>
//             </ThemeProvider>
//             {process.env.NODE_ENV === "development" && (
//                 <ReactQueryDevtools initialIsOpen={false} />
//             )}
//         </QueryClientProvider>
//     );
// }











"use client";

import { SessionProvider } from "next-auth/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider } from "./theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { Session } from "next-auth";
import SessionErrorHandler from "./session-error-handler";

type Props = {
    children: React.ReactNode;
    initialSession?: Session | null;
};

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 60 * 1000,
            gcTime: 5 * 60 * 1000,
            
            retry: (failureCount, error) => {
                // Don't retry 401/auth errors - let session handler take over
                if (error?.message?.includes("401") || 
                    error?.message?.includes("Session expired") ||
                    error?.message?.includes("Unauthorized")) {
                    return false;
                }
                // Retry other errors once
                return failureCount < 1;
            },
            
            refetchOnWindowFocus: false,
        },
        mutations: {
            retry: (failureCount, error) => {
                if (error?.message?.includes("401") || 
                    error?.message?.includes("Session expired") ||
                    error?.message?.includes("Unauthorized")) {
                    return false;
                }
                return failureCount < 1;
            },
        },
    },
});

export default function Providers({ children, initialSession }: Props) {
    return (
        <QueryClientProvider client={queryClient}>
            <ThemeProvider
                attribute='class'
                defaultTheme='light'
                enableSystem={false}
                disableTransitionOnChange
            >
                <SessionProvider
                    session={initialSession}
                    // ✅ OPTIMIZED: Refresh every 4 minutes (240 seconds)
                    // This is BEFORE the 5-minute buffer in auth-options.ts
                    // Timeline: Token expires at 15min → Refresh at 10min → Check at 4min intervals
                    refetchInterval={4 * 60} // 4 minutes = 240 seconds
                    
                    // ✅ Check session when user returns to tab
                    refetchOnWindowFocus={true}
                    
                    // ✅ Don't refetch when offline (saves bandwidth)
                    refetchWhenOffline={false}
                >
                    <TooltipProvider delayDuration={0}>
                        {children}
                        <SessionErrorHandler />
                    </TooltipProvider>
                </SessionProvider>
            </ThemeProvider>
            {process.env.NODE_ENV === "development" && (
                <ReactQueryDevtools initialIsOpen={false} />
            )}
        </QueryClientProvider>
    );
}