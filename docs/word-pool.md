# The word pool

Every daily word is drawn from one public file,
[`api/data/word-pool.json`](../api/data/word-pool.json). Anyone can add words
to it with a pull request. It holds words only: hints are kept in a [private
file](hints.md#the-private-hints-file), because a public hint can be searched
for and leads straight to its word.

The file is safe to publish because no word is tied to a date ahead of time. A
date's word is drawn **the first time anyone opens that date**, and until then
it does not exist anywhere: not in the file, not in the database, and not on a
maintainer's laptop. Reading the repository tells you which words are possible,
never which one is tomorrow's.

## How a date gets its word

`ChallengeService.get_or_create_for_date`
([challenge_service.py](../api/app/services/challenge_service.py)) runs on every
request that needs a date's word:

1. **Future dates have no game.** The API refuses them, as it always has.
2. **Already drawn?** Return the stored word. This is the normal case: one
   indexed lookup in `daily_words`.
3. **Before launch?** No game. Launch day is the first date ever drawn, so on a
   new installation the first game played sets it. Nothing earlier can be drawn
   afterwards.
4. **Otherwise, draw it.** This is today's first player, or the first person
   to open an archive date since launch. The word is stored in `daily_words`,
   and every later player gets the same one.

Draws take a Postgres advisory lock, so only one runs at a time. A date is drawn
once, ever, so the lock is rarely contended. It means that when everyone opens
a new day at midnight, the first request draws the word and the rest wait
briefly and read it. It also stops two archive dates drawn at the same moment
from getting the same word. The draw commits straight away, so the lock is
released before the rest of that request runs.

### Which word is drawn

**Least used first.** Only the words drawn the fewest times are candidates, and
one is picked at random from them with the system's secure random source. So:

- **No word repeats until every word in the pool has been used once.** A pool of
  365 or more words never repeats within a year. The app logs a warning at
  startup if the pool is smaller.
- **New words go first.** A word added to the pool has never been used, so it
  is drawn before any word gets a second turn.
- **There is no "out of words" case.** Once every word has been used *k* times,
  the whole pool is a candidate again at *k*.

**No back-to-back repeats.** When the pool comes round again, a word used within
`min(30, pool size / 2)` days of the date being drawn is skipped. Both
directions count, because archive dates can be drawn out of order. If that rules
out every candidate, the gap is ignored.

Usage is counted from `daily_words` itself, so there is no separate table to
keep in sync. A word removed from the pool is never drawn again, and the dates
that already used it keep it.

### Game numbers

A date's game number is **days since launch + 1**. It is computed from the date,
not counted from the stored rows, because archive dates are drawn out of order:
counting would renumber every later game, along with the results players have
already shared.

### Days run on Mecca time

"Today" is the date in Mecca (UTC+3) in both the API (`app/core/dates.py`) and
the web app (`web/lib/utils.ts`), so every player in the world gets the same
game for a date.

## The file

```jsonc
{
  "_comment": "...",
  "words": [
    {"word": "باب"},
    {"word": "بحر"},
    {"word": "جسر"}
  ]
}
```

- **One entry per line, sorted by word.** If every pull request appended to
  the end, they would all edit the same lines and conflict with each other.
  Sorted, each new word lands in its own place, and the diff shows exactly
  the words added. The sort is by Unicode code point, which is alphabetical
  apart from a few letters such as the hamza forms and teh marbuta.
- **Nobody sorts by hand.** `python scripts/validate_word_pool.py --fix`
  rewrites the file in canonical form.
- **No hints.** A `hints` key is rejected. Hints come from the [private hints
  file](hints.md#the-private-hints-file), and are copied into the `word_hints`
  table when a word is drawn. Words without hints are what [on-demand hint
  generation](hints.md#writing-hints-on-demand) is for.
- `WORD_POOL_FILE` points the API at a different file. A relative path is
  resolved against `api/`.

### What makes a valid word

Checked when the API starts (an invalid pool stops startup), by the test suite
on every pull request, and by `scripts/validate_word_pool.py`:

- Arabic letters only: no Latin letters, digits or punctuation
- One word, with no spaces
- No diacritics (تشكيل) or tatweel
- 2 to 15 letters
- Not already in the pool
- Known to the embedding model's tokenizer. This check needs a download, so
  it runs in its own CI workflow (`word-pool.yml`), only when the pool changes.

What no script can check: the word is **singular** (not plural or dual), real
Modern Standard Arabic, concrete enough to have semantic neighbours, and not
offensive. Singular in particular cannot be automated: a broken plural such as
كتب looks like any other word, and singular nouns such as نبات, سكين or إنسان
end the way sound plurals and duals do. Every word is reviewed
by a maintainer in the pull request. Nothing reaches the pool without review,
because one bad word spoils the day for every player at once.

Review also keeps the pool to words with one spelling. A guess must match the
answer letter for letter, so words people write more than one way are left
out: see the list in [CONTRIBUTING.md](../CONTRIBUTING.md#suggesting-words).

## Contributing words

Every word enters the pool through a reviewed pull request. There is no in-app
suggestion form. If you would rather not open a PR, the *Word suggestion* issue
template works too, and the words are added by PR from there. See
[CONTRIBUTING.md](../CONTRIBUTING.md#suggesting-words).
