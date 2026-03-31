"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

export default function ResetPasswordPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const key = searchParams.get("key");

    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    if (!key) {
        return (
            <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-blue-100 px-4'>
                <div className='w-full max-w-[450px] bg-white rounded-2xl px-8 py-10 shadow-lg mx-4'>
                    <div className='flex items-center justify-center mb-6'>
                        <Image src='/Newlogo.png' alt='Site logo' width={150} height={36} priority />
                    </div>
                    <div className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2'>
                        <span className='text-red-400 mt-0.5'>⚠</span>
                        <p className='text-sm text-red-700'>Invalid or expired reset link. Please request a new one.</p>
                    </div>
                    <p className='text-center text-sm text-gray-500 mt-6'>
                        <Link href='/forgot-password' className='font-semibold text-blue-600 hover:text-blue-500 transition'>
                            Request a new reset link
                        </Link>
                    </p>
                </div>
            </div>
        );
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError("");

        if (password !== confirm) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        setLoading(true);

        const res = await fetch("/api/auth/reset-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ key, newPassword: password }),
        });

        const data = await res.json();

        if (data.success) {
            router.push("/login?reset=success");
        } else {
            setError(data.message || "Something went wrong. Please try again.");
        }

        setLoading(false);
    }

    return (
        <div className='min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-purple-50 to-blue-100 px-4'>
            <div className='w-full max-w-[450px] bg-white rounded-2xl px-8 py-10 shadow-lg mx-4'>

                {/* Logo */}
                <div className='flex items-center justify-center mb-6'>
                    <Image src='/Newlogo.png' alt='Site logo' width={150} height={36} priority />
                </div>

                {/* Header */}
                <div className='text-left space-y-2'>
                    <h2 className='text-2xl font-semibold text-gray-900 tracking-tight'>Update password</h2>
                    <p className='text-base text-gray-600'>Create the new password for your account.</p>
                </div>

                {/* Warning / forced reset notice */}
                <div className='rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 mt-6'>
                    <p className='text-sm text-amber-800 text-center'>You need to change your password.</p>
                </div>

                {/* Error message */}
                {error && (
                    <div className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2 mt-4'>
                        <span className='text-red-400 mt-0.5'>⚠</span>
                        <p className='text-sm text-red-700'>{error}</p>
                    </div>
                )}

                <form className='space-y-5 mt-6' onSubmit={handleSubmit}>

                    {/* New Password */}
                    <div className='w-full space-y-2'>
                        <label htmlFor='password' className='block text-sm font-semibold text-gray-900'>New Password</label>
                        <div className='relative group w-full'>
                            <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                <svg className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1.5} d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' />
                                </svg>
                            </div>
                            <input
                                id='password'
                                name='password'
                                type={showPassword ? "text" : "password"}
                                autoComplete='new-password'
                                required
                                placeholder='Enter your new password'
                                className='w-full pl-10 pr-11 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm'
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                disabled={loading}
                            />
                            <button
                                type='button'
                                onClick={() => setShowPassword(!showPassword)}
                                className='absolute cursor-pointer inset-y-0 right-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition'
                                tabIndex={-1}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? (
                                    <svg xmlns='http://www.w3.org/2000/svg' className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21' />
                                    </svg>
                                ) : (
                                    <svg xmlns='http://www.w3.org/2000/svg' className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M15 12a3 3 0 11-6 0 3 3 0 016 0z' />
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z' />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className='w-full space-y-2'>
                        <label htmlFor='confirm' className='block text-sm font-semibold text-gray-900'>Confirm password</label>
                        <div className='relative group w-full'>
                            <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                <svg className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1.5} d='M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' />
                                </svg>
                            </div>
                            <input
                                id='confirm'
                                name='confirm'
                                type={showConfirm ? "text" : "password"}
                                autoComplete='new-password'
                                required
                                placeholder='Confirm your new password'
                                className='w-full pl-10 pr-11 py-3 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm'
                                value={confirm}
                                onChange={e => setConfirm(e.target.value)}
                                disabled={loading}
                            />
                            <button
                                type='button'
                                onClick={() => setShowConfirm(!showConfirm)}
                                className='absolute cursor-pointer inset-y-0 right-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition'
                                tabIndex={-1}
                                aria-label={showConfirm ? "Hide password" : "Show password"}
                            >
                                {showConfirm ? (
                                    <svg xmlns='http://www.w3.org/2000/svg' className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21' />
                                    </svg>
                                ) : (
                                    <svg xmlns='http://www.w3.org/2000/svg' className='h-4 w-4' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M15 12a3 3 0 11-6 0 3 3 0 016 0z' />
                                        <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2} d='M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z' />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Submit Button */}
                    <button
                        type='submit'
                        disabled={loading || !password || !confirm}
                        className='w-full cursor-pointer mt-8 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
                    >
                        {loading ? (
                            <>
                                <svg className='animate-spin h-4 w-4 text-white' xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24'>
                                    <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4' />
                                    <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z' />
                                </svg>
                                Updating...
                            </>
                        ) : (
                            <>
                                Submit
                                <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                    <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2.5} d='M17 8l4 4m0 0l-4 4m4-4H3' />
                                </svg>
                            </>
                        )}
                    </button>
                </form>

                <div className='relative flex items-center gap-3 mt-6'>
                    <div className='flex-1 h-px bg-gray-100' />
                    <span className='text-xs text-gray-400 font-medium'>or</span>
                    <div className='flex-1 h-px bg-gray-100' />
                </div>

                <p className='text-center text-sm text-gray-500 mt-6'>
                    Remember your password?{" "}
                    <Link href='/login' className='font-semibold text-blue-600 hover:text-blue-500 transition'>
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}