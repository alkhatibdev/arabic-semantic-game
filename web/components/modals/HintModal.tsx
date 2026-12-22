import { HintList } from "@/components/game/HintList";
import { HintRequest } from "@/components/game/HintRequest";
import type { WodHint } from "@/types/game";
import { Modal } from "./Modal";

interface HintModalProps {
  hints: WodHint[];
  maxHints: number;
  requesting: boolean;
  error: string | null;
  onRequest: () => void;
  onClose: () => void;
}

/** Hints on phones. Wide screens show the same content in the side panel. */
export function HintModal({
  hints,
  maxHints,
  requesting,
  error,
  onRequest,
  onClose,
}: HintModalProps) {
  return (
    <Modal title={`التلميحات · ${hints.length} من ${maxHints}`} onClose={onClose}>
      <div className="flex flex-col gap-4" aria-live="polite">
        {hints.length === 0 && (
          <p className="text-[15px] text-muted">
            كل تلميح يكشف شيئاً عن معنى الكلمة السرية دون أن يذكرها.
          </p>
        )}
        <HintList hints={hints} />
        <HintRequest
          used={hints.length}
          max={maxHints}
          requesting={requesting}
          error={error}
          onRequest={onRequest}
        />
      </div>
    </Modal>
  );
}
