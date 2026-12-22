# Hints

A player may reveal `MAX_HINTS_PER_USER` hints (default 3) in each day's game.
Hints belong to the word and are shared: everyone gets the same ones, in the
same order.

They come from two places:

1. **The word pool.** Hints written by people and reviewed in a pull request.
   They are copied from [`word-pool.json`](word-pool.md) when a word is drawn.
2. **An LLM**, if you turn it on, for words that run out.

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

If that is not acceptable for your game, leave this off and put hints in the
word pool, where a person reviews every one.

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
