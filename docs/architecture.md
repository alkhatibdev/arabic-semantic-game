# Architecture

Two services, one database, one cache.

```
   Browser
      │  anonymous UUID in localStorage, sent with every call
      ▼
┌──────────────┐   NEXT_PUBLIC_API_URL    ┌──────────────────┐
│  web         │ ───────────────────────► │  api             │
│  Next.js 16  │                          │  FastAPI         │
│  App Router  │ ◄─────────────────────── │                  │
└──────────────┘      JSON                └────────┬─────────┘
                                                   │
                            ┌──────────────────────┼─────────────────┐
                            ▼                      ▼                 ▼
                    ┌───────────────┐      ┌─────────────┐   ┌───────────────┐
                    │  PostgreSQL   │      │   Redis     │   │ sentence-     │
                    │  game state   │      │ rate limits │   │ transformers  │
                    └───────────────┘      └─────────────┘   └───────────────┘
```

## Request flow for a guess

1. `POST /api/v1/game/guess` with `{user_id, challenge_date, word}`.
2. The route rejects future dates and empty words, then hands off to
   `GameService.submit_guess`.
3. The user row is created if this UUID has never been seen.
4. The target word for that date is loaded from `daily_words`. If nobody has
   opened that date before, `ChallengeService` draws it from the word pool
   first (see [word-pool.md](word-pool.md)).
5. `SimilarityService.calculate_similarity_async` embeds both words and takes
   the cosine. This runs in a worker thread, because `model.encode()` is a synchronous
   CPU-bound call and would otherwise stall the event loop for every other
   request in flight.
6. The guess is stored. A repeat of the same word returns the existing row
   rather than inserting a duplicate.
7. The response carries the 0-100 score, the raw cosine, correctness, and the
   player's attempt count.

The session commits once, in the `get_db` dependency's teardown. There are
two exceptions. A draw commits immediately to release its lock, and
[writing a hint](hints.md) commits before calling the LLM, so that no database
connection is held while waiting for it.

## Layers in `api/app`

| Layer | Responsibility |
|---|---|
| `api/v1/endpoints/` | HTTP concerns: parsing, status codes, rate-limit dependencies |
| `services/` | Game rules: scoring, hint allowance, win detection |
| `crud/` | Database queries, one module per model |
| `models/` | SQLAlchemy tables |
| `schemas/` | Pydantic request and response shapes |
| `core/` | Settings, logging, model loading, rate limiter |

Endpoints never touch the ORM directly; services never build HTTP responses.

## Database schema

| Table | Purpose |
|---|---|
| `users` | Anonymous players. Primary key is the client-supplied UUID. |
| `daily_words` | One row per date that has been opened: the word drawn for it. `date` is unique. Also the record of which words have been used. |
| `user_guesses` | Every guess, with both scores. Unique on (user, word, guess) so a repeat is idempotent. `is_given_up` marks the revealed answer. |
| `word_hints` | Hints, keyed by word text and ordered by `hint_order`. `generated_by` names the model for hints an LLM wrote, and is null for the rest. |
| `user_word_hints` | Which hints a given player has unlocked in each day's game. Unique, so a hint is never counted twice. |

`user_guesses.cosine_similarity` keeps the raw value alongside the scaled
`similarity_score`, so the scoring curve can be changed later without losing
the underlying measurement.

## Model loading

`ModelLoader` is a singleton that imports `sentence_transformers` and downloads
the model **on first use, not at import**. This matters: Alembic, the
scripts and the test suite all import modules in this chain, and none of them
should pull in torch or wait on a 500 MB download.

The model is loaded eagerly in the FastAPI lifespan, so the first player does
not pay for it.

## Frontend state

There is no state library. The `useGame` hook (`web/hooks/useGame.ts`) owns a
game's state and its API calls; `GameBoard` calls it and passes the result down
to the screen. The rules the screen shows (outcome, sorting, the proximity
scale, the map's geometry) are plain functions in `web/lib`, unit-tested
without React. One React context carries a cross-cutting concern
(`ToastContext`). All API calls go through the single `fetchApi` wrapper in
`web/lib/api.ts`, which converts non-2xx responses into a typed `ApiError`
carrying the HTTP status, and `web/lib/errors.ts` turns that status into what
the player reads: a date with no challenge (404 or 400) offers no retry, and a
hint request explains which case it hit: all hints used (403), none for this
challenge (404), or none ready yet (503).

A day runs on Mecca time (UTC+3) for every player, so the word changes within an
hour of midnight from the Nile to the Gulf. `getTodayDate()` in
`web/lib/utils.ts` takes today's date in that time zone, and `shiftDateUTC()`
does date arithmetic in UTC; both avoid the player's local time, which would
move the current challenge by a day for players far from Mecca.
