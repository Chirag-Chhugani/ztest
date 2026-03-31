"use client";
import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ShieldAlert, LogIn } from "lucide-react";
import { resetSessionExpiredFlag } from "@/lib/session-helpers";

export default function SessionErrorHandler() {
    const { data: session, update } = useSession();
    const router = useRouter();
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    const handlingRelogin = useRef(false);
    const hasInteracted = useRef(false); // ✅ Track if user has interacted
    const initialLoadComplete = useRef(false); // ✅ Track initial load

    // ✅ Mark initial load as complete after a delay
    useEffect(() => {
        const timer = setTimeout(() => {
            initialLoadComplete.current = true;
            // console.log('[SessionErrorHandler] Initial load complete, now monitoring for errors');
        }, 2000); // Wait 2 seconds after mount
        
        return () => clearTimeout(timer);
    }, []);

    // ✅ Track user interactions (clicks, keypresses, etc.)
    useEffect(() => {
        const markInteraction = () => {
            if (!hasInteracted.current) {
                // console.log('[SessionErrorHandler] User interaction detected');
                hasInteracted.current = true;
            }
        };

        // Listen for any user interaction
        window.addEventListener('click', markInteraction);
        window.addEventListener('keydown', markInteraction);
        window.addEventListener('touchstart', markInteraction);

        return () => {
            window.removeEventListener('click', markInteraction);
            window.removeEventListener('keydown', markInteraction);
            window.removeEventListener('touchstart', markInteraction);
        };
    }, []);

    // ✅ Handle RefreshAccessTokenError from session
    useEffect(() => {
        if (session?.error === "RefreshAccessTokenError" && !handlingRelogin.current) {
            // console.log('[SessionErrorHandler] RefreshAccessTokenError detected');
            
            // ✅ Only show modal if:
            // 1. Initial load is complete (prevents showing on page load)
            // 2. User has interacted (prevents showing before user does anything)
            if (initialLoadComplete.current && hasInteracted.current) {
                // console.log('[SessionErrorHandler] Showing modal - user has interacted');
                setOpen(true);
            } else {
                // console.log('[SessionErrorHandler] Ignoring error - initial load or no interaction yet');
            }
        }
    }, [session?.error]);

    // ✅ Listen for 401 errors from API calls (these should ALWAYS show modal)
    useEffect(() => {
        const handler = (event: Event) => {
            const customEvent = event as CustomEvent;
            // console.log('[SessionErrorHandler] API 401 error received:', customEvent.detail);
            
            // ✅ API errors always show modal (user tried to do something)
            if (!handlingRelogin.current) {
                hasInteracted.current = true; // Mark as interacted
                setOpen(true);
            }
        };

        // console.log('[SessionErrorHandler] Adding event listener for API errors');
        window.addEventListener("show-session-expired-modal", handler);
        
        return () => {
            // console.log('[SessionErrorHandler] Removing event listener');
            window.removeEventListener("show-session-expired-modal", handler);
        };
    }, []);

    const handleRelogin = async () => {
        if (handlingRelogin.current) {
            // console.log('[SessionErrorHandler] Already handling relogin, ignoring');
            return;
        }

        try {
            handlingRelogin.current = true;
            // console.log('[SessionErrorHandler] Re-login clicked');
            setOpen(false);
            resetSessionExpiredFlag();
            
            // Small delay to ensure state is updated
            await new Promise(resolve => setTimeout(resolve, 100));
            
            router.push("/signin");
        } finally {
            // Reset after navigation
            setTimeout(() => {
                handlingRelogin.current = false;
            }, 2000);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(newOpen) => {
            // Prevent closing the modal unless user clicks re-login
            if (!newOpen) return;
            setOpen(newOpen);
        }}>
            <DialogContent
                className='sm:max-w-md [&>button]:cursor-pointer'
                showCloseButton={false}
                onInteractOutside={e => e.preventDefault()}
                onEscapeKeyDown={e => e.preventDefault()}
            >
                <div className='flex items-start gap-4'>
                    <div className='mt-1 inline-flex items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5 size-10'>
                        <ShieldAlert className='size-5' aria-hidden='true' />
                    </div>
                    <div className='flex-1'>
                        <DialogHeader className='text-left'>
                            <DialogTitle>Session expired</DialogTitle>
                            <DialogDescription>
                                For your security, your session ended. Please
                                sign in again to continue.
                            </DialogDescription>
                        </DialogHeader>
                    </div>
                </div>
                <DialogFooter>
                    <Button
                        onClick={handleRelogin}
                        disabled={handlingRelogin.current}
                        className='cursor-pointer w-full sm:w-auto'
                    >
                        <LogIn className='size-4' />
                        {handlingRelogin.current ? 'Redirecting...' : 'Re-login'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}