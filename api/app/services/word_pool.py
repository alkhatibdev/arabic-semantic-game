"""
The word pool: every word a daily challenge can be drawn from.

The pool is a tracked file, api/data/word-pool.json. Nothing in it is tied to a
date: a date's word is drawn the first time anyone opens that date (see
challenge_service), so publishing the pool reveals no answers.

The file is kept in one canonical form, one entry per line and sorted by word,
so that pull requests adding words touch different lines and rarely conflict.
scripts/validate_word_pool.py checks that form, and rewrites it with --fix.

This module deliberately imports nothing from app.core.config at module scope,
so the validator script can use it without a database configured.
"""

import json
import logging
import re
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path

logger = logging.getLogger(__name__)

MIN_WORD_LENGTH = 2
MAX_WORD_LENGTH = 15

# Below this many words, the pool repeats a word within a year.
RECOMMENDED_POOL_SIZE = 365

# The api/ directory, which relative pool paths are resolved against.
API_ROOT = Path(__file__).resolve().parents[2]

# The 36 letters of the Arabic alphabet: hamza (U+0621) to ghain (U+063A), and
# feh (U+0641) to yeh (U+064A). This leaves out tatweel (U+0640), diacritics,
# Arabic-Indic digits and punctuation.
_ARABIC_WORD_RE = re.compile(r"^[ء-غف-ي]+$")
# Tatweel, harakat and the other combining marks, and superscript alef.
_DIACRITICS_RE = re.compile(r"[ـً-ٰٟ]")
_LATIN_RE = re.compile(r"[a-zA-Z]")

_ENTRY_KEYS = {"word", "hints"}


class PoolError(ValueError):
    """The pool file cannot be used. The message lists every problem found."""


@dataclass(frozen=True)
class PoolEntry:
    """One word, and the hints that ship with it."""

    word: str
    hints: tuple[str, ...] = ()


def strip_diacritics(text: str) -> str:
    """Remove tatweel and diacritics, for comparing words by their letters."""
    return _DIACRITICS_RE.sub("", text)


def hint_reveals_word(word: str, hint: str) -> bool:
    """
    Whether a hint spells out the answer, ignoring diacritics.

    Compared token by token. A word of three or more letters is caught anywhere
    inside a token, so الكتاب and كتابه both reveal كتاب. A two-letter word only
    counts on its own or after ال: يد sits inside plenty of unrelated words, جديد
    among them.
    """
    word = strip_diacritics(word)
    if not word:
        return False
    for token in re.findall(r"[ء-يٰ]+", strip_diacritics(hint)):
        if len(word) >= 3 and word in token:
            return True
        if token in (word, "ال" + word):
            return True
    return False


def entry_errors(entry: PoolEntry) -> list[str]:
    """Every reason one entry cannot be in the pool, or an empty list."""
    word = entry.word
    errors = []

    if _LATIN_RE.search(word):
        errors.append("contains Latin letters")
    elif any(ch.isspace() for ch in word):
        errors.append("must be a single word, without spaces")
    elif _DIACRITICS_RE.search(word):
        errors.append("must be written without diacritics (تشكيل) or tatweel")
    elif not _ARABIC_WORD_RE.match(word):
        errors.append("may contain Arabic letters only")

    if not MIN_WORD_LENGTH <= len(word) <= MAX_WORD_LENGTH:
        errors.append(f"must be {MIN_WORD_LENGTH} to {MAX_WORD_LENGTH} letters long")

    for hint, count in Counter(entry.hints).items():
        if not hint.strip():
            errors.append("has an empty hint")
        elif hint != hint.strip():
            errors.append(f"hint {hint!r} has leading or trailing spaces")
        if count > 1:
            errors.append(f"hint {hint!r} appears more than once")
        # A hint that spells out the answer ruins the day for every player.
        if hint_reveals_word(word, hint):
            errors.append(f"hint {hint!r} contains the word itself")

    return errors


def parse_pool(raw: object) -> list[PoolEntry]:
    """
    Turn the decoded JSON of a pool file into entries.

    Raises PoolError when the structure is wrong. The words themselves are
    checked separately, by validate_pool.
    """
    if not isinstance(raw, dict) or not isinstance(raw.get("words"), list):
        raise PoolError('the file must be a JSON object with a "words" array')

    entries = []
    for position, item in enumerate(raw["words"], start=1):
        where = f"entry {position}"
        if isinstance(item, str):
            entries.append(PoolEntry(word=item))
            continue
        if not isinstance(item, dict) or not isinstance(item.get("word"), str):
            raise PoolError(f'{where}: must be a string or an object with a "word" string')

        unknown = set(item) - _ENTRY_KEYS
        if "date" in unknown:
            raise PoolError(
                f"{where} ({item['word']}): words are no longer pinned to dates; "
                'remove the "date" key'
            )
        if unknown:
            raise PoolError(f"{where} ({item['word']}): unknown key(s) {sorted(unknown)}")

        hints = item.get("hints", [])
        if not isinstance(hints, list) or not all(isinstance(h, str) for h in hints):
            raise PoolError(f'{where} ({item["word"]}): "hints" must be an array of strings')
        entries.append(PoolEntry(word=item["word"], hints=tuple(hints)))

    return entries


def validate_pool(entries: Iterable[PoolEntry]) -> list[str]:
    """Every problem in the pool, one line each, or an empty list."""
    entries = list(entries)
    problems = []

    if not entries:
        problems.append("the pool is empty")

    for entry in entries:
        problems.extend(f"{entry.word!r}: {error}" for error in entry_errors(entry))

    counts = Counter(entry.word for entry in entries)
    problems.extend(f"{word!r}: appears {n} times" for word, n in counts.items() if n > 1)

    return problems


def format_pool(entries: Iterable[PoolEntry], comment: str | None = None) -> str:
    """
    The canonical text of a pool file: one entry per line, sorted by word.

    Sorting is by Unicode code point, which is Arabic alphabetical order apart
    from a few letters such as the hamza forms and teh marbuta.
    """
    lines = []
    for entry in sorted(entries, key=lambda e: e.word):
        obj: dict = {"word": entry.word}
        if entry.hints:
            obj["hints"] = list(entry.hints)
        lines.append("    " + json.dumps(obj, ensure_ascii=False))

    head = "{\n"
    if comment is not None:
        head += f'  "_comment": {json.dumps(comment, ensure_ascii=False)},\n'
    body = ",\n".join(lines)
    return f'{head}  "words": [\n{body}\n  ]\n}}\n'


@dataclass(frozen=True)
class WordPool:
    """A validated pool, as the app uses it."""

    entries: tuple[PoolEntry, ...]

    @property
    def words(self) -> tuple[str, ...]:
        return tuple(entry.word for entry in self.entries)

    def hints_for(self, word: str) -> tuple[str, ...]:
        for entry in self.entries:
            if entry.word == word:
                return entry.hints
        return ()

    def __len__(self) -> int:
        return len(self.entries)


def resolve_path(path: str | Path) -> Path:
    """Resolve a relative pool path against the api/ directory, not the cwd."""
    path = Path(path)
    return path if path.is_absolute() else API_ROOT / path


def load_pool(path: str | Path) -> WordPool:
    """Read and validate a pool file. Raises PoolError listing every problem."""
    path = resolve_path(path)
    try:
        raw = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise PoolError(f"word pool not found: {path}") from None
    except json.JSONDecodeError as e:
        raise PoolError(f"{path} is not valid JSON: {e}") from None

    entries = parse_pool(raw)
    problems = validate_pool(entries)
    if problems:
        raise PoolError(f"{path} has {len(problems)} problem(s):\n  " + "\n  ".join(problems))

    return WordPool(entries=tuple(sorted(entries, key=lambda e: e.word)))


class PoolLoader:
    """Loads the configured pool once, and holds it for the app's lifetime."""

    _pool: WordPool | None = None

    def load(self) -> WordPool:
        """Load WORD_POOL_FILE, failing loudly if it is missing or invalid."""
        from app.core.config import settings

        pool = load_pool(settings.WORD_POOL_FILE)
        logger.info("Word pool loaded: %d word(s) from %s", len(pool), settings.WORD_POOL_FILE)
        if len(pool) < RECOMMENDED_POOL_SIZE:
            logger.warning(
                "The word pool has only %d word(s), so words repeat within a year. "
                "Add words to %s (see docs/word-pool.md).",
                len(pool),
                settings.WORD_POOL_FILE,
            )
        self._pool = pool
        return pool

    @property
    def pool(self) -> WordPool:
        """The loaded pool, loading it on first access."""
        if self._pool is None:
            return self.load()
        return self._pool


# Global pool loader instance
pool_loader = PoolLoader()
