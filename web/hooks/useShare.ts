"use client";

import { useCallback } from "react";
import { useToast } from "@/components/ui/ToastProvider";
import { copy } from "@/lib/copy";

/**
 * Shares text and a link: the system share sheet where there is one (phones),
 * the clipboard everywhere else.
 */
export function useShare() {
  const { showToast } = useToast();

  return useCallback(
    async (text: string, url: string) => {
      if (navigator.share) {
        try {
          await navigator.share({ text, url });
          return;
        } catch (error) {
          // The player closed the share sheet: nothing more to do.
          if (error instanceof DOMException && error.name === "AbortError") return;
        }
      }

      try {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        showToast(copy.share.copied, "success");
      } catch {
        showToast(copy.share.copyFailed, "warning");
      }
    },
    [showToast]
  );
}
