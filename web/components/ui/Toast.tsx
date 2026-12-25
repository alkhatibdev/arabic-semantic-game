"use client";

import { useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { IconAlert, IconCheck, IconClose } from "./icons";
import { copy } from "@/lib/copy";

export type ToastType = "success" | "info" | "error" | "warning" | "default";

export interface ToastProps {
  id: string;
  message: string;
  type?: ToastType;
  duration?: number;
  onClose: (id: string) => void;
}

const ICONS: Record<ToastType, ReactNode> = {
  success: <IconCheck className="text-ink" width={16} height={16} />,
  info: <IconAlert className="text-ink" width={16} height={16} />,
  error: <IconAlert className="text-ink" width={16} height={16} />,
  warning: <IconAlert className="text-ink" width={16} height={16} />,
  default: <IconAlert className="text-ink" width={16} height={16} />,
};

const BADGES: Record<ToastType, string> = {
  success: "bg-gold",
  info: "bg-band-distant",
  error: "bg-coral",
  warning: "bg-coral",
  default: "bg-band-distant",
};

/** One notice in the stack at the top of the screen; see ToastProvider. */
export function Toast({ id, message, type = "default", duration = 3000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  return (
    <motion.div
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.2 }}
      role={type === "error" || type === "warning" ? "alert" : "status"}
      className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-paper py-2 ps-2.5 pe-1.5 text-ink shadow-ledge"
    >
      <span
        className={cx(
          "flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-ink",
          BADGES[type]
        )}
      >
        {ICONS[type]}
      </span>
      <p className="flex-1 text-[15px] font-semibold">{message}</p>
      <button
        type="button"
        onClick={() => onClose(id)}
        className="flex size-9 shrink-0 items-center justify-center rounded-full text-placeholder hover:text-ink"
        aria-label={copy.common.close}
      >
        <IconClose width={16} height={16} />
      </button>
    </motion.div>
  );
}
