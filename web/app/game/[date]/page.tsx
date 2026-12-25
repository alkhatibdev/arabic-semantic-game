import type { Metadata } from "next";
import { GameBoard } from "@/components/game/GameBoard";
import { getChallenge } from "@/lib/api";
import { formatChallengeDate } from "@/lib/utils";
import { copy } from "@/lib/copy";

type Props = {
  params: Promise<{ date: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { date } = await params;

  try {
    const challenge = await getChallenge(date);
    if (challenge.has_challenge) {
      return { title: copy.site.gameTitle(challenge.game_number, formatChallengeDate(date)) };
    }
  } catch {
    // The API is unreachable, or the date is not a date: keep the default title.
  }
  return {};
}

export default async function GamePage({ params }: Props) {
  const { date } = await params;

  // Keyed by date, so moving between days starts each game from a clean slate.
  return <GameBoard key={date} date={date} />;
}
