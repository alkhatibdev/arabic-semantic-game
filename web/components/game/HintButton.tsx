import { raisedClass } from "@/components/ui/Button";
import { IconBulb } from "@/components/ui/icons";
import { hintsLeftLabel } from "@/lib/arabic";
import { cx } from "@/lib/cx";

interface HintButtonProps {
  remaining: number;
  onClick: () => void;
  className?: string;
}

/** Opens the hints on phones. The badge counts the hints still available. */
export function HintButton({ remaining, onClick, className }: HintButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`التلميحات: ${hintsLeftLabel(remaining)}`}
      title="التلميحات"
      className={cx(raisedClass({ size: "lg", shape: "icon" }), "relative", className)}
    >
      <IconBulb width={22} height={22} />
      {remaining > 0 && (
        <span
          aria-hidden="true"
          className="absolute -end-[9px] -top-[9px] h-[22px] min-w-[22px] rounded-full border-2 border-ink bg-coral px-1 text-center text-xs leading-[18px] font-bold text-ink tabular-nums"
        >
          {remaining}
        </span>
      )}
    </button>
  );
}
