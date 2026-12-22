<div align="center">

<img src="web/app/opengraph-image.png" alt="مدار: guess the word from its meaning, on a map where guesses orbit a secret word at the centre" width="640">

# مدار · Madar

**An open-source Arabic word game exploring semantic similarity and sentence embeddings.**

Guess the secret word. Every guess is scored by how close its meaning is to the target, not by matching letters.

Powered by an Arabic sentence-embedding model, the game explores how machines represent and compare meaning in Arabic. A guess like `طبيب` (doctor) can score well against `مستشفى` (hospital), even though the two words share no letters.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![API: FastAPI](https://img.shields.io/badge/API-FastAPI-009688.svg)](api/)
[![Web: Next.js](https://img.shields.io/badge/Web-Next.js%2016-black.svg)](web/)

</div>

---

## What is this?

Madar (مدار, "orbit") is a Semantle-style daily word puzzle built specifically for Arabic.

Everyone gets the same secret word each day. Players submit guesses and receive a similarity score indicating how close each word is to the target in meaning. The game also includes hints and an archive of previous puzzles.

Each guess appears as a planet on a map of meaning. The closer its meaning to the secret word, the nearer it orbits the centre and the warmer its colour: cold blue far out, orange and gold close in.

Unlike traditional word games that rely on spelling, letter positions, or shared characters, this game uses **semantic similarity**. Two words can be closely related even when their written forms are completely different.

The project is also an exploration of Arabic NLP: taking sentence embeddings and applying them to an interactive, accessible experience for Arabic speakers.

## See it in action

<table>
<tr>
<td width="78%"><img src="docs/images/screenshot-desktop.png" alt="Madar on a desktop: the orbit map of a game in progress, beside the score, hints and guesses"></td>
<td width="22%"><img src="docs/images/screenshot-mobile.png" alt="Madar on a phone: the closest guess and the proximity meter above the orbit map"></td>
</tr>
</table>

For example, against the target `كتاب` (book):

| Guess | Meaning | Score | Band |
|---|---|---:|---|
| `قراءة` | Reading | 71.8 | قريب (near) |
| `مكتبة` | Library | 70.6 | قريب (near) |
| `سيارة` | Car | 37.5 | بعيد جداً (far) |

The scores come from semantic relationships, not shared letters. The game sorts them into five bands, from cold blue (far) to warm orange and gold (very close); the word itself is the gold sun at the centre of the map.

## How semantic scoring works

Each guess is converted into a numerical vector using the Arabic sentence-embedding model:

[`silma-ai/silma-embedding-matryoshka-v0.1`](https://huggingface.co/silma-ai/silma-embedding-matryoshka-v0.1)

The backend compares the guess vector with the target word vector using cosine similarity.

The resulting similarity is transformed into a 0–100 score displayed in the game.

This allows the game to recognize relationships between words based on their contextual meaning rather than their spelling.

The scoring implementation and transformation are documented in [docs/scoring.md](docs/scoring.md).

## Technology stack

| Component | Technology |
|---|---|
| Backend API | Python, FastAPI |
| Semantic embeddings | Sentence Transformers, Silma Embedding |
| Database | PostgreSQL |
| Caching and rate limiting | Redis |
| Frontend | Next.js 16, React |
| Styling | Tailwind CSS v4 |
| Language support | Arabic, RTL layout |
| Deployment | Docker Compose |

## Repository layout

This is a monorepo containing two independently deployable services:

| Path | Description |
|---|---|
| [`api/`](api/) | FastAPI backend: embeddings, scoring, game state, and hints. PostgreSQL + Redis. |
| [`web/`](web/) | Next.js frontend: App Router, Tailwind v4, RTL Arabic, a dark orbit-map interface. |
| [`docs/`](docs/) | Architecture, API reference, scoring, configuration, and roadmap. |

## Quickstart

### With Docker (recommended)

```bash
git clone https://github.com/alkhatibdev/madar-game.git
cd madar-game
./scripts/init-env.sh   # creates .env with generated database and Redis passwords
docker compose up
```

This downloads prebuilt images for Intel and Apple Silicon, so nothing is compiled on your machine. There is no seeding step: today's word is drawn from the word pool the first time anyone opens the game.

Every setting lives in `.env`, which is gitignored. There are no default passwords: compose refuses to start until they are set. On Windows without a shell, copy `.env.example` to `.env` and fill in the two passwords using letters and digits.

- Game: http://localhost:3000
- API documentation: http://localhost:8000/docs

The first start also downloads the embedding model (approximately 500 MB). Later starts reuse it.

<details>
<summary>Changed the code, or want to build from source?</summary>

```bash
docker compose up --build
```

`docker compose up` uses the published images, so your local changes only appear after `--build`. The first build takes several minutes, mostly installing PyTorch and building the Next.js app. Rebuilds reuse cached layers and downloads.

To update the prebuilt images to the latest version, run `docker compose pull`.

</details>

<details>
<summary>Port already in use?</summary>

PostgreSQL and Redis are not published to your machine at all, so they never clash with ones you already run. Only the game (3000) and the API (8000) are, and only on `127.0.0.1`. To move them, set `WEB_PORT` / `API_PORT` in `.env`; the URLs and CORS follow automatically. The prebuilt web image expects the API on port 8000, so after changing `API_PORT` run `docker compose up --build`.

</details>

### Without Docker

You will need **Python 3.11+**, **Node.js 20+**, **PostgreSQL 14+**, and **Redis**.

<details>
<summary>Backend</summary>

```bash
cd api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

cp .env.example .env
# Set DATABASE_URL in .env

alembic upgrade head
uvicorn app.main:app --reload
```

Redis must be running, or set `RATE_LIMIT_ENABLED=false` in `.env`.

</details>

<details>
<summary>Frontend</summary>

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

`NEXT_PUBLIC_API_URL` defaults to `http://localhost:8000`.

</details>

## Configuration

Both services read environment variables from their respective env files.

Full reference: [docs/configuration.md](docs/configuration.md).

**`api/.env`**

The only required value is `DATABASE_URL`.

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | None | **Required.** PostgreSQL connection string, e.g. `postgresql+asyncpg://user:pass@host:5432/db` |
| `CORS_ORIGINS` | `["http://localhost:3000"]` | JSON array of allowed frontend origins |
| `ML_MODEL_NAME` | `silma-ai/silma-embedding-matryoshka-v0.1` | Sentence-transformers model |
| `WORD_POOL_FILE` | `data/word-pool.json` | The word pool each date's word is drawn from |
| `MAX_HINTS_PER_USER` | `3` | Hints a player may reveal per game |
| `HINT_LLM_ENABLED` | `false` | Write missing hints with an LLM ([setup and risks](docs/hints.md)) |
| `RATE_LIMIT_ENABLED` | `true` | Whether Redis-based rate limiting is enabled |
| `RATE_LIMIT_STORAGE_URI` | `redis://localhost:6379` | Redis connection URI |
| `SENTRY_DSN` | Empty | Error tracking; disabled when unset |

**`web/.env.local`**

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Backend base URL |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Canonical and Open Graph URLs |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Empty | Google Analytics; disabled when unset |

## Arabic word data

Every daily word comes from one public file, [`api/data/word-pool.json`](api/data/word-pool.json).

No word is tied to a date ahead of time. A date's word is drawn from the pool the first time anyone opens that date, and every later player gets the same one. Until then it does not exist anywhere, so publishing the pool reveals no answers, and anyone can add words with a pull request.

No word repeats until the whole pool has been used. The pool currently holds a small set of starter words, so it needs contributors. Hints are kept out of the repository, because a public hint could be searched for to find its word ([how hints work](docs/hints.md)).

How it works: [docs/word-pool.md](docs/word-pool.md).

## Security model and known limitations

**There is no authentication.**

Players are anonymous UUIDs generated in the browser, and the API trusts these identifiers. Anyone with a player's UUID can read and modify that player's game state.

For an anonymous daily puzzle without user accounts or personal data, this is a documented trade-off in the current version, not a claim of production-grade identity security.

Other known limitations and security considerations are documented in [SECURITY.md](SECURITY.md).

## Roadmap

- [x] **Date-independent word selection and community word pool:** The answer is drawn at play time, so the word pool is public. ([Design](docs/word-pool.md))
- [x] **On-demand LLM hint generation:** Optional. Hints are written when first requested, checked, then shared with every player. ([How it works](docs/hints.md))
- [ ] Signed anonymous sessions to address the current player-ID trust model.
- [ ] Component tests for the web application.
- [ ] Internationalization scaffolding; Arabic strings are currently inline.

## Contributing

Contributions are welcome! This project is an opportunity to explore Arabic NLP and build something useful for the Arabic-speaking community.

Some particularly useful contributions include:

- **Words:** Adding suitable Arabic words to the [word pool](docs/word-pool.md) with a pull request.
- **Hint generation:** Improving the [prompt and checks](docs/hints.md) that keep generated hints helpful without giving the word away.
- **Testing:** Improving backend and frontend test coverage.
- **Documentation:** Improving technical documentation and Arabic-language explanations.
- **Screenshots and feedback:** Reporting usability issues and suggesting improvements.

Start with [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## Credits and licensing

The project code is licensed under the MIT License. See [LICENSE](LICENSE).

Third-party components:

| Component | Usage | License |
|---|---|---|
| [Silma Embedding Matryoshka v0.1](https://huggingface.co/silma-ai/silma-embedding-matryoshka-v0.1) | Arabic semantic embeddings; fine-tuned from AraBERT | Apache-2.0 |
| [Readex Pro](https://fonts.google.com/specimen/Readex+Pro) | Arabic and Latin typeface | SIL OFL 1.1 |

The Arabic word pool is curated by hand, by the project and its contributors.

**Inspired by:** [Semantle](https://semantle.com) by David Turner.

This project is an independent implementation. No Semantle code is used; the scoring, API, and user interface are original.