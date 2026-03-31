// components/demo-video-modal.tsx
"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Dialog, DialogContent , DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function DemoVideoModal() {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleOpen = () => setIsOpen(true);
        window.addEventListener("open-demo-video", handleOpen);
        return () => window.removeEventListener("open-demo-video", handleOpen);
    }, []);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent
                showCloseButton={false}
                className="
                    flex flex-col
                    p-0 gap-0
                    w-[50vw]
                    h-[70vh]
                    max-w-none
                    sm:max-w-none
                    mx-auto my-10
                    overflow-hidden
                    rounded-lg
                    [&>button]:hidden
                "
            >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b bg-white shrink-0">
                    <DialogTitle className="text-lg font-semibold">
                        Create and Manage Cloud Storage Buckets on Zata
                    </DialogTitle>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsOpen(false)}
                        className="h-8 w-8 cursor-pointer"
                    >
                        <X className="h-4 w-4"/>
                    </Button>
                </div>

                {/* Video - with embed parameter to hide Supademo header */}
                <div className="flex-1 w-full overflow-hidden">
                    <iframe
                        src="https://app.supademo.com/embed/cmk3vm3f44ltkgmn8boht1e09"
                        className="w-full h-full block"
                        frameBorder="0"
                        allow="clipboard-write"
                        allowFullScreen
                    />
                </div>
            </DialogContent>
        </Dialog>
    );
}