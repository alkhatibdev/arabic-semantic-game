"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { IconSpinner } from "@/components/ui/icons";
import { TWEEN } from "@/lib/motion";

interface HintRequestProps {
  used: number;
  max: number;
  requesting: boolean;
  error: string | null;
  onRequest: () => void;
}

/**
 * The "اطلب تلميحاً" button. Hints are few and show in the shared result, so
 * the first tap asks for confirmation and the second one spends the hint.
 * Each step fades into the next in place.
 */
export function HintRequest({ used, max, requesting, error, onRequest }: HintRequestProps) {
  const [confirming, setConfirming] = useState(false);
  const remaining = Math.max(0, max - used);

  const step = remaining === 0 ? "done" : confirming ? "confirm" : "ask";
  let body;
  if (step === "done") {
    body = <p className="text-sm text-muted">استخدمت كل التلميحات. الكلمة بانتظارك!</p>;
  } else if (step === "confirm") {
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          تكشف التلميح {used + 1} من {max}؟ يظهر عدد التلميحات في النتيجة التي تشاركها.
        </p>
        <div className="flex gap-2">
          <Button
            tone="gold"
            className="flex-1"
            onClick={() => {
              setConfirming(false);
              onRequest();
            }}
          >
            اكشف التلميح
          </Button>
          <Button className="flex-1" onClick={() => setConfirming(false)}>
            ليس الآن
          </Button>
        </div>
      </div>
    );
  } else {
    body = (
      <Button className="w-full" disabled={requesting} onClick={() => setConfirming(true)}>
        {requesting ? (
          <>
            <IconSpinner width={18} height={18} />
            جارٍ تجهيز التلميح…
          </>
        ) : (
          <>
            اطلب تلميحاً
            <span className="rounded-full border-2 border-ink bg-coral px-2 text-xs leading-[18px] font-bold">
              بقي {remaining}
            </span>
          </>
        )}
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
