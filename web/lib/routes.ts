import { getTodayDate } from "./utils";

/** Where a day's challenge lives: today's at the home page, earlier ones under /game. */
export function challengeHref(date: string, today: string = getTodayDate()): string {
  return date === today ? "/" : `/game/${date}`;
}
