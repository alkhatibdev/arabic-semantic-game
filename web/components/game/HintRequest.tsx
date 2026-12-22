"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconSpinner } from "@/components/ui/icons";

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
 */
export function HintRequest({ used, max, requesting, error, onRequest }: HintRequestProps) {
  const [confirming, setConfirming] = useState(false);
  const remaining = Math.max(0, max - used);

  let body;
  if (remaining === 0) {
    body = <p className="text-sm text-muted">استخدمت كل التلميحات. الكلمة بانتظارك!</p>;
  } else if (confirming) {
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
      {body}
      {error && (
        <p role="alert" className="text-sm font-semibold text-coral">
          {error}
        </p>
      )}
    </div>
  );
}
