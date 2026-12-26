"""
Writes a hint for a word with an LLM.

Talks to any OpenAI-compatible /chat/completions endpoint, chosen by base URL:
a hosted provider, or a local server such as Ollama or vLLM. Off by default.
Only the word and its earlier hints are sent, never anything about a player.

Every hint is checked before it is returned. A hint that gives the answer away
spoils the day for every player who asks for one, and does it silently, so the
check leans strict: a good hint wrongly rejected only costs a second attempt.
"""

import asyncio
import logging
import re
import time
from collections.abc import Sequence
from pathlib import Path
from string import Template

import httpx

from app.core.config import settings
from app.core.dates import current_challenge_date
from app.services.hint_file import hint_reveals_word
from app.services.word_pool import strip_diacritics

logger = logging.getLogger(__name__)

PROMPT = Template((Path(__file__).parents[1] / "prompts" / "hint.txt").read_text(encoding="utf-8"))

MAX_HINT_LENGTH = 120

# The first try, and one retry if the hint is rejected.
ATTEMPTS = 2

# After a failure, stop asking for a while. Without this, every player waiting
# for a hint would sit through the provider's timeout in turn, and a word the
# model cannot describe safely would cost two calls per click.
PROVIDER_COOLDOWN_SECONDS = 30
WORD_COOLDOWN_SECONDS = 300

# How much of a provider's error reply goes into the log.
MAX_LOGGED_ERROR = 300

# Arabic letters and diacritics, digits, spaces and ordinary punctuation. An
# allowlist, because a Latin transliteration or translation, a lookalike
# Persian letter or an invisible character can all smuggle the answer through.
_HINT_RE = re.compile(r"[ء-غـ-ْٰ٠-٩0-9 ،؛؟.,:!()«»\"'…-]+")

_TOKEN_RE = re.compile(r"[ء-ي]+")

# Short words attached to the front or back of an Arabic word: "and", "in",
# "the", "his", plural endings and so on.
_PREFIXES = ("", *"وفبكلس", "ال", "وال", "فال", "بال", "كال", "لل", "ول", "وب")
_SUFFIXES = ("", *"هكي", "ها", "هم", "هن", "هما", "كم", "نا", "ان", "ين", "ون", "ات")

_SPELLINGS = str.maketrans("أإآؤئى", "اااءءي")


def provider_error(response: httpx.Response) -> str:
    """
    The provider's own explanation of a failed call, safe to log: on one line,
    cut short, and with the API key blanked out in case the reply quotes it.
    """
    text = " ".join(response.text.split())
    key = settings.HINT_LLM_API_KEY.get_secret_value().strip()
    if key:
        text = text.replace(key, "<key>")
    return text[:MAX_LOGGED_ERROR]


class HintUnavailable(Exception):
    """No hint could be generated right now. Worth trying again later."""


def _normalise(word: str) -> str:
    """Drop diacritics, and fold the spellings of hamza and alef together."""
    return strip_diacritics(word).translate(_SPELLINGS)


def _consonants(word: str) -> str:
    """
    A word's consonants, which is roughly its root plus any added letters.

    Arabic builds related words by changing the vowels around a root, so كتاب,
    كاتب and مكتبة share كتب once the long vowels are gone.
    """
    return re.sub(r"[اويءة]", "", word)


def _stems(token: str) -> set[str]:
    """What is left of a token after each combination of attached short words."""
    return {
        token[len(prefix) : len(token) - len(suffix)]
        for prefix in _PREFIXES
        for suffix in _SUFFIXES
        if len(token) > len(prefix) + len(suffix)
        and token.startswith(prefix)
        and token.endswith(suffix)
    }


def shares_root(word: str, hint: str) -> bool:
    """
    Whether a hint uses the word, or one that looks related to it.

    A heuristic, not a morphological analysis: three consonants in a row in
    common count as a shared root. Words with only two consonants, such as باب,
    are compared whole, or they would match half the language.
    """
    word = _normalise(word)
    root = _consonants(word)
    runs = {root[i : i + 3] for i in range(len(root) - 2)}

    for token in _TOKEN_RE.findall(_normalise(hint)):
        if any(run in _consonants(token) for run in runs):
            return True
        for stem in _stems(token):
            if stem == word or (len(root) == 2 and _consonants(stem) == root):
                return True
    return False


def hint_problem(word: str, hint: str, existing: Sequence[str] = ()) -> str | None:
    """Why a generated hint cannot be used, or None if it is fine."""
    if not hint:
        return "it is empty"
    if len(hint) > MAX_HINT_LENGTH:
        return f"it is longer than {MAX_HINT_LENGTH} characters"
    if not _HINT_RE.fullmatch(hint):
        return "it contains something other than one line of Arabic text"
    if hint_reveals_word(word, hint) or shares_root(word, hint):
        return "it uses the secret word or a word from the same root"

    # The word spelled out letter by letter: ك ت ا ب, or ك-ت-ا-ب.
    letters = "".join(t for t in _TOKEN_RE.findall(_normalise(hint)) if len(t) == 1)
    if _normalise(word) in letters:
        return "it spells out the secret word"

    if _normalise(hint) in {_normalise(h) for h in existing}:
        return "it repeats an earlier hint"
    return None


class HintGenerator:
    """Asks the configured model for hints, and remembers recent failures."""

    def __init__(self, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._transport = transport
        self._provider_retry_at = 0.0
        self._word_retry_at: dict[str, float] = {}
        self._calls_on = current_challenge_date()
        self._calls = 0

    async def generate(self, word: str, existing: Sequence[str]) -> str:
        """
        Write the next hint for a word, given the ones it already has.

        Raises HintUnavailable if the provider fails or its hints are unsafe.
        """
        if time.monotonic() < max(self._provider_retry_at, self._word_retry_at.get(word, 0)):
            raise HintUnavailable("cooling down after a recent failure")

        prompt = PROMPT.substitute(
            word=word,
            number=len(existing) + 1,
            total=max(settings.MAX_HINTS_PER_USER, len(existing) + 1),
            previous="\n".join(f"- {h}" for h in existing) or "(none)",
        )
        messages = [{"role": "user", "content": prompt}]

        for _ in range(ATTEMPTS):
            self._count_call()
            try:
                reply = await asyncio.wait_for(
                    self._complete(messages), settings.HINT_LLM_TIMEOUT_SECONDS
                )
            except (
                TimeoutError,
                httpx.HTTPError,
                httpx.InvalidURL,
                ValueError,
                LookupError,
                TypeError,
            ) as e:
                self._provider_retry_at = time.monotonic() + PROVIDER_COOLDOWN_SECONDS
                # Not the exception's message, and `from None`: a malformed API
                # key is quoted in full by the error it causes, which would put
                # it in the log and in Sentry. The provider's reply is logged,
                # with the key blanked: it is the only place that says why.
                detail = ""
                if isinstance(e, httpx.HTTPStatusError):
                    detail = f"{e.response.status_code} {provider_error(e.response)}"
                elif isinstance(e, TimeoutError | httpx.TimeoutException):
                    detail = (
                        f"no reply within HINT_LLM_TIMEOUT_SECONDS="
                        f"{settings.HINT_LLM_TIMEOUT_SECONDS:g}"
                    )
                logger.warning("Hint provider failed: %s %s", type(e).__name__, detail)
                raise HintUnavailable("the provider failed") from None

            hint = reply.strip().strip("\"'«»").strip()
            problem = hint_problem(word, hint, existing)
            if problem is None:
                return hint

            # The hint itself stays out of the log: it may contain the answer.
            logger.warning("Rejected a generated hint: %s", problem)
            messages += [
                {"role": "assistant", "content": reply},
                {"role": "user", "content": f"Rejected: {problem}. Write a different hint."},
            ]

        self._word_retry_at[word] = time.monotonic() + WORD_COOLDOWN_SECONDS
        raise HintUnavailable("every attempt was rejected")

    def _count_call(self) -> None:
        """Enforce HINT_LLM_MAX_CALLS_PER_DAY. Failed calls count: they can cost too."""
        today = current_challenge_date()
        if today != self._calls_on:
            self._calls_on, self._calls = today, 0
        if self._calls >= settings.HINT_LLM_MAX_CALLS_PER_DAY:
            logger.warning("Daily limit of %d hint LLM calls reached", self._calls)
            raise HintUnavailable("the daily call limit is reached")
        self._calls += 1

    async def _complete(self, messages: list[dict[str, str]]) -> str:
        """One chat completion. Raises if anything but text comes back."""
        key = settings.HINT_LLM_API_KEY.get_secret_value().strip()
        # Model and messages only, unless asked. Providers disagree about the
        # rest: some reject `temperature`, others `max_tokens`.
        body: dict[str, object] = {"model": settings.HINT_LLM_MODEL, "messages": messages}
        if effort := settings.HINT_LLM_REASONING_EFFORT.strip():
            body["reasoning_effort"] = effort
        async with httpx.AsyncClient(
            transport=self._transport, timeout=settings.HINT_LLM_TIMEOUT_SECONDS
        ) as client:
            response = await client.post(
                f"{settings.HINT_LLM_BASE_URL.rstrip('/')}/chat/completions",
                # Local servers need no key.
                headers={"Authorization": f"Bearer {key}"} if key else {},
                json=body,
            )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        if not isinstance(content, str):
            raise ValueError("the reply has no text")
        return content


# Global hint generator instance
hint_generator = HintGenerator()
