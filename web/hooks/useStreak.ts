"use client";

import { useEffect, useState } from "react";
import { getStreak } from "@/lib/api";
import { getUserId } from "@/lib/session";

/**
 * The player's win streak, asked for once `active` turns true: when today's
 * game has been won, the only win that can extend it. Null until then, and if
 * the request fails: the result reads fine without it.
 */
export function useStreak(active: boolean): number | null {
  const [streak, setStreak] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    getStreak(getUserId())
      .then((result) => {
        if (!cancelled) setStreak(result.streak);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [active]);

  return active ? streak : null;
}
