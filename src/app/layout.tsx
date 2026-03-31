import "../index.css";
import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import Script from "next/script";
import type React from "react";
import { getServerSession } from "next-auth";
import { Toaster } from "sonner";
import AppShell from "@/components/app-shell";
import ErrorBoundary from "@/components/error-boundary";
import GlobalUploadGuard from "@/components/global-upload-guard";
import BackgroundUploadsTray from "@/components/uploads/background-uploads-tray";
import { UploadManagerProvider } from "@/components/uploads/upload-manager";
import { UserAccessProvider } from "@/hooks/use-account-status";
import { authOptions } from "@/lib/auth-options";
import Providers from "@/components/providers";
import ResumeUploadsBanner from "@/components/uploads/resume-uploads-banner";

// 🌟 Global Montserrat font (primary and only font)
const montserrat = Montserrat({
    weight: ["300", "400", "500", "600", "700"],
    subsets: ["latin"],
    display: "swap",
    variable: "--font-montserrat",
});

export const metadata: Metadata = {
    title: "ZataCloud",
    description: "S3-compatible object storage",
};

export default async function RootLayout({
    children,
}: Readonly<{ children: React.ReactNode }>) {
    const session = await getServerSession(authOptions);

    const regions = ["idr01"];

    return (
        <html
            lang='en'
            suppressHydrationWarning
            className='h-full font-sans overflow-hidden'
        >
            <body
                className={`
    ${montserrat.variable}
    ${montserrat.className}
    font-sans
    antialiased
    bg-slate-50
    text-slate-900
    h-full
    overflow-hidden
      `}
            >
                <Providers initialSession={session}>
                    <UserAccessProvider regions={regions}>
                        <UploadManagerProvider>
                            <ResumeUploadsBanner />
                            <ErrorBoundary>
                                <AppShell>{children}</AppShell>
                            </ErrorBoundary>
                            <BackgroundUploadsTray />
                            <GlobalUploadGuard />
                        </UploadManagerProvider>
                    </UserAccessProvider>
                </Providers>

                <Toaster
                    position='bottom-right'
                    richColors
                    style={{ bottom: "20px", right: "80px" }}
                />

                {/* LiveChat AI Chatbot */}
                <Script
                    src='https://app.livechatai.com/embed.js'
                    data-id='cm32yb2jy0001axwnuy48we7r'
                    strategy='afterInteractive'
                />
            </body>
        </html>
    );
}
