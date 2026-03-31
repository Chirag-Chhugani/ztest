"use client";

import axios from "axios";
import { useCallback } from "react";

type InitiatePaymentParams = {
    amount: number;
    email: string;
    contact: string;
    duration: number;
    storage: number;
    plan_Name: string;
    razorpayName: string;
    coupon?: string;
    periodStart?: string;
    periodEnd?: string;
};

type PaymentCallbacks = {
    onSuccess?: () => void;
    onFailure?: (error: unknown) => void;
};

async function loadRazorpayScript(): Promise<void> {
    if (typeof window === "undefined") return;

    if (document.querySelector<HTMLScriptElement>('script[src*="checkout.razorpay.com"]')) {
        return;
    }

    await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Razorpay SDK"));
        document.body.appendChild(script);
    });
}

export function usePaymentSystem() {
    const RAZORPAY_KEY = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

    const initiatePayment = useCallback(
        async (params: InitiatePaymentParams, callbacks?: PaymentCallbacks) => {
            try {
                if (typeof window === "undefined") {
                    throw new Error("Payment can only be initiated in the browser");
                }

                if (!RAZORPAY_KEY) {
                    throw new Error("Razorpay key is not configured");
                }

                await loadRazorpayScript();

                // 1️⃣ Create order on backend
                const { data } = await axios.post("/api/billing/create-payment-order", params);
                if (!data.success) throw new Error(data.message || "Order creation failed");

                // 2️⃣ Launch Razorpay checkout
                const options = {
                    key: RAZORPAY_KEY,
                    amount: data.totalAmount * 100,
                    currency: "INR",
                    name: "Zata Cloud Billing",
                    description: `Purchase ${params.plan_Name} Plan`,
                    order_id: data.order_id,
                    prefill: {
                        email: params.email,
                        contact: params.contact,
                        name: params.razorpayName,
                    },
                    theme: { color: "#0f172a" },
                    handler: async (response: {
                        razorpay_payment_id: string;
                        razorpay_order_id: string;
                        razorpay_signature: string;
                    }) => {
                        try {
                            const verifyPayload = {
                                payment_id: response.razorpay_payment_id,
                                order_id: response.razorpay_order_id,
                                signature: response.razorpay_signature,
                            };

                            const verify = await axios.post("/api/billing/verify-payment", verifyPayload);
                            if (verify.data.success) {
                                callbacks?.onSuccess?.();
                            } else {
                                throw new Error("Payment verification failed");
                            }
                        } catch (error) {
                            callbacks?.onFailure?.(error);
                        }
                    },
                    modal: {
                        ondismiss: () => {
                            callbacks?.onFailure?.(
                                new Error("Payment modal was closed by the user")
                            );
                        },
                    },
                };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const razor = new (window as any).Razorpay(options);
                razor.open();
            } catch (error) {
                console.error("Payment initiation failed:", error);
                callbacks?.onFailure?.(error);
                throw error;
            }
        },
        [RAZORPAY_KEY]
    );

    return { initiatePayment };
}
