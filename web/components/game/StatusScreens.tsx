import Link from "next/link";
import { Button, raisedClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconAlert } from "@/components/ui/icons";
import { LogoMark } from "@/components/ui/Logo";
import type { LoadError } from "@/lib/errors";
import { copy } from "@/lib/copy";

/** Shown while a challenge loads. */
export function LoadingScreen() {
  return (
    <div
      role="status"
      className="flex h-dvh flex-col items-center justify-center gap-4 bg-sky-glow"
    >
      <LogoMark size={56} orbiting />
      <p className="text-sm text-muted">{copy.status.loading}</p>
    </div>
  );
}

interface ErrorScreenProps {
  error: LoadError;
  onRetry: () => void;
}

/** Shown when a challenge cannot load, with a way to try again or go to today's. */
export function ErrorScreen({ error, onRetry }: ErrorScreenProps) {
  return (
    <div className="flex h-dvh items-center justify-center bg-sky-glow p-4">
      <Card className="flex w-full max-w-sm flex-col items-center gap-4 px-6 pt-7 pb-6 text-center">
        <span className="flex size-12 items-center justify-center rounded-full border-[2.5px] border-ink bg-coral text-ink">
          <IconAlert width={24} height={24} />
        </span>
        <h1 className="text-lg font-bold">{error.message}</h1>
        <div className="flex w-full flex-col gap-3">
          {error.retryable && (
            <Button tone="gold" size="lg" onClick={onRetry}>
              {copy.status.retry}
            </Button>
          )}
          <Link
            href="/"
            className={raisedClass({ tone: error.retryable ? "paper" : "gold", size: "lg" })}
          >
            {copy.days.today}
          </Link>
        </div>
      </Card>
    </div>
  );
}
