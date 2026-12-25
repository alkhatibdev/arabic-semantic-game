# web: Next.js frontend

The playable game: RTL Arabic, a dark orbit-map interface, no state library.
See the [root README](../README.md) for the full project.

## Run it

```bash
npm install
cp .env.example .env.local    # NEXT_PUBLIC_API_URL defaults to localhost:8000
npm run dev
```

The backend must be running. See [`../api`](../api/README.md).

## Checks

```bash
npm run lint
npm run typecheck
npm run format
npm test
npm run build
```

## Layout

```
app/                    App Router pages, layout, icons, global CSS and tokens
├── page.tsx            today's game
└── game/[date]/        archive game by date
components/
├── game/               the game screen: meter, guesses, hints, results
│   └── orbit/          the map: sky and rings, planets and their flights, the centre
├── modals/             help, hints, guesses, give up; all built on Modal.tsx
└── ui/                 buttons, cards, logo, icons, toasts
hooks/                  useGame (a game's state and API calls), useStreak, layout, clock, tweens
lib/                    plain logic, no React; each file's tests sit beside it
├── api.ts              the only place that talks to the backend
├── copy.ts             every word the site shows, grouped by screen
├── game.ts             outcome, sorting and summary of a game
├── proximity.ts        score bands and the proximity scale
├── orbit.ts            map geometry: rings, planet positions, label placement, flights
├── motion.ts           motion tokens: springs, durations and the opening sequence
├── share.ts            share text
├── session.ts          anonymous player ID and first-visit flag
└── utils.ts            challenge dates and the countdown
test/                   builders shared by the tests
types/                  API response shapes
```

## Notes

- **Logic lives in `lib/` and `hooks/`.** Components render and wire up
  events. Anything worth testing belongs in `lib/` as a plain function, next to
  its `*.test.ts`.
- **Every word players read is in `lib/copy.ts`**, grouped by screen, with
  counted words ("3 محاولات", "11 محاولة") under `counts`. Components never
  hold text of their own, so changing the wording means editing that one file.
  Tests check which line is used, not its wording.
- **Design tokens are in `app/globals.css`**: the sky, surfaces, ink, paper,
  lapis and gold, the five proximity bands, and the ledge shadow. Tailwind v4 is
  configured from CSS; there is no `tailwind.config.ts`.
- **Motion tokens are in `lib/motion.ts`**, the way colours are in
  `globals.css`. Motion explains what happened (a guess flies in to its
  distance, the meter fills to the new best, a win sends a wave out from the
  word) and the screen is otherwise still. Players who ask their system for
  less motion get fades instead: framer-motion handles its own animations, and
  `hooks/useTween.ts` and the one-off ripples check `useReducedMotion()`.
- **The proximity scale has one source.** `lib/proximity.ts` defines the bands
  and the scale, and `components/game/bandStyles.ts` maps each band to its
  classes. The map, meter, chips and legend all read from these two files, so a
  change there reaches every one of them.
- **Days run on Mecca time (UTC+3).** Use `getTodayDate()` and `shiftDateUTC()`
  from `lib/utils.ts`; a local-time round-trip shifts the challenge by a day for
  players far from Mecca.
- `NEXT_PUBLIC_*` values are inlined at build time. Changing one means
  rebuilding, not restarting.
