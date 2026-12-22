# Security Policy

## Reporting a vulnerability

Please report security issues privately through
[GitHub Security Advisories](https://github.com/alkhatibdev/madar-game/security/advisories/new)
rather than opening a public issue. You can expect an acknowledgement within a
few days.

## Known limitations

These are design characteristics of the current version, not undiscovered bugs.
They are listed here so anyone deploying this knows what they are getting.

### There is no authentication

A player is identified only by a UUID that the browser generates and stores in
`localStorage`. The API accepts that UUID at face value. Concretely:

- Anyone who knows a player's UUID can read that player's guesses, hints and
  game status, and can submit guesses as them.
- Any UUID sent to the API creates a user row on first use, so an unauthenticated
  caller can grow the `users` table. Rate limiting is the only thing bounding it.

This is acceptable for an anonymous daily puzzle with no accounts, no personal
data and nothing to steal. It would not be acceptable if accounts, profiles or
leaderboards were added. Signed anonymous sessions are on the roadmap for that
reason.

### Rate limiting requires Redis, and correct proxy configuration

`RATE_LIMIT_ENABLED=true` (the default) needs a reachable Redis. Setting it to
`false` disables limiting entirely, which is fine locally and unsafe in public.

Requests are bucketed by the IP uvicorn reports. The app does not read
`X-Forwarded-For` itself, because a client can set it freely. If you deploy
behind a proxy, set `FORWARDED_ALLOW_IPS` to that proxy's address so uvicorn
resolves the real client address — otherwise every visitor shares one bucket.
Never set it to `*`. See [docs/configuration.md](docs/configuration.md#behind-a-proxy).

Each endpoint has its own limit per client. IPv6 clients are counted by their /64
network, since one connection can use a new address for every request.

### Spoiler surface

The word pool is public, but no future answer exists anywhere. A date's word is
drawn the first time anyone opens that date, and future dates cannot be opened.
So nobody can know tomorrow's word in advance, maintainers included. Once a
date has been played, its answer is only revealed to a player who has won or
given up. See [docs/word-pool.md](docs/word-pool.md).

Hints are not public. The pool holds words only, and the hints people write are
kept in a private file that is never committed or built into an image, so a
hint revealed in the game cannot be searched for in the repository to find its
word. See [docs/hints.md](docs/hints.md#the-private-hints-file).
