"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, User, Mail, Phone, Loader2 } from "lucide-react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

export interface ProfileData {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    mobile: string;
}

type SecurityAction = "UPDATE_PASSWORD" | "CONFIGURE_TOTP" | "DISABLE_TOTP";
type MfaStatus = "enabled" | "disabled" | "unknown";

export default function Profile() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [profileData, setProfileData] = useState<ProfileData | null>(null);
    const [originalProfileData, setOriginalProfileData] =
        useState<ProfileData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [securityActionLoading, setSecurityActionLoading] =
        useState<SecurityAction | null>(null);
    const [mfaStatus, setMfaStatus] = useState<MfaStatus>("unknown");

    const refreshMfaStatus = async () => {
        try {
            const mfaRes = await fetch("/api/profile/security/status", {
                cache: "no-store",
            });
            if (!mfaRes.ok) {
                setMfaStatus("unknown");
                return;
            }

            const mfa = (await mfaRes.json()) as { enabled?: boolean };
            setMfaStatus(mfa.enabled ? "enabled" : "disabled");
        } catch {
            setMfaStatus("unknown");
        }
    };

    // Load Keycloak account data
    useEffect(() => {
        const loadAccount = async () => {
            try {
                const res = await fetch("/api/profile", {
                    cache: "no-store",
                });

                if (!res.ok) {
                    throw new Error("Failed to load profile");
                }

                const kc = await res.json();

                const mapped: ProfileData = {
                    firstName: kc.firstName ?? "",
                    lastName: kc.lastName ?? "",
                    email: kc.email ?? "",
                    username:
                        kc.username ??
                        kc.preferredUsername ??
                        kc.email?.split("@")[0] ??
                        "",
                    mobile: kc.attributes?.phoneNumber?.[0]
                        ? `${kc.attributes?.country?.[0] ?? ""} ${kc.attributes.phoneNumber[0]}`
                        : "",
                };

                setProfileData(mapped);
                setOriginalProfileData(mapped);
                await refreshMfaStatus();
            } catch (err) {
                console.error(err);
                toast.error("Unable to load profile data");
            }
        };

        void loadAccount();
    }, []);

    useEffect(() => {
        const action = searchParams.get("kc_action");
        const status = searchParams.get("kc_action_status");

        if (!action) {
            return;
        }

        if (status === "success") {
            if (action === "UPDATE_PASSWORD") {
                toast.success("Password updated successfully");
            } else if (action === "CONFIGURE_TOTP") {
                toast.success("OTP MFA enabled successfully");
                setMfaStatus("enabled");
            }
        } else if (status === "cancelled") {
            if (action === "UPDATE_PASSWORD") {
                toast.info("Password update was cancelled");
            } else if (action === "CONFIGURE_TOTP") {
                toast.info("OTP MFA setup was cancelled");
            }
        } else {
            if (action === "UPDATE_PASSWORD") {
                toast.error("Password update failed");
            } else if (action === "CONFIGURE_TOTP") {
                toast.error("OTP MFA setup failed");
            }
        }

        void refreshMfaStatus();
        router.replace("/profile");
    }, [searchParams, router]);

    if (!profileData) {
        return (
            <div>
                <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
                    <div className='flex items-center gap-3 sm:gap-4'>
                        <Skeleton className='h-10 w-10 rounded-full' />
                        <div className='space-y-2'>
                            <Skeleton className='h-8 w-52' />
                            <Skeleton className='h-4 w-64' />
                        </div>
                    </div>
                </div>

                <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4 sm:space-y-6'>
                    <Card className='border-2'>
                        <CardContent>
                            <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'>
                                <div className='flex items-center gap-3 sm:gap-4 w-full sm:w-auto'>
                                    <Skeleton className='h-16 w-16 sm:h-20 sm:w-20 rounded-full' />
                                    <div className='space-y-2 flex-1'>
                                        <Skeleton className='h-6 w-48' />
                                        <Skeleton className='h-4 w-36' />
                                        <Skeleton className='h-4 w-52' />
                                    </div>
                                </div>
                                <Skeleton className='h-10 w-32 rounded-md' />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className='border-2'>
                        <CardHeader>
                            <div className='space-y-2'>
                                <Skeleton className='h-6 w-48' />
                                <Skeleton className='h-4 w-56' />
                            </div>
                        </CardHeader>
                        <CardContent className='pt-0 space-y-4 sm:space-y-6'>
                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6'>
                                <Skeleton className='h-11 w-full' />
                                <Skeleton className='h-11 w-full' />
                            </div>
                            <Skeleton className='h-11 w-full' />
                        </CardContent>
                    </Card>

                    <Card className='border-2'>
                        <CardHeader>
                            <div className='space-y-2'>
                                <Skeleton className='h-6 w-48' />
                                <Skeleton className='h-4 w-56' />
                            </div>
                        </CardHeader>
                        <CardContent className='pt-0 space-y-4 sm:space-y-6'>
                            <Skeleton className='h-11 w-full' />
                            <Skeleton className='h-11 w-full' />
                        </CardContent>
                    </Card>

                    <Card className='border-2'>
                        <CardHeader>
                            <div className='space-y-2'>
                                <Skeleton className='h-6 w-40' />
                                <Skeleton className='h-4 w-64' />
                            </div>
                        </CardHeader>
                        <CardContent className='pt-0 space-y-4'>
                            <Skeleton className='h-4 w-72' />
                            <div className='flex flex-col sm:flex-row gap-3'>
                                <Skeleton className='h-10 w-full sm:w-40' />
                                <Skeleton className='h-10 w-full sm:w-40' />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        );
    }

    const getInitials = (firstName: string, lastName: string) =>
        `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

    const handleSaveChanges = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/profile", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    firstName: profileData.firstName,
                    lastName: profileData.lastName,
                }),
            });

            if (!res.ok) {
                throw new Error("Profile update failed");
            }

            toast.success("Profile updated successfully");
            setIsEditing(false);
            setOriginalProfileData(profileData);
            router.refresh();
        } catch {
            toast.error("Failed to update profile");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCancel = () => {
        if (originalProfileData) {
            setProfileData(originalProfileData);
        }
        setIsEditing(false);
    };

    const startSecurityAction = async (action: SecurityAction) => {
        setSecurityActionLoading(action);
        try {
            if (action === "DISABLE_TOTP") {
                const res = await fetch("/api/profile/security/mfa", {
                    method: "DELETE",
                    cache: "no-store",
                });

                if (!res.ok) {
                    const errorBody = (await res.json()) as {
                        error?: string;
                    };
                    throw new Error(
                        errorBody.error ?? "Failed to disable OTP MFA"
                    );
                }

                await refreshMfaStatus();
                toast.success("OTP MFA disabled successfully");
                setSecurityActionLoading(null);
                return;
            }

            const res = await fetch(
                `/api/profile/security/aia?action=${encodeURIComponent(action)}`
            );
            if (!res.ok) {
                throw new Error("Failed to start security action");
            }

            const data = (await res.json()) as { url?: string };
            if (!data.url) {
                throw new Error("Invalid security action URL");
            }

            window.location.href = data.url;
        } catch (error) {
            if (action === "DISABLE_TOTP" && error instanceof Error) {
                toast.error(error.message);
            } else {
                toast.error(
                    action === "UPDATE_PASSWORD"
                        ? "Unable to start password update"
                        : action === "CONFIGURE_TOTP"
                            ? "Unable to start OTP MFA setup"
                            : "Unable to disable OTP MFA"
                );
            }
            setSecurityActionLoading(null);
        }
    };

    return (
        <div>
            {/* Header */}

            <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8'>
                <div className='flex items-center gap-3 sm:gap-4'>
                    <Button
                        variant='ghost'
                        size='icon'
                        onClick={() => router.back()}
                        className='rounded-full hover:bg-gray-100 dark:hover:bg-gray-800'
                    >
                        <ArrowLeft className='h-8 w-8' />
                    </Button>
                    <div>
                        <h1 className='text-xl sm:text-2xl md:text-3xl font-bold text-gray-900 dark:text-white'>
                            Profile Settings
                        </h1>
                        <p className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5'>
                            Manage your account information
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className='max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4 sm:space-y-6'>
                {/* Profile Header Card */}
                <Card className='border-2'>
                    <CardContent>
                        <div className='flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4'>
                            <div className='flex items-center gap-3 sm:gap-4 w-full sm:w-auto'>
                                {/* Avatar */}
                                <div className='h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center flex-shrink-0'>
                                    <span className='text-2xl sm:text-3xl font-bold text-white'>
                                        {getInitials(
                                            profileData.firstName,
                                            profileData.lastName
                                        )}
                                    </span>
                                </div>

                                {/* User Info */}
                                <div className='flex-1 min-w-0'>
                                    <h2 className='text-lg sm:text-xl md:text-2xl font-bold text-gray-900 dark:text-white truncate'>
                                        {profileData.firstName}{" "}
                                        {profileData.lastName}
                                    </h2>
                                    <p className='text-sm sm:text-base text-gray-600 dark:text-gray-400 truncate'>
                                        @{profileData.username}
                                    </p>
                                    <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-500 truncate'>
                                        {profileData.email}
                                    </p>
                                </div>
                            </div>

                            {/* Edit Profile Button */}
                            <Button
                                onClick={() => {
                                    if (isEditing) {
                                        handleCancel();
                                        return;
                                    }
                                    setIsEditing(true);
                                }}
                                className='w-full sm:w-auto bg-violet-600 hover:bg-violet-700 text-white px-6'
                            >
                                {isEditing ? "Cancel Editing" : "Edit Profile"}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Personal Information Card */}
                <Card className='border-2'>
                    <CardHeader>
                        <div className='flex items-center gap-2'>
                            <User className='h-5 w-5 text-violet-600' />
                            <div>
                                <CardTitle className='text-lg sm:text-xl font-bold text-gray-900 dark:text-white'>
                                    Personal Information
                                </CardTitle>
                                <CardDescription className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5'>
                                    Update your personal details here
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className='pt-0 space-y-4 sm:space-y-6'>
                        {/* First Name & Last Name Row */}
                        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6'>
                            <div className='space-y-2'>
                                <Label
                                    htmlFor='firstName'
                                    className='text-sm font-medium text-gray-900 dark:text-white'
                                >
                                    First Name
                                </Label>
                                <Input
                                    id='firstName'
                                    value={profileData.firstName}
                                    onChange={e =>
                                        setProfileData({
                                            ...profileData,
                                            firstName: e.target.value,
                                        })
                                    }
                                    className='h-10 sm:h-11'
                                    disabled={!isEditing}
                                />
                            </div>
                            <div className='space-y-2'>
                                <Label
                                    htmlFor='lastName'
                                    className='text-sm font-medium text-gray-900 dark:text-white'
                                >
                                    Last Name
                                </Label>
                                <Input
                                    id='lastName'
                                    value={profileData.lastName}
                                    onChange={e =>
                                        setProfileData({
                                            ...profileData,
                                            lastName: e.target.value,
                                        })
                                    }
                                    className='h-10 sm:h-11'
                                    disabled={!isEditing}
                                />
                            </div>
                        </div>

                        {/* Username */}
                        <div className='space-y-2'>
                            <Label
                                htmlFor='username'
                                className='text-sm font-medium text-gray-900 dark:text-white'
                            >
                                Username
                            </Label>
                            <Input
                                id='username'
                                value={profileData.username}
                                className='h-10 sm:h-11'
                                disabled
                            />
                            <p className='text-xs text-gray-500 dark:text-gray-400'>
                                Username cannot be changed here
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Contact Information Card */}
                <Card className='border-2'>
                    <CardHeader>
                        <div className='flex items-center gap-2'>
                            <Mail className='h-5 w-5 text-violet-600' />
                            <div>
                                <CardTitle className='text-lg sm:text-xl font-bold text-gray-900 dark:text-white'>
                                    Contact Information
                                </CardTitle>
                                <CardDescription className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5'>
                                    Manage your email and phone number
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className='pt-0 space-y-4 sm:space-y-6'>
                        {/* Email Address */}
                        <div className='space-y-2'>
                            <Label
                                htmlFor='email'
                                className='text-sm font-medium text-gray-900 dark:text-white'
                            >
                                Email Address
                            </Label>
                            <div className='relative'>
                                <Mail className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400' />
                                <Input
                                    id='email'
                                    type='email'
                                    value={profileData.email}
                                    className='pl-10 sm:pl-11 h-10 sm:h-11'
                                    disabled
                                />
                            </div>
                            <p className='text-xs text-gray-500 dark:text-gray-400'>
                                Email cannot be changed for security reasons
                            </p>
                        </div>

                        {/* Mobile Number */}
                        <div className='space-y-2'>
                            <Label
                                htmlFor='mobile'
                                className='text-sm font-medium text-gray-900 dark:text-white'
                            >
                                Mobile Number
                            </Label>
                            <div className='relative'>
                                <Phone className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-gray-400' />
                                <Input
                                    id='mobile'
                                    type='tel'
                                    value={profileData.mobile}
                                    className='pl-10 sm:pl-11 h-10 sm:h-11'
                                    disabled
                                />
                            </div>
                            <p className='text-xs text-gray-500 dark:text-gray-400'>
                                Contact support to update your mobile number
                            </p>
                        </div>
                    </CardContent>
                </Card>

                {/* Action Buttons */}
                {isEditing && (
                    <div className='flex flex-col-reverse sm:flex-row justify-end gap-3 pt-2'>
                        <Button
                            variant='outline'
                            onClick={handleCancel}
                            disabled={isLoading}
                            className='w-full sm:w-auto px-8 h-10 sm:h-11'
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveChanges}
                            disabled={isLoading}
                            className='w-full sm:w-auto bg-violet-600 hover:bg-violet-700 text-white px-8 h-10 sm:h-11'
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                    Saving...
                                </>
                            ) : (
                                "Save Changes"
                            )}
                        </Button>
                    </div>
                )}

                {/* Security Card */}
                <Card className='border-2'>
                    <CardHeader>
                        <div className='flex items-center gap-2'>
                            <User className='h-5 w-5 text-violet-600' />
                            <div>
                                <CardTitle className='text-lg sm:text-xl font-bold text-gray-900 dark:text-white'>
                                    Security
                                </CardTitle>
                                <CardDescription className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-0.5'>
                                    Manage password and optional OTP MFA
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>

                    <CardContent className='pt-0 space-y-4'>
                        <div className='flex flex-col sm:flex-row gap-3'>
                            <Button
                                onClick={() =>
                                    startSecurityAction("UPDATE_PASSWORD")
                                }
                                disabled={securityActionLoading !== null}
                                className='w-full sm:w-auto bg-violet-600 hover:bg-violet-700 text-white'
                            >
                                {securityActionLoading === "UPDATE_PASSWORD" ? (
                                    <>
                                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                        Redirecting...
                                    </>
                                ) : (
                                    "Change Password"
                                )}
                            </Button>

                            <Button
                                onClick={() =>
                                    startSecurityAction(
                                        mfaStatus === "enabled"
                                            ? "DISABLE_TOTP"
                                            : "CONFIGURE_TOTP"
                                    )
                                }
                                disabled={securityActionLoading !== null}
                                variant='outline'
                                className='w-full sm:w-auto'
                            >
                                {securityActionLoading === "CONFIGURE_TOTP" ||
                                    securityActionLoading === "DISABLE_TOTP" ? (
                                    <>
                                        <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                                        {securityActionLoading ===
                                            "DISABLE_TOTP"
                                            ? "Updating..."
                                            : "Redirecting..."}
                                    </>
                                ) : mfaStatus === "enabled" ? (
                                    "Disable OTP MFA"
                                ) : (
                                    "Enable OTP MFA"
                                )}
                            </Button>
                        </div>
                        <p className='text-sm text-gray-600 dark:text-gray-400'>
                            Security actions open in secure account settings and
                            you will be returned to this page after completion.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}