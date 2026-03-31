"use client";

import * as React from "react";
import type { ReactNode, ErrorInfo } from "react";
import { Button } from "@/components/ui/button";

type FallbackRenderArgs = {
    error: Error | null;
    reset: () => void;
    isDev: boolean;
};

export type ErrorBoundaryProps = {
    children: ReactNode;
    fallbackRender?: (args: FallbackRenderArgs) => ReactNode;
    onReset?: () => void;
};

type ErrorBoundaryState = {
    hasError: boolean;
    error: Error | null;
};

function sendToMonitoring(error: Error, info?: ErrorInfo) {
    if (process.env.NODE_ENV !== "production") return;
    const endpoint = process.env.NEXT_PUBLIC_ERROR_MONITORING_ENDPOINT;
    if (!endpoint) return;

    try {
        const payload = {
            message: error.message,
            stack: error.stack,
            componentStack: info?.componentStack,
            url:
                typeof window !== "undefined"
                    ? window.location.href
                    : undefined,
            time: Date.now(),
        };
        const blob = new Blob([JSON.stringify(payload)], {
            type: "application/json",
        });
        if (typeof navigator !== "undefined" && "sendBeacon" in navigator) {
            navigator.sendBeacon(endpoint, blob);
        } else {
            void fetch(endpoint, {
                method: "POST",
                body: JSON.stringify(payload),
                headers: { "Content-Type": "application/json" },
            });
        }
    } catch {
        // swallow
    }
}

export class ErrorBoundary extends React.Component<
    ErrorBoundaryProps,
    ErrorBoundaryState
> {
    state: ErrorBoundaryState = { hasError: false, error: null };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        if (process.env.NODE_ENV === "development") {
            console.error("ErrorBoundary caught an error", error, info);
        }
        sendToMonitoring(error, info);
    }

    reset = () => {
        this.setState({ hasError: false, error: null });
        this.props.onReset?.();
    };

    defaultFallback = ({
        error,
        reset,
        isDev,
    }: FallbackRenderArgs): ReactNode => {
        return (
            <div className='flex min-h-[40vh] w-full items-center justify-center p-6'>
                <div className='w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm'>
                    <h2 className='mb-2 text-lg font-semibold text-slate-900'>
                        Something went wrong
                    </h2>
                    <p className='mb-4 text-sm text-slate-600'>
                        An unexpected error occurred while rendering this
                        section.
                    </p>
                    {isDev && error && (
                        <pre className='mb-4 max-h-48 overflow-auto rounded-md bg-slate-50 p-3 text-left text-xs text-slate-700'>
                            {error.message}
                            {"\n"}
                            {error.stack}
                        </pre>
                    )}
                    <div className='flex items-center justify-center gap-2'>
                        <Button onClick={reset} variant='default'>
                            Try again
                        </Button>
                        <Button
                            onClick={() => location.reload()}
                            variant='outline'
                        >
                            Reload page
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    render(): ReactNode {
        if (this.state.hasError) {
            const isDev = process.env.NODE_ENV === "development";
            const Fallback = this.props.fallbackRender ?? this.defaultFallback;
            return Fallback({
                error: this.state.error,
                reset: this.reset,
                isDev,
            });
        }
        return this.props.children;
    }
}

export default ErrorBoundary;
