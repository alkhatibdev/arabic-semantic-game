"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { TWEEN } from "@/lib/motion";
import { copy } from "@/lib/copy";
import { HintWaiting } from "./HintWaiting";

interface HintRequestProps {
  used: number;
  max: number;
  /** When the hint on its way was asked for, or null when none is. */
  requestedAt: number | null;
  error: string | null;
  onRequest: () => void;
}

/**
 * The "اطلب تلميحاً" button. Hints are few and show in the shared result, so
 * the first tap asks for confirmation and the second one spends the hint.
 * While the hint is on its way, a message about the wait takes the button's
 * place. Each step fades into the next in place.
 */
export function HintRequest({ used, max, requestedAt, error, onRequest }: HintRequestProps) {
  const [confirming, setConfirming] = useState(false);
  const remaining = Math.max(0, max - used);

  const step =
    remaining === 0 ? "done" : requestedAt !== null ? "waiting" : confirming ? "confirm" : "ask";
  let body;
  if (step === "done") {
    body = <p className="text-sm text-muted">{copy.hints.allUsed}</p>;
  } else if (requestedAt !== null) {
    body = <HintWaiting requestedAt={requestedAt} />;
  } else if (step === "confirm") {
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">{copy.hints.confirm(used + 1, max)}</p>
        <div className="flex gap-2">
          <Button
            tone="gold"
            className="flex-1"
            onClick={() => {
              setConfirming(false);
              onRequest();
            }}
          >
            {copy.hints.reveal}
          </Button>
          <Button className="flex-1" onClick={() => setConfirming(false)}>
            {copy.hints.notNow}
          </Button>
        </div>
      </div>
    );
  } else {
    body = (
      <Button className="w-full" onClick={() => setConfirming(true)}>
        {copy.hints.request}
        <span className="rounded-full border-2 border-ink bg-coral px-2 text-xs leading-[18px] font-bold">
          {copy.hints.left(remaining)}
        </span>
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={TWEEN.fade}
        >
          {body}
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={TWEEN.fade}
            className="text-sm font-semibold text-coral"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
