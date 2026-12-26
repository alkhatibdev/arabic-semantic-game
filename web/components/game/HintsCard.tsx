import { Card } from "@/components/ui/Card";
import { IconBulb } from "@/components/ui/icons";
import type { WodHint } from "@/types/game";
import { HintList } from "./HintList";
import { HintRequest } from "./HintRequest";
import { copy } from "@/lib/copy";

interface HintsCardProps {
  hints: WodHint[];
  maxHints: number;
  requestedAt: number | null;
  error: string | null;
  onRequest: () => void;
}

/** Hints on wide screens, always in view beside the map. */
export function HintsCard({ hints, maxHints, requestedAt, error, onRequest }: HintsCardProps) {
  return (
    <Card className="flex flex-col gap-3.5 p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <IconBulb width={18} height={18} className="text-band-close" />
          {copy.hints.title}
        </h2>
        <span className="text-xs font-semibold text-muted tabular-nums">
          {copy.hints.count(hints.length, maxHints)}
        </span>
      </div>
      <HintList hints={hints} />
      <HintRequest
        used={hints.length}
        max={maxHints}
        requestedAt={requestedAt}
        error={error}
        onRequest={onRequest}
      />
    </Card>
  );
}
