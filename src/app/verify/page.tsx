
// // app/verify/page.tsx
// "use client";

// import React, {
//     useState,
//     useEffect,
//     useRef,
//     KeyboardEvent,
//     ClipboardEvent,
// } from "react";
// import { useRouter } from "next/navigation";
// import PhoneInput from "react-phone-input-2";
// import "react-phone-input-2/lib/style.css";
// import { Toaster, toast } from "sonner";
// import { useFormik, FormikProps } from "formik";
// import * as Yup from "yup";
// import { CountdownCircleTimer } from "react-countdown-circle-timer";
// import { Edit2 } from "lucide-react";
// import { isValidPhoneNumber } from "libphonenumber-js";
// import {
//     handleSubmit as handleFinalSubmit,
//     clearAllCooldowns,
//     getRemainingCooldown,
// } from "@/utils/auth-utils";

// // ============ Type Definitions ============

// interface FormData {
//     firstName: string;
//     lastName: string;
//     email: string;
//     username: string;
//     password: string;
//     confirmPassword: string;
//     phoneNumber: string;
//     country: string;
//     utm_campaign: string;
//     utm_medium: string;
//     utm_source: string;
//     utm_term: string;
//     utm_content: string;
//     utm_id: string;
//     referral_id: string;
//     [key: string]: string;
// }

// interface FormValues {
//     email: string;
//     phoneNumber: string;
// }

// interface CountryData {
//     dialCode: string;
//     countryCode: string;
//     format: string;
//     name: string;
// }

// const BASE_API = process.env.NEXT_PUBLIC_BASE_API;

// // ============ Direct API helpers (bypass formik dependency) ============

// const sendEmailOtp = async (email: string, showSuccess = false): Promise<boolean> => {
//     try {
//         const response = await fetch(`${BASE_API}/api/users/verify-email`, {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ email }),
//         });
//         const data = await response.json();

//         if (response.status === 429) {
//             toast.error(data.message || "Too many attempts. Please wait before trying again.");
//             return false;
//         }
//         if (response.ok) {
//             if (showSuccess) toast.success("Verification code sent to your email!");
//             return true;
//         }
//         toast.error(data.message || "Failed to send email OTP. Please try again.");
//         return false;
//     } catch (err) {
//         console.error("sendEmailOtp error:", err);
//         toast.error("An unexpected error occurred. Please try again.");
//         return false;
//     }
// };

// const sendPhoneOtp = async (phoneNumber: string, showSuccess = false): Promise<boolean> => {
//     try {
//         const response = await fetch(`${BASE_API}/api/users/verify-phone`, {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ phoneNumber }),
//         });
//         const data = await response.json();

//         if (response.status === 429) {
//             toast.error(data.message || "Too many attempts. Please wait before trying again.");
//             return false;
//         }
//         if (response.ok) {
//             if (showSuccess) toast.success("Verification code sent to your phone!");
//             return true;
//         }
//         toast.error(data.message || "Failed to send phone OTP. Please try again.");
//         return false;
//     } catch (err) {
//         console.error("sendPhoneOtp error:", err);
//         toast.error("An unexpected error occurred. Please try again.");
//         return false;
//     }
// };

// const verifyEmailOtp = async (email: string, code: string): Promise<boolean> => {
//     try {
//         const response = await fetch(`${BASE_API}/api/users/verify-email-code`, {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ email, code }),
//         });
//         const data = await response.json();
//         if (response.ok) {
//             toast.success("Email verified successfully!");
//             return true;
//         }
//         toast.error(data.message || "Invalid email verification code.");
//         return false;
//     } catch (err) {
//         console.error("verifyEmailOtp error:", err);
//         toast.error("Failed to verify code. Please try again.");
//         return false;
//     }
// };

// const verifyPhoneOtp = async (phoneNumber: string, code: string): Promise<boolean> => {
//     try {
//         const response = await fetch(`${BASE_API}/api/users/verify-code`, {
//             method: "POST",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ phoneNumber, code }),
//         });
//         const data = await response.json();
//         if (response.ok) {
//             toast.success("Phone verified successfully!");
//             return true;
//         }
//         toast.error(data.message || "Invalid phone verification code.");
//         return false;
//     } catch (err) {
//         console.error("verifyPhoneOtp error:", err);
//         toast.error("Failed to verify code. Please try again.");
//         return false;
//     }
// };

// // ============ Button Component ============

// interface ButtonProps {
//     type?: "button" | "submit" | "reset";
//     onClick?: () => void;
//     disabled?: boolean;
//     className?: string;
//     text: string;
// }

// const Button: React.FC<ButtonProps> = ({
//     type = "button",
//     onClick,
//     disabled = false,
//     className = "",
//     text,
// }) => (
//     <button type={type} onClick={onClick} disabled={disabled} className={className}>
//         {text}
//     </button>
// );

// // ============ Cooldown Hook ============

// const useCooldown = (storageKey: string) => {
//     const [cooldown, setCooldown] = useState<number>(0);

//     // Init from localStorage
//     useEffect(() => {
//         const stored = localStorage.getItem(storageKey);
//         if (stored) setCooldown(parseInt(stored, 10));
//     }, [storageKey]);

//     // Tick down
//     useEffect(() => {
//         if (cooldown <= 0) {
//             localStorage.removeItem(storageKey);
//             return;
//         }
//         const id = setInterval(() => {
//             setCooldown(prev => {
//                 const next = prev - 1;
//                 if (next <= 0) {
//                     localStorage.removeItem(storageKey);
//                     clearInterval(id);
//                     return 0;
//                 }
//                 localStorage.setItem(storageKey, String(next));
//                 return next;
//             });
//         }, 1000);
//         return () => clearInterval(id);
//     }, [cooldown, storageKey]);

//     const start = (seconds: number) => {
//         localStorage.setItem(storageKey, String(seconds));
//         setCooldown(seconds);
//     };

//     return { cooldown, start };
// };

// // ============ Main Component ============

// export default function VerifyPage() {
//     const router = useRouter();

//     const [formData, setFormData] = useState<FormData | null>(null);

//     // OTP state
//     const [emailOtp, setEmailOtp] = useState<string[]>(["", "", "", "", "", ""]);
//     const [phoneOtp, setPhoneOtp] = useState<string[]>(["", "", "", "", "", ""]);
//     const emailOtpRefs = useRef<(HTMLInputElement | null)[]>([]);
//     const phoneOtpRefs = useRef<(HTMLInputElement | null)[]>([]);

//     // Verification state
//     const [isEmailVerified, setIsEmailVerified] = useState<boolean>(false);
//     const [isPhoneVerified, setIsPhoneVerified] = useState<boolean>(false);
//     const [isCreatingAccount, setIsCreatingAccount] = useState<boolean>(false);

//     // Edit state
//     const [isEmailEditable, setIsEmailEditable] = useState<boolean>(false);
//     const [isPhoneEditable, setIsPhoneEditable] = useState<boolean>(false);
//     const [originalEmail, setOriginalEmail] = useState<string>("");
//     const [originalPhone, setOriginalPhone] = useState<string>("");

//     // OTP send tracking
//     const [emailOtpSent, setEmailOtpSent] = useState<boolean>(false);
//     const [phoneOtpSent, setPhoneOtpSent] = useState<boolean>(false);
//     const autoSentRef = useRef<boolean>(false); // fire auto-send exactly once

//     // Cooldowns
//     const emailCooldown = useCooldown("emailCoolDownTime");
//     const phoneCooldown = useCooldown("coolDownTime");

//     const emailInputRef = useRef<HTMLInputElement>(null);

//     // ── Load formData from sessionStorage ──────────────────────────────────────
//     useEffect(() => {
//         const storedData = sessionStorage.getItem("signupFormData");
//         if (!storedData) {
//             router.push("/signup");
//             return;
//         }
//         try {
//             const parsed = JSON.parse(storedData) as FormData;
//             setFormData(parsed);
//             setOriginalEmail(parsed.email);
//             setOriginalPhone(parsed.phoneNumber);
//         } catch {
//             router.push("/signup");
//         }
//     }, [router]);

//     // ── Formik (only for editable fields + validation display) ────────────────
//     const formik: FormikProps<FormValues> = useFormik<FormValues>({
//         initialValues: {
//             email: formData?.email || "",
//             phoneNumber: formData?.phoneNumber || "",
//         },
//         enableReinitialize: true,
//         validationSchema: Yup.object({
//             email: Yup.string().email("Invalid email").required("Email is required"),
//             phoneNumber: Yup.string()
//                 .required("Phone number is required")
//                 .test("is-valid-phone", "Enter a valid phone number", value =>
//                     isValidPhoneNumber(value || "")
//                 ),
//         }),
//         validateOnChange: true,
//         validateOnBlur: true,
//         onSubmit: () => {},
//     });

//     // ── Auto-send OTPs once formData + formik values are both populated ────────
//     // Gated on formik.values (not just formData) to avoid firing with empty strings.
//     useEffect(() => {
//         if (autoSentRef.current) return;
//         if (!formData) return;

//         const email = formik.values.email;
//         const phone = formik.values.phoneNumber;

//         // Wait until enableReinitialize has propagated real values
//         if (!email || !phone) return;

//         // Skip if cooldowns are already running (e.g. page refresh)
//         if (emailCooldown.cooldown > 0 || phoneCooldown.cooldown > 0) {
//             autoSentRef.current = true;
//             setEmailOtpSent(true);
//             setPhoneOtpSent(true);
//             return;
//         }

//         autoSentRef.current = true;

//         // Send both OTPs in parallel, then show a single combined toast
//         setTimeout(async () => {
//             const [emailOk, phoneOk] = await Promise.all([
//                 sendEmailOtp(email),
//                 sendPhoneOtp(phone),
//             ]);

//             if (emailOk && phoneOk) {
//                 toast.success("Verification code sent to your email and number!", {
//                     position: "bottom-right",
//                 });
//                 emailCooldown.start(120);
//                 phoneCooldown.start(120);
//                 setEmailOtpSent(true);
//                 setPhoneOtpSent(true);
//             } else {
//                 // Individual errors already shown by each helper's toast.error
//                 if (emailOk) { emailCooldown.start(120); setEmailOtpSent(true); }
//                 if (phoneOk) { phoneCooldown.start(120); setPhoneOtpSent(true); }
//             }
//         }, 300);
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//     }, [formData, formik.values.email, formik.values.phoneNumber]);

//     // ── Reset verification when email/phone changes ────────────────────────────
//     useEffect(() => {
//         if (formik.values.email !== originalEmail) {
//             setIsEmailVerified(false);
//             setEmailOtp(["", "", "", "", "", ""]);
//         }
//     }, [formik.values.email, originalEmail]);

//     useEffect(() => {
//         if (formik.values.phoneNumber !== originalPhone) {
//             setIsPhoneVerified(false);
//             setPhoneOtp(["", "", "", "", "", ""]);
//         }
//     }, [formik.values.phoneNumber, originalPhone]);

//     // ── Auto-focus email input when made editable ──────────────────────────────
//     useEffect(() => {
//         if (isEmailEditable) {
//             setTimeout(() => emailInputRef.current?.focus(), 100);
//         }
//     }, [isEmailEditable]);

//     // ── OTP input handlers ─────────────────────────────────────────────────────

//     const handleEmailOtpChange = async (index: number, value: string): Promise<void> => {
//         if (isEmailVerified || (value && !/^\d$/.test(value))) return;
//         const newOtp = [...emailOtp];
//         newOtp[index] = value;
//         setEmailOtp(newOtp);
//         if (value && index < 5) emailOtpRefs.current[index + 1]?.focus();
//         if (newOtp.every(d => d !== "")) {
//             const verified = await verifyEmailOtp(formik.values.email, newOtp.join(""));
//             if (verified) setIsEmailVerified(true);
//         }
//     };

//     const handleEmailOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>): void => {
//         if (e.key === "Backspace" && !emailOtp[index] && index > 0) {
//             emailOtpRefs.current[index - 1]?.focus();
//         }
//     };

//     const handleEmailOtpPaste = async (e: ClipboardEvent<HTMLInputElement>): Promise<void> => {
//         e.preventDefault();
//         const pasted = e.clipboardData.getData("text").slice(0, 6);
//         if (!/^\d{6}$/.test(pasted)) return;
//         setEmailOtp(pasted.split("") as string[]);
//         const verified = await verifyEmailOtp(formik.values.email, pasted);
//         if (verified) setIsEmailVerified(true);
//     };

//     const handlePhoneOtpChange = async (index: number, value: string): Promise<void> => {
//         if (isPhoneVerified || (value && !/^\d$/.test(value))) return;
//         const newOtp = [...phoneOtp];
//         newOtp[index] = value;
//         setPhoneOtp(newOtp);
//         if (value && index < 5) phoneOtpRefs.current[index + 1]?.focus();
//         if (newOtp.every(d => d !== "")) {
//             const verified = await verifyPhoneOtp(formik.values.phoneNumber, newOtp.join(""));
//             if (verified) setIsPhoneVerified(true);
//         }
//     };

//     const handlePhoneOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>): void => {
//         if (e.key === "Backspace" && !phoneOtp[index] && index > 0) {
//             phoneOtpRefs.current[index - 1]?.focus();
//         }
//     };

//     const handlePhoneOtpPaste = async (e: ClipboardEvent<HTMLInputElement>): Promise<void> => {
//         e.preventDefault();
//         const pasted = e.clipboardData.getData("text").slice(0, 6);
//         if (!/^\d{6}$/.test(pasted)) return;
//         setPhoneOtp(pasted.split("") as string[]);
//         const verified = await verifyPhoneOtp(formik.values.phoneNumber, pasted);
//         if (verified) setIsPhoneVerified(true);
//     };

//     // ── Phone input handler ────────────────────────────────────────────────────

//     const handlePhoneChange = (value: string, country: CountryData): void => {
//         if (!isPhoneEditable) return;
//         const cleaned = value.replace(/[^\d+]/g, "");
//         const withPlus = cleaned.startsWith("+") ? cleaned : `+${cleaned}`;
//         formik.setFieldValue("phoneNumber", withPlus);
//         setTimeout(() => formik.validateField("phoneNumber"), 100);
//     };

//     // ── Send / Resend handlers ─────────────────────────────────────────────────

//     const handleResendEmailOtp = async (): Promise<void> => {
//         setEmailOtp(["", "", "", "", "", ""]);
//         const ok = await sendEmailOtp(formik.values.email, true);
//         if (ok) emailCooldown.start(120);
//     };

//     const handleSendEditedEmailOtp = async (): Promise<void> => {
//         setOriginalEmail(formik.values.email);
//         setIsEmailEditable(false);
//         setEmailOtp(["", "", "", "", "", ""]);
//         const ok = await sendEmailOtp(formik.values.email, true);
//         if (ok) {
//             emailCooldown.start(120);
//             setEmailOtpSent(true);
//         }
//     };

//     const handleResendPhoneOtp = async (): Promise<void> => {
//         setPhoneOtp(["", "", "", "", "", ""]);
//         const ok = await sendPhoneOtp(formik.values.phoneNumber, true);
//         if (ok) phoneCooldown.start(120);
//     };

//     const handleSendEditedPhoneOtp = async (): Promise<void> => {
//         setOriginalPhone(formik.values.phoneNumber);
//         setIsPhoneEditable(false);
//         setPhoneOtp(["", "", "", "", "", ""]);
//         const ok = await sendPhoneOtp(formik.values.phoneNumber, true);
//         if (ok) {
//             phoneCooldown.start(120);
//             setPhoneOtpSent(true);
//         }
//     };

//     // ── Final submit ───────────────────────────────────────────────────────────

//     const handleContinue = async (): Promise<void> => {
//         if (!isEmailVerified) { toast.error("Please verify your email first"); return; }
//         if (!isPhoneVerified) { toast.error("Please verify your phone number first"); return; }
        

//          const finalFormData = {
//         ...formData!,
//         email: formik.values.email,
//         phoneNumber: formik.values.phoneNumber,
//     };
    
//         setIsCreatingAccount(true);
//         await handleFinalSubmit(finalFormData, "/thank-you");
//         setIsCreatingAccount(false);

//         clearAllCooldowns();
//         sessionStorage.removeItem("signupFormData");
//         sessionStorage.removeItem("verificationStatus");
//     };

//     // ── Derived display flags ──────────────────────────────────────────────────

//     const emailEdited = formik.values.email !== originalEmail;
//     const phoneEdited = formik.values.phoneNumber !== originalPhone;

//     const showEmailSendBtn = emailEdited;
//     const showEmailResendBtn = !emailEdited && !isEmailVerified && emailOtpSent && emailCooldown.cooldown === 0;
//     const showPhoneSendBtn = phoneEdited;
//     const showPhoneResendBtn = !phoneEdited && !isPhoneVerified && phoneOtpSent && phoneCooldown.cooldown === 0;

//     // ── Loading state ──────────────────────────────────────────────────────────

//     if (!formData) {
//         return (
//             <div className='min-h-screen flex items-center justify-center'>
//                 <div className='text-center'>
//                     <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
//                     <p className='mt-4 text-gray-600'>Loading...</p>
//                 </div>
//             </div>
//         );
//     }

//     // ── Render ─────────────────────────────────────────────────────────────────

//     return (
//         <div
//             className='fixed inset-0 overflow-y-auto'
//             style={{
//                 backgroundImage: "url(/registerBg.png)",
//                 backgroundSize: "cover",
//                 backgroundPosition: "center",
//             }}
//         >
            
//                 <div className='lg:flex justify-center w-10/12 md:w-[73%] mx-auto my-20 gap-0 py-4'>
//                     {/* Mobile heading */}
//                     <div className='lg:hidden mb-6'>
//                         <h2 className='font-semibold not-italic text-2xl leading-[30px] tracking-[0.04em] uppercase bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
//                             Verify Your Account
//                         </h2>
//                         <p className='mt-5 text-base text-gray-600'>
//                             Hi {formData.firstName}! Please verify your email and phone number.
//                         </p>
//                     </div>

//                     {/* Desktop left panel */}
//                     <div className='hidden lg:block'>
//                         <div className='space-y-5 tracking-wide leading-relaxed md:px-2 w-full md:w-11/12'>
//                             <h2 className='font-semibold not-italic text-4xl leading-[50px] tracking-[0.04em] uppercase bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
//                                 Verify Your Account
//                             </h2>
//                             <p className='mt-10 text-xl font-medium text-gray-700'>
//                                 Hi {formData.firstName}! We&apos;ve sent verification codes to your email and phone number.
//                             </p>
//                             <p className='text-xl font-medium text-gray-700'>
//                                 Experience Simple, Secure & Affordable S3-Compatible Cloud Storage ideal for Backup,
//                                 Archival & Scalable data needs.
//                             </p>
//                             <div className='space-y-3 mt-10'>
//                                 <div className='flex items-start space-x-2'>
//                                     <span className='text-green-500 text-xl'>✔</span>
//                                     <p className='text-gray-800 text-sm'>
//                                         <span className='font-semibold'>S3-Compatible – </span>
//                                         Seamlessly integrates with your existing tools & workflows.
//                                     </p>
//                                 </div>
//                                 <div className='flex items-start space-x-2'>
//                                     <span className='text-green-500 text-xl'>✔</span>
//                                     <p className='text-gray-800 text-sm'>
//                                         <span className='font-semibold'>Affordable Pricing – </span>
//                                         <span className='text-green-500 font-medium'>₹599</span> per TB/month (India)
//                                     </p>
//                                 </div>
//                                 <div className='flex items-start space-x-2'>
//                                     <span className='text-green-500 text-xl'>✔</span>
//                                     <p className='text-gray-800 text-sm'>
//                                         No obligation{" "}
//                                         <span className='font-medium text-green-500'>15 days</span> free trial
//                                     </p>
//                                 </div>
//                             </div>
//                         </div>
//                     </div>

//                     {/* Form section */}
//                     <div className='bg-white px-4 md:px-6 py-4 rounded-lg md:mt-0 shadow-lg w-full max-w-md'>
//                         <div className='lg:ms-0'>

//                             {/* ── Email Verification ── */}
//                             <div className='space-y-3'>
//                                 <h3 className='text-base font-semibold text-gray-800'>Email Verification</h3>

//                                 <div className='relative'>
//                                     <label className='text-xs font-medium text-gray-600 block mb-1'>
//                                         Email Address*
//                                     </label>
//                                     <div className='relative'>
//                                         <input
//                                             ref={emailInputRef}
//                                             type='email'
//                                             name='email'
//                                             value={formik.values.email}
//                                             onChange={formik.handleChange}
//                                             onBlur={formik.handleBlur}
//                                             readOnly={!isEmailEditable}
//                                             className={`w-full px-3 py-2 text-sm border rounded-md pr-10 transition-all ${
//                                                 isEmailEditable
//                                                     ? "bg-white border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
//                                                     : "bg-gray-50 border-gray-300 cursor-not-allowed"
//                                             } ${formik.touched.email && formik.errors.email ? "border-red-500" : ""}`}
//                                             style={{ fontSize: "14px", height: "36px" }}
//                                             placeholder='your@email.com'
//                                         />
//                                         <Edit2
//                                             onClick={() => setIsEmailEditable(true)}
//                                             className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
//                                                 isEmailEditable
//                                                     ? "text-blue-500 cursor-default"
//                                                     : "text-gray-400 cursor-pointer hover:text-blue-500"
//                                             }`}
//                                             size={16}
//                                         />
//                                     </div>
//                                     {formik.touched.email && formik.errors.email && (
//                                         <div className='text-[11px] text-red-600 mt-1'>{formik.errors.email}</div>
//                                     )}
//                                 </div>

//                                 {/* Email cooldown timer */}
//                                 {emailCooldown.cooldown > 0 && (
//                                     <div className='flex items-center space-x-2'>
//                                         <CountdownCircleTimer
//                                             isPlaying
//                                             key={emailCooldown.cooldown}
//                                             duration={120}
//                                             initialRemainingTime={emailCooldown.cooldown}
//                                             colors='#4A91F7'
//                                             size={32}
//                                             strokeWidth={4}
//                                             onComplete={() => ({ shouldRepeat: false })}
//                                         >
//                                             {({ remainingTime }) => (
//                                                 <span style={{ fontSize: "0.7rem", color: "#004777" }}>
//                                                     {remainingTime}s
//                                                 </span>
//                                             )}
//                                         </CountdownCircleTimer>
//                                         <p className='text-xs text-gray-600'>
//                                             Not received a code?{" "}
//                                             <button
//                                                 type='button'
//                                                 onClick={() =>
//                                                     window.open(
//                                                         "https://api.whatsapp.com/send?phone=919039074631&text=Hello%20Zata%20Team",
//                                                         "_blank"
//                                                     )
//                                                 }
//                                                 className='text-blue-600 hover:text-blue-800 underline'
//                                             >
//                                                 Contact us
//                                             </button>
//                                         </p>
//                                     </div>
//                                 )}

//                                 {showEmailSendBtn && (
//                                     <Button
//                                         onClick={handleSendEditedEmailOtp}
//                                         disabled={emailCooldown.cooldown > 0 || !formik.values.email || !!formik.errors.email}
//                                         className={`w-full py-1.5 text-white text-sm rounded ${
//                                             emailCooldown.cooldown > 0 || !formik.values.email || formik.errors.email
//                                                 ? "bg-gray-400 cursor-not-allowed"
//                                                 : "bg-blue-600 hover:bg-blue-700"
//                                         }`}
//                                         text='Send OTP'
//                                     />
//                                 )}

//                                 {showEmailResendBtn && (
//                                     <Button
//                                         onClick={handleResendEmailOtp}
//                                         disabled={emailCooldown.cooldown > 0}
//                                         className='w-full py-1.5 text-white text-sm rounded bg-green-600 hover:bg-green-700'
//                                         text='Resend OTP'
//                                     />
//                                 )}

//                                 {/* Email OTP boxes */}
//                                 <div>
//                                     <label className='text-xs font-medium text-gray-600 block mb-1.5'>
//                                         Verification Code
//                                     </label>
//                                     <div className='flex gap-1.5 justify-between'>
//                                         {emailOtp.map((digit, index) => (
//                                             <input
//                                                 key={index}
//                                                 ref={el => { emailOtpRefs.current[index] = el; }}
//                                                 type='text'
//                                                 inputMode='numeric'
//                                                 maxLength={1}
//                                                 value={digit}
//                                                 onChange={e => handleEmailOtpChange(index, e.target.value)}
//                                                 onKeyDown={e => handleEmailOtpKeyDown(index, e)}
//                                                 onPaste={index === 0 ? handleEmailOtpPaste : undefined}
//                                                 disabled={isEmailVerified}
//                                                 className={`w-10 h-10 text-center text-base font-semibold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${
//                                                     isEmailVerified
//                                                         ? "bg-green-50 border-green-400"
//                                                         : "border-gray-300 bg-white"
//                                                 }`}
//                                             />
//                                         ))}
//                                     </div>
//                                     {isEmailVerified && (
//                                         <p className='text-green-600 text-xs mt-1.5 flex items-center gap-1'>
//                                             <span className='text-base'>✔</span> Email verified successfully!
//                                         </p>
//                                     )}
//                                 </div>
//                             </div>

//                             {/* Divider */}
//                             <div className='relative py-2'>
//                                 <div className='absolute inset-0 flex items-center'>
//                                     <div className='w-full border-t border-gray-300'></div>
//                                 </div>
//                                 <div className='relative flex justify-center text-xs'>
//                                     <span className='px-2 bg-white text-gray-500'>and</span>
//                                 </div>
//                             </div>

//                             {/* ── Phone Verification ── */}
//                             <div className='space-y-3'>
//                                 <h3 className='text-base font-semibold text-gray-800'>Phone Verification</h3>

//                                 <div className='relative'>
//                                     <label htmlFor='phoneNumber' className='text-xs font-medium text-gray-600 block mb-1'>
//                                         Phone Number*
//                                     </label>
//                                     <div className='relative'>
//                                         <PhoneInput
//                                             country={"in"}
//                                             value={formik.values.phoneNumber}
//                                             onChange={handlePhoneChange}
//                                             disabled={!isPhoneEditable}
//                                             inputStyle={{
//                                                 borderRadius: "3px",
//                                                 height: "36px",
//                                                 boxShadow: "0.1px 0.1px",
//                                                 outline: "2px solid transparent",
//                                                 outlineOffset: "-2px",
//                                                 transition: "outline-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out",
//                                                 width: "100%",
//                                                 paddingRight: "40px",
//                                                 fontSize: "14px",
//                                                 backgroundColor: isPhoneEditable ? "#ffffff" : "#f9fafb",
//                                                 cursor: isPhoneEditable ? "text" : "not-allowed",
//                                                 borderColor: isPhoneEditable ? "#60a5fa" : "#d1d5db",
//                                             }}
//                                             inputProps={{
//                                                 onPaste: (e: React.ClipboardEvent<HTMLInputElement>) => e.preventDefault(),
//                                                 onCopy: (e: React.ClipboardEvent<HTMLInputElement>) => e.preventDefault(),
//                                                 readOnly: !isPhoneEditable,
//                                             }}
//                                             placeholder='Enter phone number'
//                                             onBlur={() => formik.setFieldTouched("phoneNumber", true)}
//                                         />
//                                         <Edit2
//                                             onClick={() => {
//                                                 setIsPhoneEditable(true);
//                                                 setTimeout(() => {
//                                                     const phoneInput = document.querySelector(".react-tel-input input") as HTMLInputElement;
//                                                     phoneInput?.focus();
//                                                 }, 100);
//                                             }}
//                                             className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
//                                                 isPhoneEditable
//                                                     ? "text-blue-500 cursor-default"
//                                                     : "text-gray-400 cursor-pointer hover:text-blue-500"
//                                             }`}
//                                             size={16}
//                                         />
//                                     </div>
//                                     {formik.touched.phoneNumber && formik.errors.phoneNumber && (
//                                         <div className='text-[11px] text-red-600 mt-1'>{formik.errors.phoneNumber}</div>
//                                     )}
//                                 </div>

//                                 {/* Phone cooldown timer */}
//                                 {phoneCooldown.cooldown > 0 && (
//                                     <div className='flex items-center space-x-2'>
//                                         <CountdownCircleTimer
//                                             isPlaying
//                                             key={phoneCooldown.cooldown}
//                                             duration={120}
//                                             initialRemainingTime={phoneCooldown.cooldown}
//                                             colors='#4A91F7'
//                                             size={32}
//                                             strokeWidth={4}
//                                             onComplete={() => ({ shouldRepeat: false })}
//                                         >
//                                             {({ remainingTime }) => (
//                                                 <span style={{ fontSize: "0.7rem", color: "#004777" }}>
//                                                     {remainingTime}s
//                                                 </span>
//                                             )}
//                                         </CountdownCircleTimer>
//                                         <p className='text-xs text-gray-600'>Wait to resend code</p>
//                                     </div>
//                                 )}

//                                 {showPhoneSendBtn && (
//                                     <Button
//                                         onClick={handleSendEditedPhoneOtp}
//                                         disabled={phoneCooldown.cooldown > 0 || !formik.values.phoneNumber || !!formik.errors.phoneNumber}
//                                         className={`w-full py-1.5 text-white text-sm rounded ${
//                                             phoneCooldown.cooldown > 0 || !formik.values.phoneNumber || formik.errors.phoneNumber
//                                                 ? "bg-gray-400 cursor-not-allowed"
//                                                 : "bg-blue-600 hover:bg-blue-700"
//                                         }`}
//                                         text='Send OTP'
//                                     />
//                                 )}

//                                 {showPhoneResendBtn && (
//                                     <Button
//                                         onClick={handleResendPhoneOtp}
//                                         disabled={phoneCooldown.cooldown > 0}
//                                         className='w-full py-1.5 text-white text-sm rounded bg-green-600 hover:bg-green-700'
//                                         text='Resend OTP'
//                                     />
//                                 )}

//                                 {/* Phone OTP boxes */}
//                                 <div>
//                                     <label className='text-xs font-medium text-gray-600 block mb-1.5'>
//                                         Verification Code
//                                     </label>
//                                     <div className='flex gap-1.5 justify-between'>
//                                         {phoneOtp.map((digit, index) => (
//                                             <input
//                                                 key={index}
//                                                 ref={el => { phoneOtpRefs.current[index] = el; }}
//                                                 type='text'
//                                                 inputMode='numeric'
//                                                 maxLength={1}
//                                                 value={digit}
//                                                 onChange={e => handlePhoneOtpChange(index, e.target.value)}
//                                                 onKeyDown={e => handlePhoneOtpKeyDown(index, e)}
//                                                 onPaste={index === 0 ? handlePhoneOtpPaste : undefined}
//                                                 disabled={isPhoneVerified}
//                                                 className={`w-10 h-10 text-center text-base font-semibold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${
//                                                     isPhoneVerified
//                                                         ? "bg-green-50 border-green-400"
//                                                         : "border-gray-300 bg-white"
//                                                 }`}
//                                             />
//                                         ))}
//                                     </div>
//                                     {isPhoneVerified && (
//                                         <p className='text-green-600 text-xs mt-1.5 flex items-center gap-1'>
//                                             <span className='text-base'>✔</span> Phone verified successfully!
//                                         </p>
//                                     )}
//                                 </div>
//                             </div>

//                             {/* Continue Button */}
//                             <div className='pt-3'>
//                                 <Button
//                                     onClick={handleContinue}
//                                     disabled={!isEmailVerified || !isPhoneVerified || isCreatingAccount}
//                                     className={`w-full py-2.5 text-white text-sm rounded-lg ${
//                                         isEmailVerified && isPhoneVerified && !isCreatingAccount
//                                             ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
//                                             : "bg-gray-400 cursor-not-allowed"
//                                     }`}
//                                     text={isCreatingAccount ? "Creating Account..." : "Create Account"}
//                                 />
//                             </div>
//                         </div>
//                     </div>
//                 </div>
//             </div>
         
        
//     );
// }












// app/verify/page.tsx
"use client";

import React, {
    useState,
    useEffect,
    useRef,
    KeyboardEvent,
    ClipboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { Toaster, toast } from "sonner";
import { useFormik, FormikProps } from "formik";
import * as Yup from "yup";
import { CountdownCircleTimer } from "react-countdown-circle-timer";
import { Edit2 } from "lucide-react";
import { isValidPhoneNumber } from "libphonenumber-js";
import {
    handleSubmit as handleFinalSubmit,
    clearAllCooldowns,
    getRemainingCooldown,
} from "@/utils/auth-utils";

// ============ Type Definitions ============

interface FormData {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
    phoneNumber: string;
    country: string;
    utm_campaign: string;
    utm_medium: string;
    utm_source: string;
    utm_term: string;
    utm_content: string;
    utm_id: string;
    referral_id: string;
    [key: string]: string;
}

interface FormValues {
    email: string;
    phoneNumber: string;
}

interface CountryData {
    dialCode: string;
    countryCode: string;
    format: string;
    name: string;
}

const BASE_API = process.env.NEXT_PUBLIC_BASE_API;

// ============ Direct API helpers (bypass formik dependency) ============

const sendEmailOtp = async (email: string, showSuccess = false): Promise<boolean> => {
    try {
        const response = await fetch(`${BASE_API}/api/users/verify-email`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
        });
        const data = await response.json();

        if (response.status === 429) {
            toast.error(data.message || "Too many attempts. Please wait before trying again.");
            return false;
        }
        if (response.ok) {
            if (showSuccess) toast.success("Verification code sent to your email!");
            return true;
        }
        toast.error(data.message || "Failed to send email OTP. Please try again.");
        return false;
    } catch (err) {
        console.error("sendEmailOtp error:", err);
        toast.error("An unexpected error occurred. Please try again.");
        return false;
    }
};

const sendPhoneOtp = async (phoneNumber: string, showSuccess = false): Promise<boolean> => {
    try {
        const response = await fetch(`${BASE_API}/api/users/verify-phone`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber }),
        });
        const data = await response.json();

        if (response.status === 429) {
            toast.error(data.message || "Too many attempts. Please wait before trying again.");
            return false;
        }
        if (response.ok) {
            if (showSuccess) toast.success("Verification code sent to your phone!");
            return true;
        }
        toast.error(data.message || "Failed to send phone OTP. Please try again.");
        return false;
    } catch (err) {
        console.error("sendPhoneOtp error:", err);
        toast.error("An unexpected error occurred. Please try again.");
        return false;
    }
};

const verifyEmailOtp = async (email: string, code: string): Promise<boolean> => {
    try {
        const response = await fetch(`${BASE_API}/api/users/verify-email-code`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, code }),
        });
        const data = await response.json();
        if (response.ok) {
            toast.success("Email verified successfully!");
            return true;
        }
        toast.error(data.message || "Invalid email verification code.");
        return false;
    } catch (err) {
        console.error("verifyEmailOtp error:", err);
        toast.error("Failed to verify code. Please try again.");
        return false;
    }
};

const verifyPhoneOtp = async (phoneNumber: string, code: string): Promise<boolean> => {
    try {
        const response = await fetch(`${BASE_API}/api/users/verify-code`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phoneNumber, code }),
        });
        const data = await response.json();
        if (response.ok) {
            toast.success("Phone verified successfully!");
            return true;
        }
        toast.error(data.message || "Invalid phone verification code.");
        return false;
    } catch (err) {
        console.error("verifyPhoneOtp error:", err);
        toast.error("Failed to verify code. Please try again.");
        return false;
    }
};

// ============ Button Component ============

interface ButtonProps {
    type?: "button" | "submit" | "reset";
    onClick?: () => void;
    disabled?: boolean;
    className?: string;
    text: string;
}

const Button: React.FC<ButtonProps> = ({
    type = "button",
    onClick,
    disabled = false,
    className = "",
    text,
}) => (
    <button type={type} onClick={onClick} disabled={disabled} className={className}>
        {text}
    </button>
);

// ============ Cooldown Hook ============

const useCooldown = (storageKey: string) => {
    const [cooldown, setCooldown] = useState<number>(0);

    // Init from localStorage
    useEffect(() => {
        const stored = localStorage.getItem(storageKey);
        if (stored) setCooldown(parseInt(stored, 10));
    }, [storageKey]);

    // Tick down
    useEffect(() => {
        if (cooldown <= 0) {
            localStorage.removeItem(storageKey);
            return;
        }
        const id = setInterval(() => {
            setCooldown(prev => {
                const next = prev - 1;
                if (next <= 0) {
                    localStorage.removeItem(storageKey);
                    clearInterval(id);
                    return 0;
                }
                localStorage.setItem(storageKey, String(next));
                return next;
            });
        }, 1000);
        return () => clearInterval(id);
    }, [cooldown, storageKey]);

    const start = (seconds: number) => {
        localStorage.setItem(storageKey, String(seconds));
        setCooldown(seconds);
    };

    return { cooldown, start };
};

// ============ Main Component ============

export default function VerifyPage() {
    const router = useRouter();

    const [formData, setFormData] = useState<FormData | null>(null);

    // OTP state
    const [emailOtp, setEmailOtp] = useState<string[]>(["", "", "", "", "", ""]);
    const emailOtpRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Verification state
    const [isEmailVerified, setIsEmailVerified] = useState<boolean>(false);
    const [isCreatingAccount, setIsCreatingAccount] = useState<boolean>(false);

    // Edit state
    const [isEmailEditable, setIsEmailEditable] = useState<boolean>(false);
    const [originalEmail, setOriginalEmail] = useState<string>("");

    // OTP send tracking
    const [emailOtpSent, setEmailOtpSent] = useState<boolean>(false);
    const autoSentRef = useRef<boolean>(false); // fire auto-send exactly once

    // Cooldowns
    const emailCooldown = useCooldown("emailCoolDownTime");

    const emailInputRef = useRef<HTMLInputElement>(null);

    // ── Load formData from sessionStorage ──────────────────────────────────────
    useEffect(() => {
        const storedData = sessionStorage.getItem("signupFormData");
        if (!storedData) {
            router.push("/signup");
            return;
        }
        try {
            const parsed = JSON.parse(storedData) as FormData;
            setFormData(parsed);
            setOriginalEmail(parsed.email);
        } catch {
            router.push("/signup");
        }
    }, [router]);

    // ── Formik (only for editable fields + validation display) ────────────────
    const formik: FormikProps<FormValues> = useFormik<FormValues>({
        initialValues: {
            email: formData?.email || "",
            phoneNumber: formData?.phoneNumber || "",
        },
        enableReinitialize: true,
        validationSchema: Yup.object({
            email: Yup.string().email("Invalid email").required("Email is required"),
            phoneNumber: Yup.string()
                .required("Phone number is required")
                .test("is-valid-phone", "Enter a valid phone number", value =>
                    isValidPhoneNumber(value || "")
                ),
        }),
        validateOnChange: true,
        validateOnBlur: true,
        onSubmit: () => {},
    });

    // ── Auto-send OTPs once formData + formik values are both populated ────────
    // Gated on formik.values (not just formData) to avoid firing with empty strings.
    useEffect(() => {
        if (autoSentRef.current) return;
        if (!formData) return;

        const email = formik.values.email;
        const phone = formik.values.phoneNumber;

        // Wait until enableReinitialize has propagated real values
        if (!email || !phone) return;

        // Skip if cooldowns are already running (e.g. page refresh)
        if (emailCooldown.cooldown > 0 ) {
            autoSentRef.current = true;
            setEmailOtpSent(true);
            return;
        }

        autoSentRef.current = true;

        // Send both OTPs in parallel, then show a single combined toast
       setTimeout(async () => {
    const emailOk = await sendEmailOtp(email);

    if (emailOk) {
        toast.success("Verification code sent to your email!", {
            position: "bottom-right",
        });
        emailCooldown.start(120);
        setEmailOtpSent(true);
    }
}, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData, formik.values.email, formik.values.phoneNumber]);

    // ── Reset verification when email/phone changes ────────────────────────────
    useEffect(() => {
        if (formik.values.email !== originalEmail) {
            setIsEmailVerified(false);
            setEmailOtp(["", "", "", "", "", ""]);
        }
    }, [formik.values.email, originalEmail]);

    // ── Auto-focus email input when made editable ──────────────────────────────
    useEffect(() => {
        if (isEmailEditable) {
            setTimeout(() => emailInputRef.current?.focus(), 100);
        }
    }, [isEmailEditable]);

    // ── OTP input handlers ─────────────────────────────────────────────────────

    const handleEmailOtpChange = async (index: number, value: string): Promise<void> => {
        if (isEmailVerified || (value && !/^\d$/.test(value))) return;
        const newOtp = [...emailOtp];
        newOtp[index] = value;
        setEmailOtp(newOtp);
        if (value && index < 5) emailOtpRefs.current[index + 1]?.focus();
        if (newOtp.every(d => d !== "")) {
            const verified = await verifyEmailOtp(formik.values.email, newOtp.join(""));
            if (verified) setIsEmailVerified(true);
        }
    };

    const handleEmailOtpKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>): void => {
        if (e.key === "Backspace" && !emailOtp[index] && index > 0) {
            emailOtpRefs.current[index - 1]?.focus();
        }
    };

    const handleEmailOtpPaste = async (e: ClipboardEvent<HTMLInputElement>): Promise<void> => {
        e.preventDefault();
        const pasted = e.clipboardData.getData("text").slice(0, 6);
        if (!/^\d{6}$/.test(pasted)) return;
        setEmailOtp(pasted.split("") as string[]);
        const verified = await verifyEmailOtp(formik.values.email, pasted);
        if (verified) setIsEmailVerified(true);
    };


    // ── Send / Resend handlers ─────────────────────────────────────────────────

    const handleResendEmailOtp = async (): Promise<void> => {
        setEmailOtp(["", "", "", "", "", ""]);
        const ok = await sendEmailOtp(formik.values.email, true);
        if (ok) emailCooldown.start(120);
    };

    const handleSendEditedEmailOtp = async (): Promise<void> => {
        setOriginalEmail(formik.values.email);
        setIsEmailEditable(false);
        setEmailOtp(["", "", "", "", "", ""]);
        const ok = await sendEmailOtp(formik.values.email, true);
        if (ok) {
            emailCooldown.start(120);
            setEmailOtpSent(true);
        }
    };

   
    

    // ── Final submit ───────────────────────────────────────────────────────────

    const handleContinue = async (): Promise<void> => {
        if (!isEmailVerified) { toast.error("Please verify your email first"); return; }


         const finalFormData = {
        ...formData!,
        email: formik.values.email,
        phoneNumber: formik.values.phoneNumber,
    };
    
        setIsCreatingAccount(true);
        await handleFinalSubmit(finalFormData, "/thank-you");
        setIsCreatingAccount(false);

        clearAllCooldowns();
        sessionStorage.removeItem("signupFormData");
        sessionStorage.removeItem("verificationStatus");
    };

    // ── Derived display flags ──────────────────────────────────────────────────

    const emailEdited = formik.values.email !== originalEmail;
    

    const showEmailSendBtn = emailEdited;
    const showEmailResendBtn = !emailEdited && !isEmailVerified && emailOtpSent && emailCooldown.cooldown === 0;
   

    // ── Loading state ──────────────────────────────────────────────────────────

    if (!formData) {
        return (
            <div className='min-h-screen flex items-center justify-center'>
                <div className='text-center'>
                    <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto'></div>
                    <p className='mt-4 text-gray-600'>Loading...</p>
                </div>
            </div>
        );
    }

    // ── Render ─────────────────────────────────────────────────────────────────

    return (
        <div
            className='fixed inset-0 overflow-y-auto'
            style={{
                backgroundImage: "url(/registerBg.png)",
                backgroundSize: "cover",
                backgroundPosition: "center",
            }}
        >
            
                <div className='lg:flex justify-center w-10/12 md:w-[73%] mx-auto my-20 gap-0 py-4'>
                    {/* Mobile heading */}
                    <div className='lg:hidden mb-6'>
                        <h2 className='font-semibold not-italic text-2xl leading-[30px] tracking-[0.04em] uppercase bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
                            Verify Your Account
                        </h2>
                        <p className='mt-5 text-base text-gray-600'>
                            Hi {formData.firstName}! Please verify your email and phone number.
                        </p>
                    </div>

                    {/* Desktop left panel */}
                    <div className='hidden lg:block'>
                        <div className='space-y-5 tracking-wide leading-relaxed md:px-2 w-full md:w-11/12'>
                            <h2 className='font-semibold not-italic text-4xl leading-[50px] tracking-[0.04em] uppercase bg-gradient-to-r from-[#497BFF] to-[#A541F9] bg-clip-text text-transparent'>
                                Verify Your Account
                            </h2>
                            <p className='mt-10 text-xl font-medium text-gray-700'>
                                Hi {formData.firstName}! We&apos;ve sent verification codes to your email and phone number.
                            </p>
                            <p className='text-xl font-medium text-gray-700'>
                                Experience Simple, Secure & Affordable S3-Compatible Cloud Storage ideal for Backup,
                                Archival & Scalable data needs.
                            </p>
                            <div className='space-y-3 mt-10'>
                                <div className='flex items-start space-x-2'>
                                    <span className='text-green-500 text-xl'>✔</span>
                                    <p className='text-gray-800 text-sm'>
                                        <span className='font-semibold'>S3-Compatible – </span>
                                        Seamlessly integrates with your existing tools & workflows.
                                    </p>
                                </div>
                                <div className='flex items-start space-x-2'>
                                    <span className='text-green-500 text-xl'>✔</span>
                                    <p className='text-gray-800 text-sm'>
                                        <span className='font-semibold'>Affordable Pricing – </span>
                                        <span className='text-green-500 font-medium'>₹599</span> per TB/month (India)
                                    </p>
                                </div>
                                <div className='flex items-start space-x-2'>
                                    <span className='text-green-500 text-xl'>✔</span>
                                    <p className='text-gray-800 text-sm'>
                                        No obligation{" "}
                                        <span className='font-medium text-green-500'>15 days</span> free trial
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Form section */}
                    <div className='bg-white px-4 md:px-6 py-4 rounded-lg md:mt-0 shadow-lg w-full max-w-md'>
                        <div className='lg:ms-0'>

                            {/* ── Email Verification ── */}
                            <div className='space-y-3'>
                                <h3 className='text-base font-semibold text-gray-800'>Email Verification</h3>

                                <div className='relative'>
                                    <label className='text-xs font-medium text-gray-600 block mb-1'>
                                        Email Address*
                                    </label>
                                    <div className='relative'>
                                        <input
                                            ref={emailInputRef}
                                            type='email'
                                            name='email'
                                            value={formik.values.email}
                                            onChange={formik.handleChange}
                                            onBlur={formik.handleBlur}
                                            readOnly={!isEmailEditable}
                                            className={`w-full px-3 py-2 text-sm border rounded-md pr-10 transition-all ${
                                                isEmailEditable
                                                    ? "bg-white border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                    : "bg-gray-50 border-gray-300 cursor-not-allowed"
                                            } ${formik.touched.email && formik.errors.email ? "border-red-500" : ""}`}
                                            style={{ fontSize: "14px", height: "36px" }}
                                            placeholder='your@email.com'
                                        />
                                        <Edit2
                                            onClick={() => setIsEmailEditable(true)}
                                            className={`absolute right-3 top-1/2 -translate-y-1/2 transition-colors ${
                                                isEmailEditable
                                                    ? "text-blue-500 cursor-default"
                                                    : "text-gray-400 cursor-pointer hover:text-blue-500"
                                            }`}
                                            size={16}
                                        />
                                    </div>
                                    {formik.touched.email && formik.errors.email && (
                                        <div className='text-[11px] text-red-600 mt-1'>{formik.errors.email}</div>
                                    )}
                                </div>

                                {/* Email cooldown timer */}
                                {emailCooldown.cooldown > 0 && (
                                    <div className='flex items-center space-x-2'>
                                        <CountdownCircleTimer
                                            isPlaying
                                            key={emailCooldown.cooldown}
                                            duration={120}
                                            initialRemainingTime={emailCooldown.cooldown}
                                            colors='#4A91F7'
                                            size={32}
                                            strokeWidth={4}
                                            onComplete={() => ({ shouldRepeat: false })}
                                        >
                                            {({ remainingTime }) => (
                                                <span style={{ fontSize: "0.7rem", color: "#004777" }}>
                                                    {remainingTime}s
                                                </span>
                                            )}
                                        </CountdownCircleTimer>
                                        <p className='text-xs text-gray-600'>
                                            Not received a code?{" "}
                                            <button
                                                type='button'
                                                onClick={() =>
                                                    window.open(
                                                        "https://api.whatsapp.com/send?phone=919039074631&text=Hello%20Zata%20Team",
                                                        "_blank"
                                                    )
                                                }
                                                className='text-blue-600 hover:text-blue-800 underline'
                                            >
                                                Contact us
                                            </button>
                                        </p>
                                    </div>
                                )}

                                {showEmailSendBtn && (
                                    <Button
                                        onClick={handleSendEditedEmailOtp}
                                        disabled={emailCooldown.cooldown > 0 || !formik.values.email || !!formik.errors.email}
                                        className={`w-full py-1.5 text-white text-sm rounded ${
                                            emailCooldown.cooldown > 0 || !formik.values.email || formik.errors.email
                                                ? "bg-gray-400 cursor-not-allowed"
                                                : "bg-blue-600 hover:bg-blue-700"
                                        }`}
                                        text='Send OTP'
                                    />
                                )}

                                {showEmailResendBtn && (
                                    <Button
                                        onClick={handleResendEmailOtp}
                                        disabled={emailCooldown.cooldown > 0}
                                        className='w-full py-1.5 text-white text-sm rounded bg-green-600 hover:bg-green-700'
                                        text='Resend OTP'
                                    />
                                )}

                                {/* Email OTP boxes */}
                                <div>
                                    <label className='text-xs font-medium text-gray-600 block mb-1.5'>
                                        Verification Code
                                    </label>
                                    <div className='flex gap-1.5 justify-between'>
                                        {emailOtp.map((digit, index) => (
                                            <input
                                                key={index}
                                                ref={el => { emailOtpRefs.current[index] = el; }}
                                                type='text'
                                                inputMode='numeric'
                                                maxLength={1}
                                                value={digit}
                                                onChange={e => handleEmailOtpChange(index, e.target.value)}
                                                onKeyDown={e => handleEmailOtpKeyDown(index, e)}
                                                onPaste={index === 0 ? handleEmailOtpPaste : undefined}
                                                disabled={isEmailVerified}
                                                className={`w-10 h-10 text-center text-base font-semibold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${
                                                    isEmailVerified
                                                        ? "bg-green-50 border-green-400"
                                                        : "border-gray-300 bg-white"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                    {isEmailVerified && (
                                        <p className='text-green-600 text-xs mt-1.5 flex items-center gap-1'>
                                            <span className='text-base'>✔</span> Email verified successfully!
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Divider */}
                            <div className='relative py-2'>
                                <div className='absolute inset-0 flex items-center'>
                                    <div className='w-full border-t border-gray-300'></div>
                                </div>
                                <div className='relative flex justify-center text-xs'>
                                    <span className='px-2 bg-white text-gray-500'>and</span>
                                </div>
                            </div>

                            {/* ── Phone Verification ── */}
                            <div className='space-y-3'>
                                <h3 className='text-base font-semibold text-gray-800'>Phone Verification</h3>

                                <div className='relative'>
                                    <label htmlFor='phoneNumber' className='text-xs font-medium text-gray-600 block mb-1'>
                                        Phone Number*
                                    </label>
                                    {formik.touched.phoneNumber && formik.errors.phoneNumber && (
                                        <div className='text-[11px] text-red-600 mt-1'>{formik.errors.phoneNumber}</div>
                                    )}
                                </div>

                               

                               

                              
                                {/* Phone OTP boxes */}
                                <div>
                                    <label className='text-xs font-medium text-gray-600 block mb-1.5'>
                                        Verification Code
                                    </label>
                                    <div className='flex gap-1.5 justify-between'>
                                      
                                    </div>
                                    
                                </div>
                            </div>

                            {/* Continue Button */}
                            <div className='pt-3'>
                                <Button
                                    onClick={handleContinue}
                                    disabled={!isEmailVerified  || isCreatingAccount}
                                    className={`w-full py-2.5 text-white text-sm rounded-lg ${
                                        isEmailVerified && !isCreatingAccount
                                            ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                                            : "bg-gray-400 cursor-not-allowed"
                                    }`}
                                    text={isCreatingAccount ? "Creating Account..." : "Create Account"}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
         
        
    );
}