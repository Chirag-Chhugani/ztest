// lib/auth-utils.ts
import { toast } from 'sonner';
import { FormikProps } from "formik";


interface PhoneFormValues {
  phoneNumber: string;
  [key: string]: unknown;
}

interface EmailFormValues {
  email: string;
  [key: string]: unknown;
}

interface RegisterFormValues {
  phoneNumber?: string;
  email?: string;
  [key: string]: unknown;
}

const BASE_API = process.env.NEXT_PUBLIC_BASE_API;

const API_ENDPOINTS = {
  register: `${BASE_API}/api/users/register`,
  verify_phone: `${BASE_API}/api/users/verify-phone`,
  verify_code: `${BASE_API}/api/users/verify-code`,
  verify_email: `${BASE_API}/api/users/verify-email`,
  verify_email_code: `${BASE_API}/api/users/verify-email-code`,
  blog_api: `${BASE_API}/api/rss`,
};

// ==================== PHONE VERIFICATION ====================

export const handleSendVerificationCode = async (
  formik: FormikProps<PhoneFormValues>,
  setGeneratedCode: (code: string | null) => void, 
  sendTimeoutRef: React.MutableRefObject<NodeJS.Timeout | undefined>, 
  setIsSending: (sending: boolean) => void, 
  setCoolDownTime: (time: number) => void, 
  coolDownTime: number
) => {
  if (!formik.values.phoneNumber) {
    formik.setFieldTouched("phoneNumber", true);
    toast.error("Please enter your phone number");
    return;
  }
  
  if (formik.errors.phoneNumber) {
    toast.error(formik.errors.phoneNumber);
    return;
  }

  try {
    const response = await fetch(API_ENDPOINTS.verify_phone, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phoneNumber: formik.values.phoneNumber }),
    });

    const data = await response.json();

    // Handle rate limiting (429)
    if (response.status === 429) {
      setCoolDownTime(data.retryAfter || 120);
      toast.error(data.message || "Too many attempts. Please wait before trying again.");
      localStorage.setItem("coolDownTime", String(data.retryAfter || 120));
      setIsSending(false);
      return;
    }

    if (response.ok) {
      setGeneratedCode(data.result?.code || null);
      setCoolDownTime(120);
      localStorage.setItem("coolDownTime", "120");
      setIsSending(true);
      // toast.success(data.message || "Verification code sent to your phone!");
    } else {
      toast.error(data.message || "Failed to send verification code. Please try again.");
    }
  } catch (error) {
    console.error("Error sending verification code:", error);
    toast.error("An unexpected error occurred. Please try again later.");
  } finally {
    // Clear any existing timeout
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
    }
    // Set a timeout to re-enable the button
    sendTimeoutRef.current = setTimeout(() => {
      setIsSending(false);
    }, coolDownTime * 1000); // Convert to milliseconds
  }
};

export const handleVerifyCode = async (
  formik: FormikProps<PhoneFormValues>,
  verificationCode: string, 
  setIsVerified: (verified: boolean) => void
) => {
  if (!formik.values.phoneNumber) {
    toast.error("Please enter your phone number");
    return;
  }
  
  if (!verificationCode || verificationCode.length !== 6) {
    toast.error("Please enter the 6-digit verification code");
    return;
  }

  try {
    const response = await fetch(API_ENDPOINTS.verify_code, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        phoneNumber: formik.values.phoneNumber,
        code: verificationCode,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      setIsVerified(true);
      toast.success("Phone verified successfully!");
    } else {
      toast.error(data.message || "Invalid verification code");
    }
  } catch (error) {
    console.error("Error verifying code:", error);
    toast.error("Failed to verify code. Please try again.");
  }
};

// ==================== EMAIL VERIFICATION ====================

export const handleSendVerificationCodeEmail = async (
  formik: FormikProps<EmailFormValues>,
  setGeneratedCodeEmail: (code: string | null) => void, 
  sendTimeoutRef: React.MutableRefObject<NodeJS.Timeout | undefined>, 
  setIsEmailSending: (sending: boolean) => void, 
  setEmailCoolDownTime: (time: number) => void, 
  emailCoolDownTime: number
) => {
  if (!formik.values.email) {
    formik.setFieldTouched("email", true);
    toast.error("Please enter your email address");
    return;
  }
  
  if (formik.errors.email) {
    toast.error(formik.errors.email);
    return;
  }

  try {
    const response = await fetch(API_ENDPOINTS.verify_email, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: formik.values.email }),
    });

    const data = await response.json();

    // Handle rate limiting (429)
    if (response.status === 429) {
      setEmailCoolDownTime(data.retryAfter || 120);
      toast.error(data.message || "Too many attempts. Please wait before trying again.");
      localStorage.setItem("emailCoolDownTime", String(data.retryAfter || 120));
      setIsEmailSending(false);
      return;
    }

    if (response.ok) {
      setGeneratedCodeEmail(data.result?.code || null);
      setEmailCoolDownTime(120);
      localStorage.setItem("emailCoolDownTime", "120");
      setIsEmailSending(true);
      // toast.success(data.message || "Verification code sent to your email!");
    } else {
      toast.error(data.message || "Failed to send verification code. Please try again.");
    }
  } catch (error) {
    console.error("Error sending verification code:", error);
    toast.error("Something went wrong. Please try again later.");
  } finally {
    // Clear any existing timeout
    if (sendTimeoutRef.current) {
      clearTimeout(sendTimeoutRef.current);
    }
    // Set a timeout to re-enable the button
    sendTimeoutRef.current = setTimeout(() => {
      setIsEmailSending(false);
    }, emailCoolDownTime * 1000); // Convert to milliseconds
  }
};

export const handleVerifyCodeEmail = async (
  formik: FormikProps<EmailFormValues>,
  emailVerificationCode: string, 
  setIsEmailVerified: (verified: boolean) => void
) => {
  if (!formik.values.email) {
    toast.error("Please enter your email address");
    return;
  }
  
  if (!emailVerificationCode || emailVerificationCode.length !== 6) {
    toast.error("Please enter the 6-digit verification code");
    return;
  }

  try {
    const response = await fetch(API_ENDPOINTS.verify_email_code, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: formik.values.email,
        code: emailVerificationCode,
      }),
    });

    const data = await response.json();

    if (response.ok) {
      setIsEmailVerified(true);
      toast.success("Email verified successfully!");
    } else {
      toast.error(data.message || "Invalid verification code");
    }
  } catch (error) {
    console.error("Error verifying code:", error);
    toast.error("Failed to verify code. Please try again.");
  }
};

// ==================== FINAL REGISTRATION ====================

export const handleSubmit = async (values: RegisterFormValues, redirectPath?: string) => {
  try {
    const response = await fetch(API_ENDPOINTS.register, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(values),
    });

    const data = await response.json();

    if (response.ok) {
      toast.success(data.message || "Registration successful!");
      // Redirect to thank you page or signin
      if (redirectPath) {
        window.location.href = redirectPath;
      } else {
        window.location.href = "/signin?registered=true";
      }
    } else {
      toast.error(data.error?.errorMessage || data.message || "Registration failed");
    }
  } catch (error) {
    console.error("Error registering user:", error);
    toast.error("Failed to register. Please try again.");
  }
};

// ==================== UTILITY FUNCTIONS ====================

// Clear all cooldown timers (call this on logout or when needed)
export const clearAllCooldowns = () => {
  localStorage.removeItem("coolDownTime");
  localStorage.removeItem("emailCoolDownTime");
};

// Get remaining cooldown time from localStorage
export const getRemainingCooldown = (type: 'phone' | 'email'): number => {
  const key = type === 'phone' ? 'coolDownTime' : 'emailCoolDownTime';
  const stored = localStorage.getItem(key);
  return stored ? parseInt(stored, 10) : 0;
};