# Roadmap

## Done: date-independent word selection + community pool

Described in **[word-pool.md](word-pool.md)**.

A date's word is drawn from a public pool the first time anyone opens that
date, instead of being pinned to dates at seed time. That makes the pool safe
to publish, so "add a word" is a pull request anyone can make. A
least-used-first draw recycles words, so the pool never runs dry.

## Done: on-demand LLM hint generation

Described in **[hints.md](hints.md)**.

A word with no hints left gets one written by an LLM the first time a player
asks, and every later player gets the same one. Off by default.

---

## Next

- **Signed anonymous sessions.** Closes the IDOR surface described in
  [SECURITY.md](../SECURITY.md) without introducing accounts.
- **Web component tests.** The API has unit and integration suites; the
  frontend has none.
- **i18n scaffolding.** All ~45 user-facing strings are inline Arabic literals.
  Extracting them to a strings module would make the codebase legible to
  non-Arabic-speaking contributors, and is the prerequisite for any second
  language.
- **Score-bar accessibility.** Similarity is conveyed by colour plus a number,
  with no `role="progressbar"` or `aria-valuenow`.
