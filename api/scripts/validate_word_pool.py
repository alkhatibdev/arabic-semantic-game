"""
Check the word pool, and optionally put it in canonical form.

Every entry must be one Arabic word: letters only, no diacritics (تشكيل), no
spaces, 2 to 15 letters long, and not already in the pool. The pool holds no
hints: those live in the private hints file, which this also checks when it is
on this machine (private/hints.json, or --hints). No hint may contain the word
it hints at, and hints for words missing from the pool are pointed out.

Words must also be singular, but no script can check that: broken plurals
such as كتب look like any other word, and singular nouns such as نبات or سكين
end the way sound plurals do. The reviewer checks it. The file itself must be in canonical form:
one entry per line, sorted by word. --fix rewrites it that way, so nobody has
to sort it by hand.

Usage:
    python scripts/validate_word_pool.py
    python scripts/validate_word_pool.py --fix
    python scripts/validate_word_pool.py --check-tokenizer   # downloads the tokenizer
    python scripts/validate_word_pool.py --hints path/to/hints.json
"""

import argparse
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.hint_file import HintFileError, load_hints  # noqa: E402
from app.services.word_pool import (  # noqa: E402
    PoolEntry,
    PoolError,
    format_pool,
    parse_pool,
    resolve_path,
    validate_pool,
)

DEFAULT_FILE = "data/word-pool.json"
# HINTS_FILE's default, in app/core/config.py.
DEFAULT_HINTS_FILE = "../private/hints.json"


def unknown_to_tokenizer(words: list[str], model_name: str) -> list[str]:
    """
    The words the embedding model's tokenizer can only read as its unknown token.

    The model cannot place such a word anywhere meaningful, so every guess
    would score as if it were a stranger to the answer.
    """
    from transformers import AutoTokenizer

    tokenizer = AutoTokenizer.from_pretrained(model_name)
    if tokenizer.unk_token_id is None:
        return []
    return [
        word
        for word in words
        if tokenizer.unk_token_id in tokenizer(word, add_special_tokens=False)["input_ids"]
    ]


def default_model_name() -> str:
    """ML_MODEL_NAME as the app would resolve it, without needing a database."""
    # Settings require DATABASE_URL, which nothing here uses.
    os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://unused@localhost/unused")
    from app.core.config import settings

    return settings.ML_MODEL_NAME


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--file", default=DEFAULT_FILE, help=f"default: {DEFAULT_FILE}")
    parser.add_argument("--fix", action="store_true", help="rewrite the file in canonical form")
    parser.add_argument(
        "--check-tokenizer",
        action="store_true",
        help="also reject words the embedding model's tokenizer does not know",
    )
    parser.add_argument("--model", help="tokenizer to check against (default: ML_MODEL_NAME)")
    parser.add_argument(
        "--hints",
        help=f"private hints file to check against the pool (default: {DEFAULT_HINTS_FILE}, "
        "when it exists)",
    )
    args = parser.parse_args()

    path = resolve_path(args.file)
    try:
        text = path.read_text(encoding="utf-8")
        raw = json.loads(text)
        entries: list[PoolEntry] = parse_pool(raw)
    except (OSError, json.JSONDecodeError, PoolError) as e:
        print(f"{path}: {e}", file=sys.stderr)
        return 1

    problems = validate_pool(entries)

    if args.check_tokenizer:
        model_name = args.model or default_model_name()
        problems.extend(
            f"{word!r}: unknown to the {model_name} tokenizer"
            for word in unknown_to_tokenizer([e.word for e in entries], model_name)
        )

    canonical = format_pool(entries, comment=raw.get("_comment"))
    if text != canonical:
        if args.fix:
            path.write_text(canonical, encoding="utf-8")
            print(f"{path}: rewritten in canonical form")
        else:
            problems.append(
                "the file is not in canonical form (one entry per line, sorted by word); "
                "run: python scripts/validate_word_pool.py --fix"
            )

    if problems:
        print(f"{path}: {len(problems)} problem(s)", file=sys.stderr)
        for problem in problems:
            print(f"  {problem}", file=sys.stderr)
        return 1

    print(f"{path}: {len(entries)} word(s), all valid")

    if args.hints:
        return check_hints(args.hints, [e.word for e in entries])
    # Contributors do not have the private file, so the default one is checked
    # only when it is here, and only against the real pool.
    if args.file == DEFAULT_FILE and resolve_path(DEFAULT_HINTS_FILE).exists():
        return check_hints(DEFAULT_HINTS_FILE, [e.word for e in entries])
    return 0


def check_hints(hints_file: str, pool_words: list[str]) -> int:
    """Check a private hints file against the pool's words."""
    path = resolve_path(hints_file)
    try:
        book = load_hints(path)
    except FileNotFoundError:
        print(f"{path}: not found", file=sys.stderr)
        return 1
    except HintFileError as e:
        print(e, file=sys.stderr)
        return 1

    covered = len(set(pool_words) & set(book.hints))
    print(f"{path}: hints for {covered} of {len(pool_words)} pool word(s), all valid")
    unused = book.words_not_in(pool_words)
    if unused:
        print(
            f"  not in the pool, so never used (check the spelling): {', '.join(unused)}",
            file=sys.stderr,
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
