/** The product's name and where it lives. Its words are in lib/copy.ts. */
import { copy } from "./copy";

export const SITE_NAME = copy.site.name;
export const SITE_TAGLINE = copy.site.tagline;
export const SITE_DESCRIPTION = copy.site.description;

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/** Where the game's source lives, linked from the header. */
export const SOURCE_URL = "https://github.com/alkhatibdev/madar-game";
