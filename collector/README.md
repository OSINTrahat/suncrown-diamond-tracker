# Collector — how the tracker goes live

The tracker page already knows how to read `data/latest.json`. This collector
is what writes it. One authenticated read of the game's own market endpoint,
every 10 seconds. Nothing else.

## The source (found Dec 9, 2026, by reading the game's public JS)

- Endpoint: `GET https://suncrown.tapegame.org/api/market?sort=new&page=0`
- Auth: logged-in session cookie + `x-zone` header. Without login it answers
  `401 {"error":"login"}` — there is no public feed.
- One call returns everything: listings, `vol24`, `hi24`, `lo24`, `candles`
  (15m / 1h / 4h / 1d intervals).
- Login is `POST /api/auth/login` with `{email, password, turnstile}` — a
  Cloudflare Turnstile token is required, so a plain script cannot log in.
  The collector therefore takes an already-logged-in session cookie.

## How often it polls

Every **10 seconds**, and it writes a new snapshot only when the price
actually moves. The market trades about once per 2.5 minutes, so 10s catches
every trade the instant it happens. The page itself re-fetches the snapshot
every 30 seconds while open, so an open tab updates without reload.
The remaining lag is GitHub Pages rebuilding after each snapshot commit
(about a minute) — polling faster than 10 seconds cannot make the page
update any sooner, it only adds calls and ban risk. 1-second polling would
make 86,400 calls a day from one session and trip rate limits. Set
`POLL_SECONDS` to change the interval (minimum 5).

## Running it

```sh
SUNCOWN_COOKIE="..." SUNCOWN_ZONE=2 node collector.mjs
```

Loop mode (polls every `POLL_SECONDS` for `LOOP_SECONDS`):

```sh
SUNCOWN_COOKIE="..." SUNCOWN_ZONE=2 POLL_SECONDS=10 LOOP_SECONDS=270 node collector.mjs
```

It writes `data/latest.json` (and appends the day candle to
`data/history.json`). The tracker page picks the snapshot up automatically;
without a snapshot it keeps showing the verified seed.

## GitHub Actions (every 5 minutes, 10-second loop inside)

`collector/collect.yml` runs the collector and commits `data/latest.json`
back to the repo. To enable it, copy it to `.github/workflows/collect.yml`
in the GitHub web UI (the push token cannot write the workflows folder, so
this file lives here until then). It needs two secrets:

- `SUNCOWN_COOKIE` — session cookie from a real logged-in browser session.
  Get it by logging in at suncrown.tapegame.org in a browser and copying the
  session cookie. It expires when the session ends; refresh it when the
  workflow starts failing with 401.
- `SUNCOWN_ZONE` — the player's zone (1 or 2).

## Risks, stated plainly

- Read-only, one GET per 10 seconds — it does not play, trade or list. It is
  the same request the game client makes when you open the Market tab.
- The game has no published rule about automated reading. An account flag is
  possible in theory, though nothing in the client suggests polling detection.
  Use a dedicated run of the game account you are comfortable with, or don't
  run it at all — the tracker works from the seed and player reports without it.
- On-chain settlement (BEM/USDT on X Layer / BNB) cannot replace this: the
  diamond side of a trade is off-chain, so chain data has volumes but no
  diamond prices.

## Files

- `collector.mjs` — the collector.
- `collect.yml` — the schedule (copy to `.github/workflows/` in the web UI to enable).
- `../data/latest.json` — written by the collector, read by the page.
