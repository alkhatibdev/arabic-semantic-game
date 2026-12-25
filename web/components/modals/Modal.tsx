"use client";

import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from "react";
import { motion } from "framer-motion";
import { IconButton } from "@/components/ui/Button";
import { IconClose } from "@/components/ui/icons";
import { cx } from "@/lib/cx";
import { copy } from "@/lib/copy";

interface ModalProps {
  /** Shown at the top, and the name screen readers announce on open. */
  title: string;
  /** A small mark after the title, such as the icon of the button that opened it. Decorative. */
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The dialog shell every modal uses: a sheet rising from the bottom on phones,
 * a centred card on wider screens.
 *
 * It handles what a dialog must: Escape and the backdrop close it, focus moves
 * in on open and back out on close, and Tab stays inside. Render it inside
 * <AnimatePresence> so it can animate out.
 */
export function Modal({ title, icon, onClose, children, className }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const close = useEffectEvent(onClose);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
        return;
      }
      if (event.key !== "Tab" || !panel) return;

      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const edge = event.shiftKey ? focusable[0] : focusable[focusable.length - 1];
      if (document.activeElement === edge) {
        event.preventDefault();
        (event.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus();
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-sky-edge/80 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 380, damping: 32 }}
        onClick={(event) => event.stopPropagation()}
        className={cx(
          "flex max-h-[88dvh] w-full flex-col rounded-t-[22px] border-[2.5px] border-b-0 border-ink bg-surface text-paper outline-none sm:max-w-md sm:rounded-[22px] sm:border-b-[2.5px] sm:shadow-ledge",
          className
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 ps-5 pe-3 pt-3 pb-2">
          <h2 id={titleId} className="flex items-center gap-2 text-lg font-bold">
            {title}
            {icon && <span aria-hidden="true">{icon}</span>}
          </h2>
          <IconButton label={copy.common.close} onClick={onClose}>
            <IconClose width={18} height={18} />
          </IconButton>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}
