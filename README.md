# Suncrown Diamond Tracker

Free, no-login tracker for Suncrown diamond prices. Live median price, instabuy / instasell spread, 24h volume, price history and alerts.

**Live:** https://osintrahat.github.io/suncrown-diamond-tracker/

## What it does

- **Price board** — median price per 100 diamonds (BEM + USD), last trade, lowest ask (instabuy), highest bid (instasell), spread, 24h volume, 24h change.
- **Price history** — daily candles in BEM per 100 diamonds. History starts Dec 8, 2026, the first day anyone published a verifiable market screenshot. No backfilled prices. Dec 8: opened ~0.04, ran to 0.18, crashed to 0.031 by 21:30 (−80% on the day).
- **Listings** — every verified listing with its source, plus player reports from the page.
- **Report a price** — saw a listing in the game? Add it. Stored in your browser, included in the median, exportable as JSON for the collector.
- **Price alerts** — checked when you open the page. No server, no account, no email.

## Method

- **Median, not one listing.** The price is the median of all listings. One low listing never sets the price.
- **BEM → USD uses the source's own conversion.** Izero's article: 100 diamonds = 0.12 BEM ≈ $0.80, so 1 BEM ≈ $6.67 on Dec 8. No separate BEM price feed is assumed.
- **Seed data (Dec 8, 2026):** [@zx_hey market screenshot](https://x.com/zx_hey/status/2129979253546696857) (morning: 24h volume 5,455, high 0.15 BEM, low 0.04 BEM, +200% in a day) · [@GaiusHQ, 21:30 +06](https://x.com/GaiusHQ/status/2130324052455698650) (last 0.03139 BEM / 0.1988 USDT, −79.67%, volume 44,469 BEM view / 86,659 USDT view, high 0.18, low 0.01462; whole market ≈ $87) · [Izero's article](https://x.com/Izero_313/status/2130257113809383847) (100 = 0.12 BEM ≈ $0.80; listings 100 @ 0.80 USDT, 0.90 USDT, 0.13 BEM).
- **Withdrawal (verified Dec 8, 21:30):** min 10 USDT or 1 BEM, 12% fee, manual review up to 24h.

## Honest limits

- No public market feed exists — the market lives on the game server. Zone split, market fee and withdrawal mechanics are unverified.
- Until the team ships a feed, this tracker runs on verified listings + player reports.
- The Dec 7 candle close is implied by the reported +200% move (0.04 → 0.12).

## How prices update

- **Seed** — verified Dec 8, 2026 numbers baked into `index.html`. Always shown.
- **Live layer** — the page fetches `data/latest.json` on load. If a snapshot
  exists, the board switches to LIVE and shows it. No snapshot, no problem:
  the seed stays. Nothing is ever invented.
- **Collector** — `collector/collector.mjs` reads the game's own market
  endpoint (`GET /api/market`, login-gated) every 10 minutes and writes
  `data/latest.json`. See `collector/README.md`. It needs a logged-in session
  cookie — the game has no public feed, and login needs a Cloudflare
  Turnstile token, so the collector cannot log in by itself.

## Stack

One self-contained `index.html`. No build step, no backend, no dependencies, no tracking. Works offline from `file://` or GitHub Pages.

## License

Code: MIT. Data: CC0. See [LICENSE](LICENSE).

Suncrown is built by the TapeOut team. This tracker is independent and unaffiliated.
