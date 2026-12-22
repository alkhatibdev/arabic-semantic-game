"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { ToastProvider } from "@/components/ui/ToastProvider";

/** App-wide client context, mounted once in app/layout.tsx. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    // Players who ask their system for less motion get fades instead of movement.
    <MotionConfig reducedMotion="user">
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
}
