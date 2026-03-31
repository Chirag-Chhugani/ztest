"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { isValidPhoneNumber } from "libphonenumber-js";
import { Check, Loader2, Mail, User, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

// ─── Privacy Policy Modal ──────────────────────────────────────────────────────
function PrivacyPolicyModal({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        },
        [onClose]
    );

    useEffect(() => {
        if (isOpen) {
            document.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "auto";
        }
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "auto";
        };
    }, [isOpen, handleKeyDown]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[1000] flex items-center justify-center"
            style={{
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                backdropFilter: "blur(5px)",
            }}
            onClick={onClose}
        >
            <div
                className="bg-white flex flex-col"
                style={{
                    width: "80%",
                    height: "90%",
                    padding: "20px",
                    borderRadius: "12px",
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Close button — float-right, red, matching React CustomModal exactly */}
                <div className="overflow-hidden">
                    <button
                        onClick={onClose}
                        className="bg-red-600 cursor-pointer px-4 mb-2 hover:bg-red-500 font-medium py-3 rounded-lg text-white float-right"
                        aria-label="Close modal"
                    >
                        Close
                    </button>
                </div>

                {/* Title */}
                <h2 className="text-xl font-semibold mb-4">Privacy Policy</h2>

                {/* PDF iframe */}
                <iframe
                    src="/zataprivacypolicies.pdf"
                    title="Privacy Policy"
                    className="w-full border-none rounded-lg"
                    style={{ height: "calc(100% - 60px)" }}
                    aria-label="Embedded content for Privacy Policy"
                />
            </div>
        </div>
    );
}


interface FormData {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    country: string;
    utm_campaign: string;
    utm_medium: string;
    utm_source: string;
    utm_term: string;
    utm_content: string;
    utm_id: string;
    referral_id: string;
}

interface PhoneCountry {
    dialCode: string;
    countryCode: string;
    name: string;
}

const UTM_KEYS = [
    "utm_campaign",
    "utm_source",
    "utm_medium",
    "utm_term",
    "utm_content",
    "utm_id",
    "referral_id",
] as const;

type UTMKey = (typeof UTM_KEYS)[number];

const getPasswordStrength = (
    pwd: string
): { score: number; label: string; color: string } => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[@$!%*?&#^()\-_=+{};:,<.>]/.test(pwd)) score++;

    if (score <= 2) return { score, label: "Weak", color: "bg-red-500" };
    if (score === 3) return { score, label: "Fair", color: "bg-yellow-500" };
    if (score === 4) return { score, label: "Good", color: "bg-blue-500" };
    return { score, label: "Strong", color: "bg-green-500" };
};

export default function SignUpPage() {
    const router = useRouter();

    const [formData, setFormData] = useState<FormData>({
        username: "",
        email: "",
        password: "",
        confirmPassword: "",
        firstName: "",
        lastName: "",
        phoneNumber: "",
        country: "",
        utm_campaign: "",
        utm_source: "",
        utm_medium: "",
        utm_term: "",
        utm_content: "",
        utm_id: "",
        referral_id: "",
    });

    const [error, setError] = useState<string>("");
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isCheck, setIsCheck] = useState<boolean>(false);
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
    const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>(
        {}
    );
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showConfirmPassword, setShowConfirmPassword] =
        useState<boolean>(false);

    // ─── UTM Parameter Capture ────────────────────────────────────────────────
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);

        const utmFromUrl = Object.fromEntries(
            UTM_KEYS.map((key) => [key, params.get(key)])
        ) as Record<UTMKey, string | null>;

        const isAnyParamPresent = Object.values(utmFromUrl).some(
            (v) => v !== null
        );

        let utmParams: Record<UTMKey, string>;

        if (isAnyParamPresent) {
            // Save fresh UTM params to localStorage for future visits
            localStorage.setItem("utm_params", JSON.stringify(utmFromUrl));
            utmParams = Object.fromEntries(
                UTM_KEYS.map((key) => [key, utmFromUrl[key] ?? ""])
            ) as Record<UTMKey, string>;
        } else {
            // Fall back to previously stored UTM params
            const stored = localStorage.getItem("utm_params");
            if (stored) {
                const parsed = JSON.parse(stored) as Record<UTMKey, string | null>;
                utmParams = Object.fromEntries(
                    UTM_KEYS.map((key) => [key, parsed[key] ?? ""])
                ) as Record<UTMKey, string>;
            } else {
                utmParams = Object.fromEntries(
                    UTM_KEYS.map((key) => [key, ""])
                ) as Record<UTMKey, string>;
            }
        }

        setFormData((prev) => ({ ...prev, ...utmParams }));
    }, []);

    // ─── Handlers ────────────────────────────────────────────────────────────────
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        if (name === "username") {
            setFormData(prev => ({
                ...prev,
                [name]: value.replace(/\s+/g, "_"),
            }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
        if (name === "password" && touchedFields["confirmPassword"]) {
            setTouchedFields(prev => ({ ...prev, confirmPassword: true }));
        }
    };

    const handlePhoneChange = (value: string, country: PhoneCountry) => {
        const cleaned = value.replace(/[^\d+]/g, "");
        const withPlus = cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
        setFormData(prev => ({
            ...prev,
            phoneNumber: withPlus,
            country: `+${country.dialCode}`,
        }));
    };

    const handleBlur = (field: string) => {
        setTouchedFields(prev => ({ ...prev, [field]: true }));
    };

    // ─── Validation ───────────────────────────────────────────────────────────────
    const validateField = (
        name: keyof FormData,
        value: string
    ): string | null => {
        switch (name) {
            case "firstName":
                if (!value.trim()) return "First Name is required";
                if (value.length > 50) return "Must be 50 characters or less";
                if (value !== value.trim())
                    return "First Name cannot have leading or trailing spaces";
                break;
            case "lastName":
                if (!value.trim()) return "Last Name is required";
                if (value.length > 50) return "Must be 50 characters or less";
                if (value !== value.trim())
                    return "Last Name cannot have leading or trailing spaces";
                break;
            case "email":
                if (!value) return "Email is required";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
                    return "Invalid email address";
                break;
            case "username":
                if (!value) return "Username is required";
                if (value.length < 4) return "Must be at least 4 characters";
                if (/\s/.test(value)) return "Username cannot contain spaces";
                if (!/^[a-zA-Z0-9]+$/.test(value))
                    return "Special characters are not allowed";
                if (value !== value.trim())
                    return "Username cannot have leading or trailing spaces";
                break;
            case "password":
                if (!value) return "Password is required";
                if (value.length < 8) return "Must be at least 8 characters";
                if (!/[a-z]/.test(value))
                    return "Must contain at least one lowercase letter";
                if (!/[A-Z]/.test(value))
                    return "Must contain at least one uppercase letter";
                if (!/\d/.test(value))
                    return "Must contain at least one number";
                if (!/[@$!%*?&#^()\-_=+{};:,<.>]/.test(value))
                    return "Must contain at least one special character";
                break;
            case "confirmPassword":
                if (!value) return "Confirm Password is required";
                if (value !== formData.password) return "Passwords must match";
                break;
            case "phoneNumber":
                if (!value) return "Phone Number is required";
                if (!isValidPhoneNumber(value))
                    return "Enter a valid phone number";
                break;
        }
        return null;
    };

    const getFieldError = (field: keyof FormData): string | null => {
        if (!touchedFields[field]) return null;
        return validateField(field, formData[field] ?? '');
    };

    const isFormValid = (): boolean => {
        const fields: (keyof FormData)[] = [
            "firstName",
            "lastName",
            "email",
            "username",
            "password",
            "confirmPassword",
            "phoneNumber",
        ];
        return fields.every(field => !validateField(field, formData[field] ?? ''));
    };

    // ─── Submit ───────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isCheck) {
            toast.error("Please accept Privacy Policy and Terms of Service");
            return;
        }

        const fields: (keyof FormData)[] = [
            "firstName",
            "lastName",
            "email",
            "username",
            "password",
            "confirmPassword",
            "phoneNumber",
        ];
        for (const field of fields) {
            const fieldError = validateField(field, formData[field] ?? '');
            if (fieldError) {
                toast.error(fieldError);
                return;
            }
        }

        setIsLoading(true);
        setError("");

        try {
            // Exclude only passwords — UTM fields are kept in safeData
            // const { password, confirmPassword, ...safeData } = formData;
            // const payload = {
            //     ...safeData,
            //     utm_id: safeData.utm_id ?? "",
            //     referral_id: safeData.referral_id ?? "",
            //     utm_content: safeData.utm_content ?? "",
            // };
            sessionStorage.setItem("signupFormData", JSON.stringify(formData));
            router.push("/verify");
        } catch (err) {
            console.error("Signup error:", err);
            setError("Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // ─── Shared input class helper ─────────────────────────────────────────────
    const inputClass = (field: keyof FormData) =>
        `w-full pl-10 pr-4 py-3 border rounded-xl text-sm text-gray-900 placeholder-gray-400 bg-gray-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all shadow-sm ${
            getFieldError(field) ? "border-red-400" : "border-gray-200"
        }`;

    // ─── Render ───────────────────────────────────────────────────────────────────
    return (
        <div
            className='fixed inset-0 overflow-y-auto'
            style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            <div className='flex w-full min-h-full'>
                {/* ── Left panel ── */}
                <div
                    className='hidden lg:flex lg:w-[48%] flex-col justify-start gap-16 px-10 py-12 relative overflow-visible ml-36'
                >
                    <div className='relative flex items-center'>
                        <Image
                            src='/Sitelogo.svg'
                            alt='Site logo'
                            width={180}
                            height={52}
                            priority
                            className="mt-10"
                        />
                    </div>

                    <div className='relative space-y-7'>
                        <h1 className='w-full font-semibold not-italic text-4xl leading-[50px] tracking-[0.04em] uppercase'>
                            Start Your{" "}
                            <span className='bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
                                15 Day
                            </span>{" "}
                            Free Trial Now
                        </h1>

                        <p className='text-xl font-medium text-gray-700 mt-10'>
                            Experience Simple, Secure & Affordable S3-Compatible
                            Cloud Storage ideal for Backup, Archival & Scalable
                            data needs.
                        </p>

                        <div className='space-y-4 mt-10'>
                            <div className='flex items-start space-x-2'>
                                <span className='text-green-500 text-xl'>✔</span>
                                <p className='text-gray-800'>
                                    <span className='font-semibold'>S3-Compatible – </span>
                                    Seamlessly integrates with your existing tools & workflows
                                    like Veeam, Acronis, Commvault, Rclone, Vembu, and many more.
                                </p>
                            </div>
                            <div className='flex items-start space-x-2'>
                                <span className='text-green-500 text-xl'>✔</span>
                                <p className='text-gray-800'>
                                    <span className='font-semibold'>Affordable Pricing – </span>
                                    <span className='text-green-500 font-medium'>₹599</span>{" "}
                                    per TB/month (India) /{" "}
                                    <span className='text-green-500 font-medium'>$6.99</span>{" "}
                                    per TB/month (Global).
                                </p>
                            </div>
                            <div className='flex items-start space-x-2'>
                                <span className='text-green-500 text-xl'>✔</span>
                                <p className='text-gray-800'>
                                    No obligation{" "}
                                    <span className='font-medium text-green-500'>15 days</span>{" "}
                                    free trial (No credit card/ bank details required).
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Right panel ── */}
                <div className='flex-1 flex items-start justify-center px-4 py-10 lg:py-16 relative lg:mr-18'>
                    <div className='relative w-full max-w-[480px] space-y-6 bg-white rounded-2xl px-8 py-10 shadow-lg'>
                        <div className='flex lg:hidden items-center gap-2.5 justify-center'>
                            <Image
                                src='/Sitelogo.svg'
                                alt='Site logo'
                                width={160}
                                height={36}
                                priority
                            />
                        </div>

                        {error && (
                            <div className='rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-start gap-2'>
                                <span className='text-red-400 mt-0.5'>⚠</span>
                                <p className='text-sm text-red-700'>{error}</p>
                            </div>
                        )}

                        <form className='space-y-5' onSubmit={handleSubmit}>
                            {/* Name row */}
                            <div className='grid grid-cols-2 gap-3'>
                                <div className='space-y-1.5'>
                                    <label
                                        htmlFor='firstName'
                                        className='block text-sm font-semibold text-gray-900'
                                    >
                                        First Name{" "}
                                        <span className='text-red-500'>*</span>
                                    </label>
                                    <div className='relative group'>
                                        <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                            <User className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                        </div>
                                        <input
                                            id='firstName'
                                            name='firstName'
                                            type='text'
                                            value={formData.firstName}
                                            onChange={handleChange}
                                            onBlur={() => handleBlur("firstName")}
                                            className={inputClass("firstName")}
                                        />
                                    </div>
                                    {(() => {
                                        const e = getFieldError("firstName");
                                        return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                    })()}
                                </div>

                                <div className='space-y-1.5'>
                                    <label
                                        htmlFor='lastName'
                                        className='block text-sm font-semibold text-gray-900'
                                    >
                                        Last Name{" "}
                                        <span className='text-red-500'>*</span>
                                    </label>
                                    <div className='relative group'>
                                        <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                            <User className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                        </div>
                                        <input
                                            id='lastName'
                                            name='lastName'
                                            type='text'
                                            value={formData.lastName}
                                            onChange={handleChange}
                                            onBlur={() => handleBlur("lastName")}
                                            className={inputClass("lastName")}
                                        />
                                    </div>
                                    {(() => {
                                        const e = getFieldError("lastName");
                                        return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                    })()}
                                </div>
                            </div>

                            {/* Username */}
                            <div className='space-y-1.5'>
                                <label
                                    htmlFor='username'
                                    className='block text-sm font-semibold text-gray-900'
                                >
                                    Username <span className='text-red-500'>*</span>
                                </label>
                                <div className='relative group'>
                                    <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                        <User className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                    </div>
                                    <input
                                        id='username'
                                        name='username'
                                        type='text'
                                        value={formData.username}
                                        onChange={handleChange}
                                        onBlur={() => handleBlur("username")}
                                        className={inputClass("username")}
                                    />
                                </div>
                                {(() => {
                                    const e = getFieldError("username");
                                    return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                })()}
                                <p className='text-xs text-gray-400 pl-0.5'>
                                    Letters and numbers only · min 4 characters
                                </p>
                            </div>

                            {/* Email */}
                            <div className='space-y-1.5'>
                                <label
                                    htmlFor='email'
                                    className='block text-sm font-semibold text-gray-900'
                                >
                                    Email <span className='text-red-500'>*</span>
                                </label>
                                <div className='relative group'>
                                    <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                        <Mail className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                    </div>
                                    <input
                                        id='email'
                                        name='email'
                                        type='email'
                                        value={formData.email}
                                        onChange={handleChange}
                                        onBlur={() => handleBlur("email")}
                                        className={inputClass("email")}
                                    />
                                </div>
                                {(() => {
                                    const e = getFieldError("email");
                                    return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                })()}
                            </div>

                            {/* Phone */}
                            <div className='space-y-1.5'>
                                <label
                                    htmlFor='phoneNumber'
                                    className='block text-sm font-semibold text-gray-900'
                                >
                                    Phone Number <span className='text-red-500'>*</span>
                                </label>
                                <PhoneInput
                                    country={"in"}
                                    value={formData.phoneNumber}
                                    onChange={handlePhoneChange}
                                    inputStyle={{
                                        width: "100%",
                                        height: "46px",
                                        borderRadius: "0.75rem",
                                        borderColor: getFieldError("phoneNumber") ? "#f87171" : "#e5e7eb",
                                        backgroundColor: "#f9fafb",
                                        fontSize: "0.875rem",
                                        paddingLeft: "48px",
                                        boxShadow: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
                                    }}
                                    buttonStyle={{
                                        borderRadius: "0.75rem 0 0 0.75rem",
                                        borderColor: getFieldError("phoneNumber") ? "#f87171" : "#e5e7eb",
                                        backgroundColor: "#f9fafb",
                                    }}
                                    inputProps={{ onBlur: () => handleBlur("phoneNumber") }}
                                    specialLabel=''
                                />
                                {(() => {
                                    const e = getFieldError("phoneNumber");
                                    return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                })()}
                            </div>

                            {/* Password row */}
                            <div className='grid grid-cols-2 gap-3'>
                                <div className='space-y-1.5'>
                                    <label
                                        htmlFor='password'
                                        className='block text-sm font-semibold text-gray-900'
                                    >
                                        Password <span className='text-red-500'>*</span>
                                    </label>
                                    <div className='relative group'>
                                        <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                            <Lock className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                        </div>
                                        <input
                                            id='password'
                                            name='password'
                                            type={showPassword ? "text" : "password"}
                                            value={formData.password}
                                            onChange={handleChange}
                                            onBlur={() => handleBlur("password")}
                                            className={`${inputClass("password")} pr-11`}
                                            placeholder='••••••••'
                                        />
                                        <button
                                            type='button'
                                            onClick={() => setShowPassword(prev => !prev)}
                                            className='absolute inset-y-0 right-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition'
                                            tabIndex={-1}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                        >
                                            {showPassword ? <EyeOff className='w-4 h-4' /> : <Eye className='w-4 h-4' />}
                                        </button>
                                    </div>
                                    {(() => {
                                        const e = getFieldError("password");
                                        return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                    })()}
                                    {formData.password && (() => {
                                        const s = getPasswordStrength(formData.password);
                                        return (
                                            <div className='mt-1.5'>
                                                <div className='flex gap-1'>
                                                    {[1, 2, 3, 4, 5].map(i => (
                                                        <div
                                                            key={i}
                                                            className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= s.score ? s.color : "bg-gray-200"}`}
                                                        />
                                                    ))}
                                                </div>
                                                <p className='text-xs mt-1 text-gray-400'>
                                                    Strength:{" "}
                                                    <span className='font-medium text-gray-600'>{s.label}</span>
                                                </p>
                                            </div>
                                        );
                                    })()}
                                </div>

                                <div className='space-y-1.5'>
                                    <label
                                        htmlFor='confirmPassword'
                                        className='block text-sm font-semibold text-gray-900'
                                    >
                                        Confirm <span className='text-red-500'>*</span>
                                    </label>
                                    <div className='relative group'>
                                        <div className='absolute inset-y-0 left-3.5 flex items-center pointer-events-none'>
                                            <Lock className='w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition' />
                                        </div>
                                        <input
                                            id='confirmPassword'
                                            name='confirmPassword'
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={formData.confirmPassword}
                                            onChange={handleChange}
                                            onBlur={() => handleBlur("confirmPassword")}
                                            className={`${inputClass("confirmPassword")} pr-11`}
                                            placeholder='••••••••'
                                        />
                                        <button
                                            type='button'
                                            onClick={() => setShowConfirmPassword(prev => !prev)}
                                            className='absolute inset-y-0 right-3.5 flex items-center text-gray-400 hover:text-gray-600 focus:outline-none transition'
                                            tabIndex={-1}
                                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                        >
                                            {showConfirmPassword ? <EyeOff className='w-4 h-4' /> : <Eye className='w-4 h-4' />}
                                        </button>
                                    </div>
                                    {(() => {
                                        const e = getFieldError("confirmPassword");
                                        return e ? <p className='text-xs text-red-600'>{e}</p> : null;
                                    })()}
                                </div>
                            </div>

                            <p className='text-xs text-gray-400 -mt-2'>
                                Min 8 chars · uppercase · lowercase · number · special character
                            </p>

                            {/* Privacy Policy checkbox */}
                            <div className='flex items-start gap-2.5'>
                                <div className='inline-flex items-center mt-0.5'>
                                    <label className='flex items-center cursor-pointer relative'>
                                        <input
                                            type='checkbox'
                                            className='peer h-5 w-5 cursor-pointer transition-all rounded shadow hover:shadow-md border border-gray-300 appearance-none checked:bg-blue-600 checked:border-blue-600'
                                            id='policy'
                                            checked={isCheck}
                                            onChange={() => setIsCheck(prev => !prev)}
                                        />
                                        <span className='absolute text-white opacity-0 peer-checked:opacity-100 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'>
                                            <Check className='w-3 h-3' />
                                        </span>
                                    </label>
                                </div>
                                <label
                                    htmlFor='policy'
                                    className='text-sm text-gray-500 cursor-pointer leading-relaxed'
                                >
                                    I have read and accept the{" "}
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(true)}
                                        className='cursor-pointer font-semibold text-blue-600 hover:text-blue-500 transition hover:underline'
                                    >
                                        Privacy Policy
                                    </button>
                                </label>
                            </div>

                            {/* Submit */}
                            <button
                                type='submit'
                                disabled={ isLoading}
                                className='w-full cursor-pointer mt-2 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 hover:opacity-90 active:scale-[0.98] transition-all shadow-md shadow-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed'
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 className='w-4 h-4 animate-spin' />
                                        Please wait...
                                    </>
                                ) : (
                                    <>
                                        Create account
                                        <svg className='w-4 h-4' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
                                            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2.5} d='M17 8l4 4m0 0l-4 4m4-4H3' />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className='relative flex items-center gap-3'>
                            <div className='flex-1 h-px bg-gray-100' />
                            <span className='text-xs text-gray-400 font-medium'>or</span>
                            <div className='flex-1 h-px bg-gray-100' />
                        </div>

                        {/* Sign in link */}
                        <p className='text-center text-sm text-gray-500'>
                            Already have an account?{" "}
                            <Link
                                href='/signin'
                                className='font-semibold text-blue-600 hover:text-blue-500 transition'
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>
            </div>

            {/* Privacy Policy Modal */}
            <PrivacyPolicyModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </div>
    );
}