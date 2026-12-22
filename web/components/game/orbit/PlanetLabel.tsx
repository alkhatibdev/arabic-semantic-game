"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { cx } from "@/lib/cx";
import { SPRING, TWEEN } from "@/lib/motion";
import { LABEL, LABEL_ORIGIN, type LabelPlacement, type Planet } from "@/lib/orbit";

interface PlanetLabelProps {
  planet: Planet;
  placement: LabelPlacement;
  highlighted: boolean;
  scale: number;
}

/**
 * A guess's word and score, beside its planet, growing out from it. Labels
 * are HTML over the map, so text renders crisply. Render them inside
 * <AnimatePresence>: a label that moves to another side, or loses its place,
 * fades out.
 */
export function PlanetLabel({ planet, placement, highlighted, scale }: PlanetLabelProps) {
  const height = LABEL.height * scale;
  // Hang the label from its anchor the same way the layout measured it.
  const origin = LABEL_ORIGIN[placement.side];
  const style: CSSProperties = {
    left: placement.x,
    top: placement.y,
    translate: `${-origin.x * 100}% ${-origin.y * 100}%`,
    transformOrigin: `${origin.x * 100}% ${origin.y * 100}%`,
    height,
    paddingInline: LABEL.paddingX * scale,
    fontSize: LABEL.fontSize * scale,
    lineHeight: `${height - 4}px`,
  };
  return (
    <motion.span
      className={cx(
        "absolute rounded-full border-2 border-ink bg-paper whitespace-nowrap text-ink tabular-nums",
        // Gold is the word's colour; the latest guess stands out by being raised.
        highlighted ? "font-bold shadow-ledge-sm" : "font-semibold"
      )}
      style={style}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, transition: TWEEN.fade }}
      transition={SPRING.pop}
    >
      {planet.text}
    </motion.span>
  );
}
