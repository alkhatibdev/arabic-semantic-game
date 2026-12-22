# private/

Game data that must never be published. git ignores everything in this folder
except this README, and it sits outside the API's Docker build context, so
nothing here reaches the repository or the published image.

## hints.json

Hints for the words in the pool. They are kept here, not in
`api/data/word-pool.json`, because a hint published next to its word is an
answer key: a player reveals a hint, searches the repository for it, and finds
the day's word.

```json
{
  "hints": {
    "باب": ["first hint", "second hint", "third hint"],
    "بحر": ["first hint"]
  }
}
```

- Players get a word's hints in the order they are listed.
- No hint may contain the word itself.
- Check the file against the pool with
  `python scripts/validate_word_pool.py` from `api/`.
- The API reads the file when it starts, and copies a word's hints into the
  database when that word is drawn. Restart the API after editing it.
- Docker Compose mounts this folder into the API container, read-only.

Keep a backup somewhere private. Losing this file loses every hint not yet
drawn. Never paste these hints into an issue or a pull request.

How hints work, including the optional LLM: [docs/hints.md](../docs/hints.md).
