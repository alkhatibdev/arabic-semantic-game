#!/bin/sh
# Create .env for docker compose from .env.example, with freshly generated
# passwords. Safe to re-run: an existing .env is never overwritten.
#
#     ./scripts/init-env.sh

set -eu
cd "$(dirname "$0")/.."

if [ -e .env ]; then
    echo ".env already exists, leaving it as it is." >&2
    exit 0
fi

# 48 hex characters from the kernel's random source. Hex because the
# passwords are embedded in connection URLs.
secret() {
    od -An -N24 -tx1 /dev/urandom | tr -d ' \n'
}

# Created private (0600) before any secret is written to it.
umask 077
sed -e "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(secret)/" \
    -e "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=$(secret)/" \
    .env.example > .env

echo "Created .env with generated passwords. Next: docker compose up"
