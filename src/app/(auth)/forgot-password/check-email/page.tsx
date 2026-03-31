"use client";

import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

export default function CheckEmailPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const email = searchParams.get("email") || "your email";
    const { data: session, status } = useSession();

    const [resent, setResent] = useState(false);
    const [isResending, setIsResending] = useState(false);
    const [resendCount, setResendCount] = useState(0);
    const [cooldown, setCooldown] = useState(0); // seconds remaining before can resend again

    /**
     * If user is already signed in (completed reset in another tab),
     * redirect them to dashboard automatically.
     */
    useEffect(() => {
        if (status === "authenticated") {
            router.replace("/");
        }
    }, [status, router]);

    /**
     * When user switches back to this tab, re-check their session.
     * This handles the case where they completed reset in tab 3
     * and come back to this tab — they get auto-redirected.
     */
    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.visibilityState === "visible") {
                // Re-fetch session status when tab becomes active
                const res = await fetch("/api/auth/session");
                const session = await res.json();
                if (session?.user) {
                    router.replace("/");
                }
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [router]);

    /**
     * Cooldown timer — prevents spamming resend button.
     * Counts down from 60 seconds after each resend.
     */
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setInterval(() => {
            setCooldown(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);

    const handleResend = async () => {
        if (cooldown > 0 || isResending) return;
        setIsResending(true);
        setResent(false);

        try {
            await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier: email }),
            });
            setResent(true);
            setResendCount(c => c + 1);
            setCooldown(60); // 60 second cooldown between resends
        } finally {
            setIsResending(false);
        }
    };

    // Show loading while checking session
    if (status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-100">
                <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
            </div>
        );
    }

    return (
        <div
            className="fixed inset-0 overflow-y-auto"
            style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            <div className="flex min-h-screen w-full items-center justify-center px-6">
                <div className="w-full max-w-[450px] bg-white rounded-2xl px-8 py-10 shadow-lg mx-4">
                    {/* Logo */}
                    <div className="flex flex-col items-center gap-2.5">
                        <Image src="/Sitelogo.svg" alt="Site logo" width={180} height={52} priority />
                    </div>

                    {/* Animated email icon */}
                    <div className="flex justify-center mt-8">
                        <div className="relative">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-50 to-purple-50 border border-indigo-100 flex items-center justify-center shadow-sm">
                                <svg className="w-10 h-10 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                            </div>
                            <div className="absolute inset-0 rounded-full border-2 border-blue-300 animate-ping opacity-30" />
                        </div>
                    </div>

                    <div className="text-center space-y-3 mt-6">
                        <h2 className="text-2xl font-semibold text-gray-900 tracking-tight">
                            Check your email
                        </h2>
                        <p className="text-base text-gray-600">
                            We&apos;ve sent a password reset link to
                        </p>
                        <p className="text-sm font-semibold text-gray-900 bg-gray-50 rounded-xl px-4 py-2.5 border border-gray-100 break-all">
                            {email}
                        </p>
                        <p className="text-sm text-gray-500 pt-1">
                            Click the link in your email to reset your password. The link expires in 15 minutes.
                        </p>
                    </div>

                    {/* Resend section */}
                    <div className="mt-8 rounded-xl bg-gray-50 border border-gray-100 px-5 py-4">
                        <p className="text-sm text-gray-600 text-center mb-3">
                          Didn&apos;t receive the email? Check your spam folder or
                        </p>

                        {resent && (
                            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 flex items-center justify-center gap-2 mb-3">
                                <span className="text-emerald-500">✓</span>
                                <p className="text-sm text-emerald-700 font-medium">
                                    Reset link resent!
                                    {resendCount > 1 && (
                                        <span className="text-emerald-600 font-normal"> (sent {resendCount} times)</span>
                                    )}
                                </p>
                            </div>
                        )}

                        <button
                            onClick={handleResend}
                            disabled={isResending || cooldown > 0}
                            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-blue-600 bg-white border border-blue-200 hover:bg-blue-50 active:scale-[0.98] transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isResending ? (
                                <>
                                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                    Resending...
                                </>
                            ) : cooldown > 0 ? (
                                // Cooldown countdown — prevents spam clicking
                                `Resend available in ${cooldown}s`
                            ) : (
                                "Resend reset link"
                            )}
                        </button>

                        {/* Hint after first resend */}
                        {resendCount > 0 && cooldown > 0 && (
                            <p className="text-xs text-gray-400 text-center mt-2">
                                Please also check your spam or junk folder.
                            </p>
                        )}
                    </div>

                    {/* Already reset hint */}
                    <div className="mt-4 rounded-xl bg-blue-50 border border-blue-100 px-4 py-3">
                        <p className="text-xs text-blue-600 text-center">
                            Already reset your password?{" "}
                            <Link href="/signin" className="font-semibold underline hover:text-blue-700 transition">
                                Sign in here
                            </Link>
                            {" "}— or we&apos;ll redirect you automatically.
                        </p>
                    </div>

                    <div className="relative flex items-center gap-3 mt-6">
                        <div className="flex-1 h-px bg-gray-100" />
                        <span className="text-xs text-gray-400 font-medium">or</span>
                        <div className="flex-1 h-px bg-gray-100" />
                    </div>

                    <p className="text-center text-sm text-gray-500 mt-6">
                        <Link href="/signin" className="font-semibold text-blue-600 hover:text-blue-500 transition">
                            ← Back to sign in
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}