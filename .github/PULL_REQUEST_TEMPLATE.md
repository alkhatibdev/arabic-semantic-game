## What does this change?

<!-- A sentence or two. Link the issue it closes, if any. -->

## Why?

<!-- The problem being solved. Skip if the "what" already makes it obvious. -->

## Checklist

- [ ] Lint and typecheck pass (`ruff check .` / `npm run lint && npm run typecheck`)
- [ ] Tests pass (`pytest` / `npm run build`)
- [ ] No real `.env`, credentials, answer words, or hints for the pool's words included
- [ ] API change? Updated `docs/api.md`
- [ ] Schema change? Added a migration, and `alembic heads` still shows one head
- [ ] Player-visible behaviour change? Described above
- [ ] Added words? Each is singular (not plural or dual), has no تشكيل and is spelled only one way (see CONTRIBUTING.md), and `python scripts/validate_word_pool.py --fix` passes
