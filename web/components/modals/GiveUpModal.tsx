import { Button } from "@/components/ui/Button";
import { Modal } from "./Modal";
import { copy } from "@/lib/copy";

interface GiveUpModalProps {
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before giving up, which reveals the word and ends the day's game for good. */
export function GiveUpModal({ onConfirm, onClose }: GiveUpModalProps) {
  return (
    <Modal title={copy.giveUp.title} onClose={onClose}>
      <p className="text-[15px] leading-relaxed">{copy.giveUp.body}</p>
      {/* Each label stays on one line: the buttons share a row when both fit,
          and take a row each when they don't. */}
      <div className="mt-5 flex flex-wrap gap-2.5">
        <Button tone="gold" size="lg" className="grow basis-0 whitespace-nowrap" onClick={onClose}>
          {copy.giveUp.keepGoing}
        </Button>
        <Button
          size="lg"
          className="grow basis-0 whitespace-nowrap"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {copy.giveUp.confirm}
        </Button>
      </div>
    </Modal>
  );
}
