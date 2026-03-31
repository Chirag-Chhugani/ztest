"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";

export function SuspensionDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();

  const handleGoToBilling = () => {
    onClose(); 
    router.push("/billing"); 
  };

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-md [&>button]:hidden"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-red-600 font-semibold">
            Account Suspended
          </DialogTitle>
          <DialogDescription className="text-slate-600 mt-2">
            Your account is currently <strong>suspended</strong>.{" "}
            To continue using this feature, please visit your billing page.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex justify-end mt-4">
          <Button
            className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
            onClick={handleGoToBilling}
          >
            Go to Billing
            <ExternalLink className="ml-2 h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
