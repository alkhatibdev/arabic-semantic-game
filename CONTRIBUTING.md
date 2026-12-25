# Contributing

Thanks for taking a look. This is a small project and almost everything is open
for improvement. The lists below are where help goes furthest.

## Good first contributions

- **Words.** The pool always needs more good Arabic words. See
  [Suggesting words](#suggesting-words).
- **Wording.** Every sentence on the site is in
  [`web/lib/copy.ts`](web/lib/copy.ts), grouped by screen. If a line reads
  awkwardly or a clearer Arabic phrasing exists, a pull request that edits only
  that file is welcome.
- **Screenshots.** The README shows a game in progress on a phone and on a
  desktop; a win screen would round it out.
- **Tests.** The API has unit and integration suites. The web app tests its
  logic in `web/lib`, but no components yet; component tests are the biggest
  gap.
- **Accessibility.** The interface was built for screen readers and keyboards:
  it has a spoken status line, a labelled proximity meter, a described map and
  focus-trapped sheets. It has not been tried with real assistive technology
  yet, so reports from VoiceOver, TalkBack or NVDA users help a lot.

## Development setup

See the [Quickstart](README.md#quickstart) in the README. When working on the
code, use `docker compose up --build`: plain `docker compose up` runs the
published images, which do not include your changes.

### Backend checks

```bash
cd api
ruff check .          # lint
ruff format .         # format
pytest                # unit tests; no database or model download needed
```

Integration tests run against a real PostgreSQL and Redis, and are skipped unless
you ask for them:

```bash
docker run -d --name pg -e POSTGRES_PASSWORD=postgres -p 127.0.0.1:55432:5432 postgres:16-alpine
docker run -d --name redis -p 127.0.0.1:56379:6379 redis:7-alpine

RUN_INTEGRATION_TESTS=1 \
DATABASE_URL=postgresql+asyncpg://postgres:postgres@127.0.0.1:55432/postgres \
RATE_LIMIT_STORAGE_URI=redis://127.0.0.1:56379 \
pytest tests/api
```

They **drop and recreate the `public` schema**, so point them at a throwaway
database, never one you care about.

Both suites avoid the embedding model: `tests/conftest.py` installs a
`FakeModel`, so everything runs in a couple of seconds. Keep it that way: a
test that downloads 500 MB is a test nobody runs.

### Frontend checks

```bash
cd web
npm run lint
npm run typecheck
npm run format
npm test
npm run build
```

CI runs all of the above on every pull request.

### Database migrations

The schema is managed by Alembic. After changing a model:

```bash
cd api
alembic revision --autogenerate -m "describe the change"
alembic upgrade head
```

Review the generated migration before committing. Autogenerate is a starting
point, not an oracle. Keep a single head.

## Suggesting words

A good target word is:

- A real Modern Standard Arabic word, written **without diacritics (تشكيل)**:
  `كتاب`, not `كِتَاب`
- **Singular**: not plural or dual. `كتاب`, not `كتب` or `كتابان`
- A **single token**: no spaces, no multi-word phrases
- **Spelled only one way**, because a guess must match the answer letter for
  letter: no hamza in any form (`أ إ آ ؤ ئ ء`), no `ا` at the start (often
  written `أ` or `إ`), no `ة` or `ه` at the end (often swapped), no `ي`, `ى`
  or `ا` at the end (also swapped), and no word with two accepted spellings,
  such as `فيلم` and `فلم`
- Concrete enough that semantic neighbours exist (`مطر` and `جسر` are good;
  extremely rare or highly technical terms are not)
- Not offensive, and not a slur or a politically inflammatory term
- Not a private individual's name

Words are added with a **pull request** to
[`api/data/word-pool.json`](api/data/word-pool.json):

1. Add one line per word, anywhere in the list: `{"word": "جسر"}`. Words
   only, with no hints. A hint published next to its word lets anyone search
   for it and find the day's answer, so hints are kept in a private file
   (see [docs/hints.md](docs/hints.md)). Please do not suggest hints in an
   issue or PR either.
2. Run `python scripts/validate_word_pool.py --fix` from `api/`. It puts the
   file in sorted, canonical form and reports anything invalid, تشكيل
   included. It cannot tell a plural from a singular, so check that yourself.
3. Open the PR. CI runs the same checks, and also checks that the embedding
   model knows every word.

The pool is public on purpose: no word is tied to a date until someone opens
that date, so adding words reveals nothing. See
[docs/word-pool.md](docs/word-pool.md).

Rather not open a PR? Use the *Word suggestion* issue template, and the words
are added by PR from there. There is no in-app suggestion form.

Every word is reviewed by a maintainer before it reaches the pool. Nothing is
auto-approved: a bad word spoils the day for every player at once.

**Do not open an issue or PR that reveals a current or upcoming answer, or
that contains hints for words in the pool.**

## Pull requests

- Branch off `main` and keep the change focused.
- Make sure lint, typecheck and tests pass locally.
- Describe what changed and why. If it changes player-visible behaviour, say so
  explicitly.
- New API endpoints need a line in [docs/api.md](docs/api.md).

## Reporting bugs

Use the *Bug report* issue template. For anything with security implications,
follow [SECURITY.md](SECURITY.md) instead of filing a public issue.

## Code of conduct

By participating you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).
