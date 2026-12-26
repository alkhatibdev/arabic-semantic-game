"""Application configuration using Pydantic Settings."""

import os

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _env_files() -> tuple[str, ...]:
    """
    Resolve which env files to load, in increasing order of priority.

    `.env` is the conventional name and wins, so `cp .env.example .env` just works.
    `.env.dev` / `.env.prod` are still honoured for existing deployments, and
    `ENV_FILE` overrides everything.
    """
    explicit = os.getenv("ENV_FILE")
    if explicit:
        return (explicit,)

    env = os.getenv("ENVIRONMENT", "development").lower()
    legacy = ".env.prod" if env == "production" else ".env.dev"
    return (legacy, ".env")


# Hard cap on a submitted guess, enforced at the API boundary and mirrored by
# the user_guesses.guessed_word column. A puzzle answer is a single Arabic token
# (see docs/word-pool.md), so this is already generous. It is a constant rather
# than a setting because the database column has to agree with it.
MAX_GUESS_LENGTH = 64


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Application
    PROJECT_NAME: str = "Madar API"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    # Echoes every statement and its bound parameters to stdout. Previously this
    # was tied to ENVIRONMENT, which defaults to "development", so a deployment
    # that forgot to set it logged all SQL. Opt in explicitly instead.
    SQL_ECHO: bool = False
    SENTRY_DSN: str | None = None

    # Database
    DATABASE_URL: str

    # CORS: localhost only by default. Add your own deployed frontend via the
    # CORS_ORIGINS env var; a fork should never inherit someone else's origins.
    CORS_ORIGINS: list[str] = Field(default_factory=lambda: ["http://localhost:3000"])

    # ML Model
    ML_MODEL_NAME: str = "silma-ai/silma-embedding-matryoshka-v0.1"

    # The word pool each date's word is drawn from, the first time anyone opens
    # that date. A relative path is resolved against the api/ directory. The
    # pool is public: grow it by pull request. See docs/word-pool.md.
    WORD_POOL_FILE: str = "data/word-pool.json"

    # Hints
    MAX_HINTS_PER_USER: int = 3

    # Hints for the words in the pool, written by people. Kept out of the
    # repository and the Docker image: a hint published next to its word lets
    # anyone search for it and find the answer. A relative path is resolved
    # against the api/ directory, so the default is private/hints.json at the
    # root of the repository (mounted at /private under Docker Compose). The
    # file is optional. See docs/hints.md.
    HINTS_FILE: str = "../private/hints.json"

    # Writing hints on demand with an LLM, for words that have none left. Off by
    # default, so a clone needs no key. Works with any OpenAI-compatible API.
    # See docs/hints.md.
    HINT_LLM_ENABLED: bool = False
    HINT_LLM_BASE_URL: str = "https://api.openai.com/v1"
    HINT_LLM_API_KEY: SecretStr = SecretStr("")
    HINT_LLM_MODEL: str = ""
    HINT_LLM_TIMEOUT_SECONDS: float = 10
    # Sent as `reasoning_effort` when set, such as "low". Some models think
    # before every answer, and at their default level a hint can take longer
    # than the timeout. Empty sends nothing: not every provider accepts the
    # field.
    HINT_LLM_REASONING_EFFORT: str = ""
    MAX_GENERATED_HINTS_PER_WORD: int = 8
    # A hard stop on spending, whatever goes wrong. Counted per API process.
    HINT_LLM_MAX_CALLS_PER_DAY: int = 20

    # Rate limiting: requires Redis when enabled.
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_STORAGE_URI: str = "redis://localhost:6379"

    model_config = SettingsConfigDict(
        env_file=_env_files(),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    @model_validator(mode="after")
    def _hint_model_is_named(self) -> "Settings":
        """Fail at startup, not when the first player asks for a hint."""
        if self.HINT_LLM_ENABLED and not self.HINT_LLM_MODEL:
            raise ValueError("HINT_LLM_ENABLED=true needs HINT_LLM_MODEL to be set")
        return self


# Global settings instance
settings = Settings()
