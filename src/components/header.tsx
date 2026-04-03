"use client";

import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import { Info, User, LogOut, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
    TooltipProvider,
} from "@/components/ui/tooltip";
import { useUserAccess, broadcastLogout } from "@/hooks/use-account-status";
import { useRouter } from "next/navigation";

interface UserData {
    name: string;
    email: string;
    initial: string;
}

export function HeaderUserMenu() {
    const [loading, setLoading] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const { data: session, status } = useSession();
    const router = useRouter();

    const lastValidUserDataRef = useRef<UserData | null>(null);

    // ✅ Preserve last known accountStatus so the badge never flickers
    // during logout when SWR cache is cleared and status briefly becomes null
    const lastValidAccountStatusRef = useRef<"active" | "suspended" | null>(null);

    const {
        status: accountStatus,
        trialActive,
        trialCreatedAt,
        loading: isStatusLoading,
    } = useUserAccess();

    // ✅ Capture accountStatus into ref whenever we have a real value
    useEffect(() => {
        if (accountStatus !== null && !isLoggingOut) {
            lastValidAccountStatusRef.current = accountStatus;
        }
    }, [accountStatus, isLoggingOut]);

    const user = useMemo<UserData>(() => {
        const username =
            session?.user?.username ||
            session?.user?.preferred_username ||
            session?.user?.name ||
            "User";

        const email = session?.user?.email || "";

        const userData = {
            name: username,
            email,
            initial: username.charAt(0).toUpperCase(),
        };

        if (session?.user) {
            lastValidUserDataRef.current = userData;
        }

        return userData;
    }, [session?.user]);

    const displayUser =
        isLoggingOut && lastValidUserDataRef.current
            ? lastValidUserDataRef.current
            : user;

    // ✅ During logout: use preserved status from ref
    // During normal use: use live accountStatus from hook
    // This prevents: suspended user → logout → SWR clears → null → fallback "active" → green flash
    const displayAccountStatus: "active" | "suspended" | null =
        isLoggingOut && lastValidAccountStatusRef.current !== null
            ? lastValidAccountStatusRef.current
            : accountStatus;

    const handleLogout = useCallback(async () => {
        try {
            setLoading(true);
            setIsLoggingOut(true);

            const res = await fetch("/api/auth/logout", {
                method: "GET",
                headers: { Accept: "application/json" },
            });

            if (!res.ok) {
                const text = await res.text().catch(() => "");
                throw new Error(
                    text || `Logout request failed with status ${res.status}`
                );
            }

            const data = (await res.json().catch(() => ({}))) as {
                logoutUrl?: string;
                error?: string;
            };

            

            broadcastLogout();

            if (data.logoutUrl) {
                try {
                    await signOut({ redirect: false });
                } catch {
                    /* ignore */
                }
                window.location.assign(data.logoutUrl);
            } else {
                throw new Error(data.error || "Logout URL not received");
            }
        } catch (err) {
            toast.error("Logout Failed", {
                description:
                    err instanceof Error ? err.message : "Please try again.",
            });
            setIsLoggingOut(false);
        } finally {
            setLoading(false);
        }
    }, []);

    if (status === "loading") {
        return (
            <div className='flex items-center gap-1.5 xs:gap-2 sm:gap-3 md:gap-4'>
                <Skeleton className='hidden lg:block h-10 w-48 lg:w-56 xl:w-64 rounded-lg' />
                <Skeleton className='h-7 xs:h-8 sm:h-9 w-16 xs:w-20 sm:w-24 rounded-full' />
                <Skeleton className='h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 rounded-full' />
                <Skeleton className='h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 rounded-full' />
            </div>
        );
    }

    if (isStatusLoading) {
        return (
            <div className='flex items-center gap-1.5 xs:gap-2 sm:gap-3 md:gap-4'>
                <Skeleton className='hidden lg:block h-10 w-48 lg:w-56 xl:w-64 rounded-lg' />
                <Skeleton className='h-7 xs:h-8 sm:h-9 w-16 xs:w-20 sm:w-24 rounded-full' />
                <Skeleton className='h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 rounded-full' />
                <Skeleton className='h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 rounded-full' />
            </div>
        );
    }

    if (status === "unauthenticated" && !isLoggingOut) return null;
    if (!session?.user && !isLoggingOut) return null;

    return (
        <div className='flex items-center gap-1.5 xs:gap-2 sm:gap-3 md:gap-4'>
            {/* User Info */}
            <div className='hidden lg:flex items-center gap-2 text-right h-10 rounded-lg px-3'>
                <span className='font-medium text-sm leading-tight tracking-normal text-[#6F6B7D] whitespace-nowrap'>
                    {displayUser.name}
                </span>
                <span className='font-medium text-sm leading-tight tracking-normal text-[#6F6B7D]'>
                    •
                </span>
                <span
                    className='font-medium text-sm leading-[130%] tracking-normal text-[#6F6B7D] truncate max-w-[150px] xl:max-w-[280px]'
                    title={displayUser.email}
                >
                    {displayUser.email}
                </span>
            </div>

            {/* ✅ Badge:
                - null status (data not yet loaded) → show skeleton, never guess
                - "active"    → green badge
                - "suspended" → red badge
                displayAccountStatus is always the preserved value during logout,
                so the badge stays red for suspended users through the entire logout flow */}
            {displayAccountStatus === null ? (
                <Skeleton className='h-7 xs:h-8 sm:h-9 w-16 xs:w-20 sm:w-24 rounded-full' />
            ) : (
                <Badge
                    variant='outline'
                    className={`flex items-center gap-1 xs:gap-1.5 sm:gap-2 px-1.5 xs:px-2 sm:px-3 py-1 sm:py-1.5 h-7 xs:h-8 sm:h-9 text-[10px] xs:text-xs sm:text-sm font-medium transition-all duration-200 shadow-sm rounded-full
                        ${
                            displayAccountStatus === "active"
                                ? "bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                                : "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                        }`}
                >
                    <span className='relative flex h-1.5 w-1.5 xs:h-2 xs:w-2 sm:h-2.5 sm:w-2.5'>
                        <span
                            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                displayAccountStatus === "active"
                                    ? "bg-green-400"
                                    : "bg-red-400"
                            }`}
                        />
                        <span
                            className={`relative inline-flex rounded-full h-1.5 w-1.5 xs:h-2 xs:w-2 sm:h-2.5 sm:w-2.5 ${
                                displayAccountStatus === "active"
                                    ? "bg-green-500"
                                    : "bg-red-500"
                            }`}
                        />
                    </span>
                    {displayAccountStatus === "active" ? "Active" : "Suspended"}
                </Badge>
            )}

            {/* Info Tooltip */}
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            variant='ghost'
                            size='icon'
                            className='cursor-pointer h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 rounded-full hover:bg-blue-50 hover:text-blue-600 transition-all duration-200 border border-transparent hover:border-blue-200 shadow-sm hover:shadow-md'
                            aria-label='Information'
                            onClick={() =>
                                window.open("https://docs.zata.ai/", "_blank")
                            }
                            disabled={isLoggingOut}
                        >
                            <Info className='h-3 w-3 xs:h-3.5 xs:w-3.5 sm:h-4 sm:w-4' />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent
                        side='bottom'
                        className='bg-white text-slate-800 border border-slate-200 shadow-lg px-2 xs:px-3 py-1.5 xs:py-2 rounded-md'
                    >
                        <p className='text-xs sm:text-sm font-medium'>
                            Click to open documentation
                        </p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>

            {/* Profile Dropdown */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant='ghost'
                        className='cursor-pointer h-7 w-7 xs:h-8 xs:w-8 sm:h-9 sm:w-9 md:h-10 md:w-10 rounded-full hover:bg-slate-100 transition-all duration-200 border border-transparent hover:border-slate-300 hover:shadow-md hover:scale-105 p-0 group'
                        aria-label={`User menu for ${displayUser.name}`}
                        disabled={isLoggingOut}
                    >
                        <Avatar className='h-6 w-6 xs:h-7 xs:w-7 sm:h-8 sm:w-8 md:h-9 md:w-9 ring-2 ring-slate-200 group-hover:ring-slate-300 transition-all duration-200'>
                            <AvatarFallback className='text-[10px] xs:text-xs sm:text-sm bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold'>
                                {displayUser.initial}
                            </AvatarFallback>
                        </Avatar>
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                    align='end'
                    className='w-56 xs:w-64 sm:w-72 p-1.5 xs:p-2 bg-white border border-slate-200 shadow-xl rounded-xl z-50'
                    sideOffset={8}
                >
                    <DropdownMenuLabel className='font-normal p-2 xs:p-3 sm:p-4 bg-gradient-to-r from-slate-50 to-slate-100 rounded-lg mb-1.5 xs:mb-2'>
                        <div className='flex items-center space-x-2 xs:space-x-3'>
                            <Avatar className='h-9 w-9 xs:h-10 xs:w-10 sm:h-12 sm:w-12 ring-2 ring-white shadow-md flex-shrink-0'>
                                <AvatarFallback className='text-sm xs:text-base sm:text-lg bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold'>
                                    {displayUser.initial}
                                </AvatarFallback>
                            </Avatar>
                            <div className='flex flex-col space-y-0.5 xs:space-y-1 flex-1 min-w-0'>
                                <p className='text-xs xs:text-sm font-semibold text-slate-800 truncate'>
                                    {displayUser.name}
                                </p>
                                <p className='text-[10px] xs:text-xs text-slate-500'>
                                    Signed in as
                                </p>
                                <p
                                    className='text-[10px] xs:text-xs font-medium text-slate-600 truncate bg-white/60 px-1.5 xs:px-2 py-0.5 xs:py-1 rounded-md'
                                    title={displayUser.email}
                                >
                                    {displayUser.email}
                                </p>
                            </div>
                        </div>
                    </DropdownMenuLabel>

                    <DropdownMenuSeparator className='my-1.5 xs:my-2' />

                    <DropdownMenuItem
                        className='group p-2 xs:p-3 rounded-lg hover:bg-blue-50 focus:bg-blue-50 transition-all duration-200'
                        disabled={isLoggingOut}
                    >
                        <button
                            onClick={() => router.push("/profile")}
                            className='flex items-center w-full text-left cursor-pointer'
                        >
                            <User className='mr-2 xs:mr-3 h-3.5 w-3.5 xs:h-4 xs:w-4 text-slate-400 group-hover:text-blue-500 transition-colors duration-200 flex-shrink-0' />
                            <div className='flex flex-col min-w-0'>
                                <span className='text-xs xs:text-sm font-medium truncate'>
                                    Profile
                                </span>
                                <span className='text-[10px] xs:text-xs text-slate-400 group-hover:text-slate-500 truncate'>
                                    Manage your profile
                                </span>
                            </div>
                        </button>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator className='my-1.5 xs:my-2' />

                    <DropdownMenuItem
                        onClick={handleLogout}
                        disabled={loading}
                        className='group p-2 xs:p-3 rounded-lg hover:bg-red-50 focus:bg-red-50 transition-all duration-200 border border-transparent hover:border-red-100'
                    >
                        <div className='cursor-pointer flex items-center'>
                            <LogOut
                                className={`mr-2 xs:mr-3 h-3.5 w-3.5 xs:h-4 xs:w-4 transition-all duration-200 flex-shrink-0 ${
                                    loading
                                        ? "text-slate-400 animate-spin"
                                        : "text-slate-400 group-hover:text-red-500"
                                }`}
                            />
                            <div className='flex flex-col flex-1 min-w-0'>
                                <span
                                    className={`text-xs xs:text-sm font-medium transition-colors duration-200 truncate ${
                                        loading
                                            ? "text-slate-400"
                                            : "text-slate-700 group-hover:text-red-600"
                                    }`}
                                >
                                    {loading ? "Logging out..." : "Sign out"}
                                </span>
                                {!loading && (
                                    <span className='text-[10px] xs:text-xs text-slate-400 group-hover:text-red-400 truncate'>
                                        End your session
                                    </span>
                                )}
                            </div>
                            {loading && (
                                <div className='ml-2 h-3.5 w-3.5 xs:h-4 xs:w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600 flex-shrink-0' />
                            )}
                        </div>
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}

export function AppHeader() {
    const { trialActive, trialCreatedAt } = useUserAccess();

    const daysLeft = useMemo(() => {
        if (!trialActive || !trialCreatedAt) return null;

        const trialStart = new Date(trialCreatedAt);
        const currentDate = new Date();
        const daysPassed = Math.floor(
            (currentDate.getTime() - trialStart.getTime()) /
                (1000 * 60 * 60 * 24)
        );
        const remaining = 14 - daysPassed;

        return remaining > 0 ? remaining : 0;
    }, [trialActive, trialCreatedAt]);

    return (
        <header className='w-full h-12 xs:h-14 sm:h-16 bg-white border-b flex items-stretch px-2 xs:px-3 sm:px-4 md:px-6 z-50 shrink-0'>
            <div className='w-full flex items-stretch justify-between gap-2 xs:gap-3 sm:gap-4'>
                <div className='flex items-center gap-2 sm:gap-3 md:gap-4 flex-shrink-0'>
                    <div className='flex items-center gap-2'>
                        <Image
                            src='/Sitelogo.svg'
                            alt='Site logo'
                            width={120}
                            height={28}
                            priority
                            className='h-5 xs:h-6 sm:h-7 md:h-8 w-auto ml-0 xs:ml-1 sm:ml-2 md:ml-4 lg:ml-6'
                        />
                    </div>
                </div>

                {trialActive && daysLeft !== null && (
                    <>
                        <div
                            className='hidden lg:flex items-center gap-2 xl:gap-3 px-3 xl:px-4 flex-shrink-0 shadow-sm rounded-lg my-auto h-[85%]'
                            style={{ backgroundColor: "#FAEDF0" }}
                        >
                            <div className='flex items-center justify-center w-7 xl:w-8 h-7 xl:h-8 bg-red-500 rounded-full flex-shrink-0'>
                                <AlertCircle
                                    className='w-3.5 xl:w-4 h-3.5 xl:h-4 text-white'
                                    strokeWidth={2}
                                />
                            </div>
                            <div className='flex items-center gap-1.5 2xl:gap-2'>
                                <span className='whitespace-nowrap font-semibold text-xs xl:text-sm leading-tight tracking-normal text-[#20232C]'>
                                    {daysLeft} Day{daysLeft !== 1 ? "s" : ""}{" "}
                                    Left!
                                </span>
                                <span className='hidden 2xl:block whitespace-nowrap font-medium text-[11px] leading-tight tracking-normal text-[#5E6373]'>
                                    Upgrade now to continue enjoying all
                                    features without interruption!
                                </span>
                            </div>
                            <Link href='/billing' className='flex-shrink-0'>
                                <Button
                                    size='sm'
                                    className='cursor-pointer bg-red-600 hover:bg-red-700 text-white font-medium text-xs xl:text-sm px-3 2xl:px-4 h-7 xl:h-8 rounded-md shadow-sm hover:shadow transition-all duration-200'
                                >
                                    Upgrade
                                </Button>
                            </Link>
                        </div>

                        <div
                            className='flex lg:hidden items-center gap-1.5 xs:gap-2 px-2 xs:px-3 flex-shrink min-w-0 rounded-lg my-auto h-[80%]'
                            style={{ backgroundColor: "#FAEDF0" }}
                        >
                            <div className='flex items-center justify-center w-6 xs:w-7 h-6 xs:h-7 bg-red-500 rounded-full flex-shrink-0'>
                                <AlertCircle
                                    className='w-3 xs:w-3.5 h-3 xs:h-3.5 text-white'
                                    strokeWidth={2}
                                />
                            </div>
                            <span className='font-semibold text-[10px] xs:text-xs leading-tight text-[#20232C] whitespace-nowrap'>
                                {daysLeft} Day{daysLeft !== 1 ? "s" : ""} Left
                            </span>
                            <Link
                                href='/billing'
                                className='hidden min-[400px]:block flex-shrink-0'
                            >
                                <Button
                                    size='sm'
                                    className='bg-red-600 hover:bg-red-700 text-white font-medium text-[10px] xs:text-xs px-2 xs:px-3 h-6 xs:h-7 rounded-md shadow-sm hover:shadow transition-all duration-200'
                                >
                                    Upgrade
                                </Button>
                            </Link>
                        </div>
                    </>
                )}

                <div className='flex items-center gap-1.5 xs:gap-2 sm:gap-3 md:gap-4 flex-shrink-0'>
                    <HeaderUserMenu />
                </div>
            </div>
        </header>
    );
}