import { Button } from "@/components/ui/Button";
import { Modal } from "./Modal";

interface GiveUpModalProps {
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before giving up, which reveals the word and ends the day's game for good. */
export function GiveUpModal({ onConfirm, onClose }: GiveUpModalProps) {
  return (
    <Modal title="تستسلم؟" onClose={onClose}>
      <p className="text-[15px] leading-relaxed">
        ستظهر الكلمة السرية وينتهي تحدي هذا اليوم، ولن تكون لك نتيجة تشاركها.
      </p>
      <div className="mt-5 flex gap-2.5">
        <Button tone="gold" size="lg" className="flex-1" onClick={onClose}>
          أكمل المحاولة
        </Button>
        <Button
          size="lg"
          className="flex-1"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          نعم، استسلم
        </Button>
      </div>
    </Modal>
  );
}
