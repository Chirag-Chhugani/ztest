"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import ViewportFit from "@/components/viewport-fit";
import { AppSidebar } from "@/components/sidebar";
import { AppHeader } from "@/components/header";
import { SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { PageCommon } from "@/components/common";
import { useIsMobile } from "@/hooks/use-mobile";

type Props = {
    children: ReactNode;
};

function MainContentWrapper({ children }: { children: ReactNode }) {
    const { state } = useSidebar();
    const isMobile = useIsMobile();

    const getMarginClass = () => {
        if (isMobile) {
            // Mobile: sidebar width only (no gap)
            return "ml-[3rem]";
        }
        // Desktop: sidebar width only (gap handled by parent flex container)
        return state === "collapsed" 
            ? "md:ml-[3rem]"   // 48px
            : "md:ml-[16rem]"; // 256px
    };

    return (
        <ViewportFit mode="parent" className={`flex-1 w-full flex flex-col transition-all duration-200 ease-in-out ${getMarginClass()}`}>
            <div className='flex-1 w-full flex flex-col'>
                <div className="w-full px-4 md:px-6">
                    <PageCommon />
                </div>
                <main className='flex-1 w-full text-slate-900'>
                   <div className='w-full px-4 pt-4 pb-0 md:px-6 md:pt-6 md:pb-0'>
                        {children}
                    </div>
                </main>
            </div>
        </ViewportFit>
    );
}

export default function AppShell({ children }: Props) {
    const pathname = usePathname();

   if (
        pathname === "/signin" ||
        pathname === "/verify" ||
        pathname === "/signup" ||
        pathname === "/thank-you" ||
        pathname === "/forgot-password" ||
        pathname === "/forgot-password/check-email"||
        pathname === "/reset-password"
    ) {
        return <>{children}</>;
    }

    
    return (
        <SidebarProvider defaultOpen={true} defaultOpenMobile={false}>
            <div className='flex flex-col h-screen w-full overflow-hidden'>
                <div className="fixed top-0 left-0 right-0 z-50 w-full">
                    <AppHeader />
                </div>

                {/* gap-5 = 20px gap on desktop, no gap on mobile */}
                <div className='flex flex-1 w-full overflow-hidden pt-14 sm:pt-16'>
                    <AppSidebar />
                    <MainContentWrapper>{children}</MainContentWrapper>
                </div>
            </div>
        </SidebarProvider>
    );
}
