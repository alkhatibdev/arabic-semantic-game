"use client";

import { v4 as uuidv4 } from "uuid";

const USER_ID_KEY = "arabic_semantic_game_user_id";
const SEEN_HELP_KEY = "madar_seen_help";

export function getUserId(): string {
  if (typeof window === "undefined") {
    return "";
  }

  let userId = localStorage.getItem(USER_ID_KEY);

  if (!userId) {
    userId = uuidv4();
    localStorage.setItem(USER_ID_KEY, userId);
  }

  return userId;
}

/** Whether this browser has seen the how-to-play guide, which opens once on a first visit. */
export function hasSeenHelp(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(SEEN_HELP_KEY) === "1";
  } catch {
    return true; // Storage blocked: do not nag on every visit.
  }
}

export function markHelpSeen() {
  try {
    localStorage.setItem(SEEN_HELP_KEY, "1");
  } catch {
    // Storage blocked; the guide may show again next time, which is harmless.
  }
}
