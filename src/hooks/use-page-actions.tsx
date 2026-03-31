"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUserAccess } from "@/hooks/use-account-status";
import { SuspensionDialog } from "@/components/SuspensionDialog";
import type { PageButton } from "@/config/page-common.config"; 

export function usePageActions() {
  const { status } = useUserAccess();
  const [dialogOpen, setDialogOpen] = useState(false);
  const router = useRouter();

  const handleButtonClick = (btn: PageButton) => {
    // If user is suspended but button is NOT billing-related → block
    const isBillingRoute =
      typeof btn.action === "string" && btn.action.startsWith("/billing");

    if (status === "suspended" && !isBillingRoute) {
      setDialogOpen(true);
      return;
    }

    // Normal behavior for active or billing buttons
    if (typeof btn.action === "function") {
      btn.action();
    } else if (typeof btn.action === "string") {
      // For routes, trigger navigation or event
      if (btn.action.startsWith("event:")) {
        window.dispatchEvent(new CustomEvent(btn.action.replace("event:", "")));
      } else {
        router.push(btn.action);
      }
    }
  };

  const Dialog = (
    <SuspensionDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
  );

  return { handleButtonClick, Dialog };
}
