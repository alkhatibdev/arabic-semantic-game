import { HintList } from "@/components/game/HintList";
import { HintRequest } from "@/components/game/HintRequest";
import type { WodHint } from "@/types/game";
import { Modal } from "./Modal";
import { copy } from "@/lib/copy";

interface HintModalProps {
  hints: WodHint[];
  maxHints: number;
  requestedAt: number | null;
  error: string | null;
  onRequest: () => void;
  onClose: () => void;
}

/** Hints on phones. Wide screens show the same content in the side panel. */
export function HintModal({
  hints,
  maxHints,
  requestedAt,
  error,
  onRequest,
  onClose,
}: HintModalProps) {
  return (
    <Modal title={copy.hints.modalTitle(hints.length, maxHints)} onClose={onClose}>
      <div className="flex flex-col gap-4" aria-live="polite">
        {hints.length === 0 && <p className="text-[15px] text-muted">{copy.hints.intro}</p>}
        <HintList hints={hints} />
        <HintRequest
          used={hints.length}
          max={maxHints}
          requestedAt={requestedAt}
          error={error}
          onRequest={onRequest}
        />
      </div>
    </Modal>
  );
}
