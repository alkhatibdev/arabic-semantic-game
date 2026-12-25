"use client";

import { motion } from "framer-motion";
import { IconButton, raisedClass } from "@/components/ui/Button";
import { IconGitHub } from "@/components/ui/icons";
import { Logo } from "@/components/ui/Logo";
import { TWEEN } from "@/lib/motion";
import { SOURCE_URL } from "@/lib/site";
import { formatChallengeDate } from "@/lib/utils";
import { DateNav } from "./DateNav";
import { copy } from "@/lib/copy";

interface TopBarProps {
  date: string;
  gameNumber: number;
  onShowHelp: () => void;
}

/**
 * The logo leads; everything else stays small and dark so it never outweighs
 * it. On phones the challenge's date sits under the logo, which leaves the
 * other end of the bar free for actions; on wide screens the two share a row.
 * It fades in as the game opens.
 */
export function TopBar({ date, gameNumber, onShowHelp }: TopBarProps) {
  return (
    <motion.header
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ ...TWEEN.fade, duration: 0.4 }}
      className="flex shrink-0 items-start justify-between gap-3 ps-5 pe-4 pt-[max(10px,env(safe-area-inset-top))] pb-2 lg:h-[76px] lg:items-center lg:px-8 lg:py-0"
    >
      <h1 className="sr-only">{copy.header.heading(gameNumber, formatChallengeDate(date))}</h1>

      <div className="flex flex-col items-start gap-2 lg:flex-row lg:items-center lg:gap-5">
        <Logo />
        <DateNav date={date} gameNumber={gameNumber} />
      </div>

      {/*
        Actions, at the end of the bar: IconButtons with size="sm" and
        tone="surface", links styled the same way with raisedClass(), or a
        small Button for a text action such as signing in.
        A phone has room for about four. The row is the logo's height, so the
        buttons line up with it.
      */}
      <div className="flex h-8 items-center gap-2 lg:h-auto">
        {/* A new tab, so following it never loses a game in progress. */}
        <a
          href={SOURCE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={copy.header.source}
          title={copy.header.source}
          className={raisedClass({ tone: "surface", size: "sm", shape: "icon" })}
        >
          <IconGitHub width={18} height={18} />
        </a>
        <IconButton
          size="sm"
          tone="surface"
          label={copy.help.title}
          onClick={onShowHelp}
          className="text-lg"
        >
          <span aria-hidden="true">؟</span>
        </IconButton>
      </div>
    </motion.header>
  );
}
