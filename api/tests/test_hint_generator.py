"""Tests for on-demand hint generation (app/services/hint_generator.py)."""

import asyncio
import json
from datetime import timedelta

import httpx
import pytest
from pydantic import SecretStr

from app.core.config import settings
from app.services import hint_generator as module
from app.services.hint_generator import (
    MAX_HINT_LENGTH,
    HintGenerator,
    HintUnavailable,
    hint_problem,
)
from app.services.word_pool import load_pool

GOOD = "تجد فيه المعرفة والقصص"
LEAK = "يوجد هذا الشيء في المكتبة"  # same root as كتاب


# ---- The safety check


@pytest.mark.parametrize(
    ("word", "hint"),
    [
        ("كتاب", "هذا كتاب مفيد"),
        ("كتاب", "هذا كِتَابٌ مفيد"),  # diacritics do not hide it
        ("كتاب", "هذا كتـــاب مفيد"),  # nor does tatweel
        ("كتاب", "تقرأ في كتابه"),
        ("كتاب", "تجده في المكتبة"),  # same root
        ("كتاب", "ألّفه كاتب مشهور"),
        ("كتاب", "جمعه كُتُب"),  # broken plural
        ("مدرسة", "نتلقى فيه الدروس"),
        ("شجرة", "تكثر الأشجار في الغابة"),
        ("قمر", "للكواكب أقمار كثيرة"),
        ("باب", "للبيت أبواب كثيرة"),  # two-consonant root
        ("باب", "مدخل كبير يشبه البوابة"),
        ("يد", "نمسك القلم بيده"),  # two-letter word with attached pronouns
        ("ماء", "نشرب من مائه"),  # hamza written on another letter
        ("أسد", "الاسد ملك الغابة"),  # spelled without its hamza
        ("كتاب", "حروفه ك ت ا ب"),
        ("كتاب", "حروفه ك-ت-ا-ب"),
    ],
)
def test_hints_that_give_the_word_away_are_rejected(word, hint):
    assert hint_problem(word, hint) is not None


@pytest.mark.parametrize(
    "hint",
    [
        "It is a book",
        "شيء نقرؤه (kitab)",
        "شيء نقرؤه 📖",
        "تلميح أول\nتلميح ثان",
        "شيء نقرؤه​في البيت",  # zero-width space
        "شيء اسمه کتاب",  # Persian keheh, which only looks like kaf
        "",
        "ا" * (MAX_HINT_LENGTH + 1),
    ],
)
def test_hints_that_are_not_one_line_of_arabic_are_rejected(hint):
    assert hint_problem("كتاب", hint) is not None


def test_repeated_hints_are_rejected():
    assert hint_problem("كتاب", "نقرؤه للمتعة", existing=["نَقرؤه للمتعة"]) is not None


@pytest.mark.parametrize(
    ("word", "hint"),
    [
        ("كتاب", GOOD),
        ("كتاب", "رفيق هادئ، يحمل بين دفّتيه عالماً كاملاً!"),
        ("شقة", "مكان نعود إليه في المساء"),
        ("أخ", "يكبرك أو يصغرك، وقد يأخذ أشياءك"),  # أخ sits inside يأخذ
    ],
)
def test_good_hints_are_accepted(word, hint):
    assert hint_problem(word, hint) is None


# Hints of the kind people write. Only for words outside the pool: hints for the
# pool's words are private, and must never appear in the repository.
HUMAN_HINTS = [
    ("شمعة", "تذوب وهي تضيء الغرفة"),
    ("شمعة", "نطفئها بعد أن نتمنى أمنية"),
    ("ساعة", "تدور عقاربها طوال اليوم"),
    ("مدينة", "مكان مزدحم بالناس والشوارع"),
    ("حديقة", "نلعب فيها بين الأشجار"),
    ("غيمة", "تمر فوقنا وقد تمطر"),
    ("أسد", "ملك الغابة"),
    ("طائرة", "تحمل المسافرين فوق الغيوم"),
    ("سفينة", "تحمل الركاب عبر البحار"),
    ("مفتاح", "صغير، وبدونه يبقى الباب مقفلاً"),
]


def test_human_hints_are_for_words_outside_the_pool():
    """When a word here joins the pool, give its hints to a word that is not in it."""
    pool = load_pool("data/word-pool.json").words
    assert [word for word, _ in HUMAN_HINTS if word in pool] == []


def test_the_check_is_not_so_strict_that_it_rejects_human_hints():
    rejected = [(word, hint) for word, hint in HUMAN_HINTS if hint_problem(word, hint)]
    assert rejected == []


# ---- Talking to the provider


@pytest.fixture
def llm(monkeypatch):
    """A generator whose provider plays back `replies`, recording each request."""
    monkeypatch.setattr(settings, "HINT_LLM_BASE_URL", "https://llm.test/v1/")
    monkeypatch.setattr(settings, "HINT_LLM_MODEL", "test-model")
    monkeypatch.setattr(settings, "HINT_LLM_API_KEY", SecretStr("s3cret"))

    class LLM:
        replies: list = []
        requests: list[httpx.Request] = []

    fake = LLM()
    fake.requests = []

    async def handler(request):
        fake.requests.append(request)
        reply = fake.replies.pop(0)
        if callable(reply):
            reply = await reply()
        if isinstance(reply, Exception):
            raise reply
        if isinstance(reply, httpx.Response):
            return reply
        return httpx.Response(200, json={"choices": [{"message": {"content": reply}}]})

    fake.generator = HintGenerator(transport=httpx.MockTransport(handler))
    return fake


async def test_a_good_hint_is_returned(llm):
    llm.replies = [f" «{GOOD}» \n"]
    assert await llm.generator.generate("كتاب", ["له صفحات"]) == GOOD

    request = llm.requests[0]
    assert str(request.url) == "https://llm.test/v1/chat/completions"
    assert request.headers["authorization"] == "Bearer s3cret"
    body = json.loads(request.content)
    assert body.keys() == {"model", "messages"}
    assert body["model"] == "test-model"
    prompt = body["messages"][0]["content"]
    assert "كتاب" in prompt and "- له صفحات" in prompt and "hint number 2 of 3" in prompt


async def test_a_reasoning_effort_is_sent_when_set(llm, monkeypatch):
    monkeypatch.setattr(settings, "HINT_LLM_REASONING_EFFORT", " low ")
    llm.replies = [GOOD]
    await llm.generator.generate("كتاب", [])
    assert json.loads(llm.requests[0].content)["reasoning_effort"] == "low"


async def test_no_key_sends_no_auth_header(llm, monkeypatch):
    monkeypatch.setattr(settings, "HINT_LLM_API_KEY", SecretStr(""))
    llm.replies = [GOOD]
    await llm.generator.generate("كتاب", [])
    assert "authorization" not in llm.requests[0].headers


async def test_a_rejected_hint_is_retried_once_with_the_reason(llm):
    llm.replies = [LEAK, GOOD]
    assert await llm.generator.generate("كتاب", []) == GOOD
    assert "same root" in json.loads(llm.requests[1].content)["messages"][-1]["content"]


async def test_two_rejections_give_up_on_that_word_only(llm, caplog):
    llm.replies = [LEAK, LEAK, "يضيء السماء ليلاً"]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    assert len(llm.requests) == 2  # the second call did not reach the provider
    assert "كتاب" not in caplog.text and "المكتبة" not in caplog.text

    assert await llm.generator.generate("قمر", [])


@pytest.mark.parametrize(
    "failure",
    [
        httpx.ConnectError("refused"),
        httpx.ReadTimeout("slow"),
        httpx.Response(401),
        httpx.Response(429),
        httpx.Response(500),
        httpx.Response(200, text="<html>not json</html>"),
        httpx.Response(200, json={"error": "no choices"}),
        httpx.Response(200, json={"choices": []}),
        httpx.Response(200, json=[]),
        None,  # {"content": null}
    ],
)
async def test_every_provider_failure_becomes_hint_unavailable(llm, failure):
    llm.replies = [failure]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])


async def test_a_failing_provider_is_left_alone_for_a_while(llm, monkeypatch):
    llm.replies = [httpx.Response(500), GOOD]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("قمر", [])
    assert len(llm.requests) == 1

    later = module.time.monotonic() + module.PROVIDER_COOLDOWN_SECONDS + 1
    monkeypatch.setattr(module.time, "monotonic", lambda: later)
    assert await llm.generator.generate("كتاب", []) == GOOD


async def test_a_hanging_provider_is_cut_off(llm, monkeypatch, caplog):
    monkeypatch.setattr(settings, "HINT_LLM_TIMEOUT_SECONDS", 0.05)
    llm.replies = [lambda: asyncio.sleep(30)]
    with pytest.raises(HintUnavailable):
        await asyncio.wait_for(llm.generator.generate("كتاب", []), timeout=2)
    assert "no reply within HINT_LLM_TIMEOUT_SECONDS=0.05" in caplog.text


async def test_the_daily_limit_stops_every_call_until_tomorrow(llm, monkeypatch):
    monkeypatch.setattr(settings, "HINT_LLM_MAX_CALLS_PER_DAY", 3)
    llm.replies = [GOOD, LEAK, GOOD, GOOD]
    await llm.generator.generate("كتاب", [])
    await llm.generator.generate("كتاب", [])  # a rejection and its retry: two calls
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("قمر", [])
    assert len(llm.requests) == 3

    tomorrow = module.current_challenge_date() + timedelta(days=1)
    monkeypatch.setattr(module, "current_challenge_date", lambda: tomorrow)
    assert await llm.generator.generate("كتاب", []) == GOOD


async def test_a_malformed_key_is_not_leaked_by_its_own_error(llm, caplog):
    llm.replies = [httpx.LocalProtocolError("Illegal header value b'Bearer s3cret'")]
    with pytest.raises(HintUnavailable) as excinfo:
        await llm.generator.generate("كتاب", [])
    assert "s3cret" not in caplog.text
    # Sentry reports the exceptions behind this one unless they are suppressed.
    assert excinfo.value.__cause__ is None and excinfo.value.__suppress_context__


async def test_the_providers_reason_for_a_failure_is_logged(llm, caplog):
    llm.replies = [httpx.Response(429, json={"error": {"message": "Slow down."}})]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    assert "429" in caplog.text
    assert "Slow down." in caplog.text


async def test_a_reply_quoting_the_key_is_logged_without_it(llm, caplog):
    llm.replies = [httpx.Response(401, text="Incorrect API key provided: s3cret")]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    assert "s3cret" not in caplog.text
    assert "Incorrect API key provided: <key>" in caplog.text


async def test_redirects_are_not_followed(llm):
    """Following one could hand the API key to another host."""
    llm.replies = [httpx.Response(307, headers={"location": "https://elsewhere.test/"}), GOOD]
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
    assert len(llm.requests) == 1


async def test_a_malformed_base_url_is_not_a_crash(llm, monkeypatch):
    monkeypatch.setattr(settings, "HINT_LLM_BASE_URL", "not a url")
    with pytest.raises(HintUnavailable):
        await llm.generator.generate("كتاب", [])
