# Hints

A player may reveal `MAX_HINTS_PER_USER` hints (default 3) in each day's game.
Hints belong to the word and are shared: everyone gets the same ones, in the
same order.

They come from two places:

1. **The private hints file.** Hints written by people, kept out of the
   repository. They are copied into the database when a word is drawn.
2. **An LLM**, if you turn it on, for words that run out.

## The private hints file

The [word pool](word-pool.md) is public, and safe to publish because no word in
it is tied to a date. Hints are different. A hint published next to its word is
an answer key: a player reveals one, searches the repository for it, and has the
day's word. So the pool holds words only, and their hints live in a file that is
never published.

The API reads `HINTS_FILE` when it starts. By default that is
`private/hints.json` at the root of the repository:

```json
{
  "hints": {
    "باب": ["first hint", "second hint", "third hint"],
    "بحر": ["first hint"]
  }
}
```

- **It is never published.** git ignores everything in `private/` except its
  README. The folder is also outside `api/`, which is the API's Docker build
  context, so the file is never built into the published image.
- **Docker Compose mounts it** into the API container, read-only, at
  `/private`. On any other deployment, put the file on the server and point
  `HINTS_FILE` at it.
- **It is optional.** Without it, words get hints only from the LLM, if that is
  on, and otherwise none.
- **It is checked at startup.** An invalid file stops the API: no hint may be
  empty, repeated, padded with spaces, or contain its word. Hints for a word
  that is not in the pool are logged as a warning, since they can never be
  used, which usually means a spelling mistake.
- **Hints are copied when a word is drawn.** Restart the API after editing the
  file. A hint added for a word whose date is already drawn is not used for
  that date, but is used when the word comes round again.
- **Back it up somewhere private.** Losing the file loses every hint not yet
  drawn.

Check it against the pool with `python scripts/validate_word_pool.py` from
`api/`. It checks `private/hints.json` whenever it exists, or another file
given with `--hints`.

Never put hints in an issue, a pull request or a commit, including in tests.
Anything pushed stays in the repository's history even after it is removed,
so a hint that was ever public should be replaced, not moved here.

## Writing hints on demand

Off by default: a fresh clone needs no API key. To turn it on, set these in
`.env`:

```bash
HINT_LLM_ENABLED=true
HINT_LLM_BASE_URL=https://api.openai.com/v1   # any OpenAI-compatible API
HINT_LLM_API_KEY=...                          # empty for a local server
HINT_LLM_MODEL=...
```

With Docker Compose, a model on your own machine is at
`http://host.docker.internal:<port>/v1`, not `localhost`.

### Models that think first

Some models think before every answer. Thinking makes better hints but takes
time, and a hint can take longer than `HINT_LLM_TIMEOUT_SECONDS`. Every call then ends in
`Hint provider failed: TimeoutError` in the log. There are two ways out:

- **Wait longer**, for the best hints: raise `HINT_LLM_TIMEOUT_SECONDS`.
  Only the first player to ask for a hint the word does not have
  yet waits for it. The hint is saved, so everyone after gets it at once. The
  database connection is released during the wait, and other words are not
  held up.
- **Think less**, for faster hints: set `HINT_LLM_REASONING_EFFORT`, such as
  `low`. It is sent as `reasoning_effort`, and the values depend on the
  model: some accept `minimal`, others reject it. A value the model does not
  support fails with a `400`, and the provider's reason is in the log. Empty,
  the default, sends nothing, because not every provider accepts the field.

When a player asks for a hint and has already seen every one the word has:

1. One hint is written, checked, saved, and served.
2. Everyone after that gets the saved hint, with no LLM call.
3. If several players ask at the same moment, one call is made and they all
   get its result.
4. If the model fails or its hint is rejected twice, the player gets a `503`
   asking them to try again later. They lose nothing.

The prompt is in
[`api/app/prompts/hint.txt`](../api/app/prompts/hint.txt).

## What a generated hint is checked for

A hint that gives the answer away spoils the day for everyone who asks for one,
so nothing is saved or shown until it passes
([`hint_problem`](../api/app/services/hint_generator.py)). It is rejected if it:

- contains the word, with or without diacritics, tatweel, attached prefixes and
  suffixes, or different hamza spellings
- uses a word that looks like it comes from the same root, such as مكتبة for كتاب
- spells the word out letter by letter
- contains anything but one line of Arabic text, which rules out translations
  and transliterations
- is longer than 120 characters, or repeats an earlier hint

The root check compares runs of three consonants. It is a heuristic: it rejects
some harmless hints, which costs a retry, and it can miss an irregular plural or
a hint that is simply too easy.

## Before turning it on in public

**Nobody reviews these hints before players see them.** The checks above stop a
hint giving the answer away. They cannot judge whether it is accurate, well
written or appropriate. The prompt asks for neutral, child-safe text, but a
model can ignore its instructions.

If that is not acceptable for your game, leave this off and write hints in the
[private hints file](#the-private-hints-file), where a person writes every one.

To see what has been written, and remove a bad hint:

```sql
SELECT id, word, hint_text, generated_by FROM word_hints WHERE generated_by IS NOT NULL;
DELETE FROM word_hints WHERE id = 123;
```

Deleting a hint also gives it back to the players who used it.

**Spending is limited in several ways.** A word needs at most one successful
hint per hint a player may reveal. A word whose hints keep being rejected is
left alone for 5 minutes, and a failing provider for 30 seconds.
`HINT_LLM_MAX_CALLS_PER_DAY` stops everything else. It is counted in memory by
each API process, so several workers each get their own allowance and a restart
resets it. Set a spending limit with your provider as well.

**What the provider receives:** the word and its earlier hints. Nothing about
players is sent. The provider does learn a word that is currently in play.

**The API key** is read from the environment and is never logged. Use an
`https://` address for any provider that is not on your own machine or network,
or the key travels unencrypted.
