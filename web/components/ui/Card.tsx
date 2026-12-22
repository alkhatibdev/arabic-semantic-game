import type { HTMLAttributes } from "react";
import { cx } from "@/lib/cx";

/** The raised panel used for drawers, side panels and dialogs. */
export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        "rounded-[22px] border-[2.5px] border-ink bg-surface text-paper shadow-ledge",
        className
      )}
      {...props}
    />
  );
}
