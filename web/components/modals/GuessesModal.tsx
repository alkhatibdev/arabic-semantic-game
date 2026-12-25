import { GuessList } from "@/components/game/GuessList";
import type { Guess } from "@/types/game";
import { Modal } from "./Modal";
import { copy } from "@/lib/copy";

interface GuessesModalProps {
  guesses: Guess[];
  latestId?: number;
  onClose: () => void;
}

/** Every guess, on phones. Wide screens list them in the side panel. */
export function GuessesModal({ guesses, latestId, onClose }: GuessesModalProps) {
  return (
    <Modal title={copy.guesses.title(guesses.length)} onClose={onClose}>
      <GuessList guesses={guesses} latestId={latestId} />
    </Modal>
  );
}
