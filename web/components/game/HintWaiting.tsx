"use client";

import { AnimatePresence, motion } from "framer-motion";
import { IconSpinner } from "@/components/ui/icons";
import { useNow } from "@/hooks/useNow";
import { describeHintWait } from "@/lib/hintWait";
import { TWEEN } from "@/lib/motion";
import { copy } from "@/lib/copy";

/**
 * Takes the hint button's place while a hint is on its way. A new hint can
 * take minutes to write, so the message moves on as the wait goes on, and
 * once it gets long a line says the player can keep guessing meanwhile.
 */
export function HintWaiting({ requestedAt }: { requestedAt: number }) {
  const wait = describeHintWait(useNow().getTime() - requestedAt);

  return (
    <div className="flex flex-col gap-1.5 rounded-[14px] border-[2.5px] border-surface-raised px-4 py-3">
      <div className="flex items-start gap-2.5">
        <IconSpinner width={18} height={18} className="mt-0.5 shrink-0 text-band-close" />
        {/* Read out each time the message changes. */}
        <div role="status" className="flex-1 text-[15px] leading-relaxed font-semibold text-pretty">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={wait.message}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={TWEEN.fade}
            >
              {wait.message}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
      <AnimatePresence initial={false}>
        {wait.long && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            transition={TWEEN.fade}
            className="overflow-hidden ps-7 text-[13px] leading-relaxed text-pretty text-muted"
          >
            {copy.hints.keepGuessing}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
