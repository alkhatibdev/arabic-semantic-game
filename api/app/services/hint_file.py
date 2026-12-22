"""
The private hints file: hints for words in the pool, written by people.

Hints are kept out of the repository on purpose. A hint published next to its
word is an answer key: a player reveals one, searches the repository for it,
and finds the day's word. So the public pool holds words only, and their hints
live in a file the API reads when it starts: HINTS_FILE, by default
private/hints.json at the root of the repository. git ignores that folder, and
it sits outside the API's Docker build context, so the file reaches neither
the repository nor the published image.

    {
      "hints": {
        "باب": ["first hint", "second hint"],
        "بحر": ["..."]
      }
    }

A word's hints are copied into the database when the word is drawn (see
challenge_service), so a hint added after that date was drawn is not used
for it. The file is optional: without it, words get hints only from the LLM, if
that is on. See docs/hints.md.

Like word_pool, this module imports nothing from app.core.config at module
scope, so the validator script can use it without a database configured.
"""

import json
import logging
import re
from collections import Counter
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from pathlib import Path

from app.services.word_pool import resolve_path, strip_diacritics

logger = logging.getLogger(__name__)


class HintFileError(ValueError):
    """The hints file cannot be used. The message lists every problem found."""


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


def hint_errors(word: str, hints: Iterable[str]) -> list[str]:
    """Every reason one word's hints cannot be used, or an empty list."""
    errors = []
    for hint, count in Counter(hints).items():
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


def parse_hints(raw: object) -> dict[str, tuple[str, ...]]:
    """
    Turn the decoded JSON of a hints file into hints by word.

    Raises HintFileError when the structure is wrong. The hints themselves are
    checked separately, by validate_hints.
    """
    if not isinstance(raw, dict) or not isinstance(raw.get("hints"), dict):
        raise HintFileError(
            'the file must be a JSON object with a "hints" object, '
            "mapping each word to an array of its hints"
        )

    parsed = {}
    for word, hints in raw["hints"].items():
        if not isinstance(hints, list) or not all(isinstance(h, str) for h in hints):
            raise HintFileError(f"{word!r}: its hints must be an array of strings")
        parsed[word] = tuple(hints)
    return parsed


def validate_hints(hints: Mapping[str, Iterable[str]]) -> list[str]:
    """Every problem in the hints, one line each, or an empty list."""
    return [
        f"{word!r}: {error}"
        for word, word_hints in hints.items()
        for error in hint_errors(word, word_hints)
    ]


@dataclass(frozen=True)
class HintBook:
    """Validated hints by word, as the app uses them."""

    hints: Mapping[str, tuple[str, ...]] = field(default_factory=dict)

    def hints_for(self, word: str) -> tuple[str, ...]:
        return self.hints.get(word, ())

    def words_not_in(self, pool_words: Iterable[str]) -> list[str]:
        """Words with hints that are not in the pool: their hints are never used."""
        return sorted(set(self.hints) - set(pool_words))


def load_hints(path: str | Path) -> HintBook:
    """
    Read and validate a hints file. Raises HintFileError listing every problem,
    or FileNotFoundError when there is no file.
    """
    path = resolve_path(path)
    try:
        text = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        raise
    except (OSError, UnicodeDecodeError) as e:
        # Most likely permissions: under Docker the file must be readable by
        # the container's user (uid 1000).
        raise HintFileError(f"{path} cannot be read: {e}") from None
    try:
        raw = json.loads(text)
    except json.JSONDecodeError as e:
        raise HintFileError(f"{path} is not valid JSON: {e}") from None

    try:
        hints = parse_hints(raw)
    except HintFileError as e:
        raise HintFileError(f"{path}: {e}") from None
    problems = validate_hints(hints)
    if problems:
        raise HintFileError(f"{path} has {len(problems)} problem(s):\n  " + "\n  ".join(problems))

    return HintBook(hints=hints)


class HintLoader:
    """Loads the private hints file once, and holds it for the app's lifetime."""

    _book: HintBook | None = None

    def load(self, pool_words: Iterable[str]) -> HintBook:
        """
        Load HINTS_FILE. A missing file is fine; an invalid one stops startup,
        rather than quietly leaving every word without its hints.
        """
        from app.core.config import settings

        path = resolve_path(settings.HINTS_FILE)
        pool_words = set(pool_words)
        try:
            book = load_hints(path)
        except FileNotFoundError:
            logger.info(
                "No hints file at %s: words get hints only from the LLM, if it is on "
                "(see docs/hints.md)",
                path,
            )
            book = HintBook()
        else:
            covered = len(pool_words & set(book.hints))
            logger.info("Hints loaded for %d of %d pool word(s)", covered, len(pool_words))
            unused = book.words_not_in(pool_words)
            if unused:
                logger.warning(
                    "%s has hints for %d word(s) that are not in the pool, so they are "
                    "never used. scripts/validate_word_pool.py lists them.",
                    path,
                    len(unused),
                )
        self._book = book
        return book

    @property
    def book(self) -> HintBook:
        """The loaded hints, loading them on first access."""
        if self._book is None:
            from app.services.word_pool import pool_loader

            return self.load(pool_loader.pool.words)
        return self._book


# Global hint loader instance
hint_loader = HintLoader()
