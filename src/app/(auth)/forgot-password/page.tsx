"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [identifier, setIdentifier] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const res = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ identifier }),
            });
            router.push(`/signin?emailSent=true&email=${encodeURIComponent(identifier)}`);
        } catch {
            setError("An unexpected error occurred. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 overflow-y-auto"
            style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            <div className="flex min-h-screen w-full items-center justify-center">
                {/*- form */}
                <div className="w-full lg:w-1/2 flex items-center justify-center px-6">
                    <div className="w-full max-w-[450px] bg-white rounded-2xl px-8 py-10 shadow-lg mx-4">
                        {/* Logo desktop */}
                        <div className="hidden lg:flex flex-col items-center gap-2.5">
                            <Image src="/Sitelogo.svg" alt="Site logo" width={180} height={52} priority />
                        </div>
                        {/* Logo mobile */}
                        <div className="flex lg:hidden items-center justify-center">
                            <Image src="/Sitelogo.svg" alt="Site logo" width={160} height={36} priority />
                        </div>


                        <div className="text-center space-y-2 mt-10">
                            <h2 className="text-2xl font-semibold text-gray-900 tracking-tight">
                                Forgot your password?
                            </h2>
                            <p className="text-base text-gray-600 mt-5">
                                Enter your username or email and we&apos;ll send you a reset link.
                            </p>
                        </div>

                        {error && (
                            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2 mt-6">
                                <span className="text-red-400 mt-0.5">⚠</span>
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}

                        <form className="space-y-5 mt-6" onSubmit={handleSubmit}>
                            <div className="w-full space-y-2">
                                <label htmlFor="identifier" className="block text-sm font-semibold text-gray-900">
                                    Username or email
                                </label>
                                <div className="relative group w-full">
                                    <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
                                        <svg className="w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                        </svg>
                                    </div>
                                    <input
                                        id="identifier"
                                        type="text"
                                        required
                                        placeholder="Enter your username or email"
                                        className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm"
                                        value={identifier}
                                        onChange={e => setIdentifier(e.target.value)}
                                        disabled={isLoading}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || !identifier}
                                className="w-full mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <>
                                        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                        </svg>
                                        Sending reset link...
                                    </>
                                ) : (
                                    <>
                                        Send reset link
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="relative flex items-center gap-3 mt-6">
                            <div className="flex-1 h-px bg-gray-100" />
                            <span className="text-xs text-gray-400 font-medium">or</span>
                            <div className="flex-1 h-px bg-gray-100" />
                        </div>

                        <p className="text-center text-sm text-gray-500 mt-6">
                            Remember your password?{" "}
                            <Link href="/signin" className="font-semibold text-blue-600 hover:text-blue-500 transition">
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}