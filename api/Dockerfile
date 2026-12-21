FROM python:3.10-slim

# pip's defaults (15s timeout, 5 retries) give up on slow connections
# halfway through a several-hundred-MB install. Be patient instead.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_DEFAULT_TIMEOUT=60 \
    PIP_RETRIES=10 \
    HF_HOME=/home/app/.cache/huggingface

WORKDIR /app

# There is no apt-get step. Every dependency ships a prebuilt wheel for both
# amd64 and arm64, so nothing needs a compiler, and the healthcheck below uses
# Python instead of curl.

# The user is created before the code is copied, so COPY can set ownership
# itself rather than a `chown -R /app` that duplicates the code in a new layer.
# The HF cache directory must exist, owned by `app`, BEFORE a volume is mounted
# over it: Docker seeds an empty named volume from the image path and would
# otherwise create the mount point as root, leaving the app unable to write
# its model download there.
RUN useradd --create-home --uid 1000 app \
    && mkdir -p "$HF_HOME/hub" \
    && chown -R app:app /home/app

# torch alone comes from the CPU-only index, because PyPI's Linux torch pulls
# multi-GB CUDA wheels. It is installed --no-deps because that index also has
# its own copies of torch's dependencies, some only as source that will not
# build here. Everything else, torch's dependencies included, then comes from
# PyPI alone. A shared --extra-index-url made pip look up every package on both
# indexes. The torch version is read from requirements.txt, so it is pinned in
# one place. `pip check` fails the build if any dependency is missing. The cache
# mount keeps downloads between local builds, so changing one requirement
# re-downloads only that one.
COPY requirements.txt .
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --no-deps "$(grep -E '^torch==' requirements.txt)" \
        --index-url https://download.pytorch.org/whl/cpu \
    && pip install -r requirements.txt \
    && pip check

COPY --chown=app:app . .
USER app

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=180s --retries=5 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=4)"]

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
