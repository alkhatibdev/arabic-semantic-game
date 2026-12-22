import { GuessList } from "@/components/game/GuessList";
import type { Guess } from "@/types/game";
import { Modal } from "./Modal";

interface GuessesModalProps {
  guesses: Guess[];
  latestId?: number;
  onClose: () => void;
}

/** Every guess, on phones. Wide screens list them in the side panel. */
export function GuessesModal({ guesses, latestId, onClose }: GuessesModalProps) {
  return (
    <Modal title={`التخمينات · ${guesses.length}`} onClose={onClose}>
      <GuessList guesses={guesses} latestId={latestId} />
    </Modal>
  );
}
