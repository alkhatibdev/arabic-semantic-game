import { ProximityLegend } from "@/components/game/ProximityLegend";
import { Button } from "@/components/ui/Button";
import { RichText } from "@/components/ui/RichText";
import { copy } from "@/lib/copy";
import { Modal } from "./Modal";

const { help } = copy;

// The same mark as the help button in the top bar, without the ledge, since
// this one is not a button.
const HELP_MARK = (
  <span className="flex size-7 items-center justify-center rounded-full border-2 border-ink bg-surface-raised text-base">
    ؟
  </span>
);

/** How to play. Opens by itself on a first visit, and from the "؟" button after that. */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title={help.title} icon={HELP_MARK} onClose={onClose}>
      <div className="flex flex-col gap-5 text-[15px] leading-relaxed">
        {help.intro.map((line) => (
          <p key={line}>
            <RichText text={line} />
          </p>
        ))}

        <section className="flex flex-col gap-3 rounded-2xl bg-sky px-4 pt-3 pb-4">
          <h3 className="text-sm font-bold">{help.scaleTitle}</h3>
          <p className="text-sm text-muted">
            <RichText text={help.scale} />
          </p>
          <ProximityLegend />
        </section>

        {help.outro.map((line) => (
          <p key={line}>
            <RichText text={line} />
          </p>
        ))}

        <Button tone="gold" size="lg" onClick={onClose} className="w-full">
          {help.start}
        </Button>
      </div>
    </Modal>
  );
}
