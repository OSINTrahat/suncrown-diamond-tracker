// Suncrown diamond tracker — collector.
// Reads the game's own market endpoint and writes a snapshot the tracker page loads.
//   GET https://suncrown.tapegame.org/api/market?sort=<sort>&page=0
//   headers: cookie (logged-in session) + x-zone (the player's zone)
//   response includes: listings, vol24, hi24, lo24, candles (15m/1h/4h/1d)
//
// The endpoint is login-gated (401 without a session). Login itself needs a
// Cloudflare Turnstile token, so this script does NOT log in — it takes an
// already-logged-in session cookie. Get one by logging in with a real browser
// and copying the session cookie, then pass it as SUNCOWN_COOKIE.
// Read-only: one GET every 10 minutes. No trades, no listings, no gameplay.
//
// Usage:
//   SUNCOWN_COOKIE="..." SUNCOWN_ZONE=2 node collector.mjs
// Writes data/latest.json (and appends the day candle to data/history.json).
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";

const BASE = "https://suncrown.tapegame.org";
const cookie = process.env.SUNCOWN_COOKIE || "";
const zone = process.env.SUNCOWN_ZONE || "";
if (!cookie) {
  console.error("SUNCOWN_COOKIE is required (logged-in session cookie).");
  process.exit(1);
}

const res = await fetch(`${BASE}/api/market?sort=new&page=0`, {
  headers: { cookie, ...(zone ? { "x-zone": String(zone) } : {}) },
});
if (!res.ok) {
  console.error("market fetch failed:", res.status, (await res.text()).slice(0, 200));
  process.exit(1);
}
const m = await res.json();

// Map the game's response onto the tracker's snapshot format.
// Field names below are the ones the game client itself reads (vol24, hi24,
// lo24, candles). If the shape ever changes, this mapping is the one place to fix.
const last = m.last || m.lastTrade || null;
const snap = {
  updatedAt: new Date().toISOString(),
  lastTrade: last ? { bem: last.bem ?? last.priceBem, usdt: last.usdt ?? last.priceUsdt,
                     when: new Date().toISOString(), src: "game API" } : undefined,
  volumeBem: m.vol24 ?? m.volume24h ?? undefined,
  volumeUsdt: m.volUsdt ?? undefined,
  high24h: m.hi24 ?? undefined,
  low24h: m.lo24 ?? undefined,
  change24h: m.change24h ?? undefined,
  candles: m.candles ?? undefined,
};
for (const k of Object.keys(snap)) if (snap[k] === undefined) delete snap[k];
if (!snap.lastTrade && snap.high24h === undefined) {
  console.error("unexpected market response shape:", JSON.stringify(m).slice(0, 300));
  process.exit(1);
}

mkdirSync("data", { recursive: true });
writeFileSync("data/latest.json", JSON.stringify(snap, null, 2));
console.log("wrote data/latest.json:", JSON.stringify(snap).slice(0, 300));

// Append today's candle to history (one entry per day).
if (snap.candles && Array.isArray(snap.candles)) {
  const today = new Date().toISOString().slice(0, 10);
  const hist = existsSync("data/history.json") ? JSON.parse(readFileSync("data/history.json", "utf8")) : [];
  const day = snap.candles.find(c => (c.date || "").startsWith(today)) || snap.candles[snap.candles.length - 1];
  if (day && !hist.some(h => h.date === (day.date || today))) {
    hist.push(day);
    writeFileSync("data/history.json", JSON.stringify(hist, null, 2));
    console.log("appended history candle for", day.date || today);
  }
}
console.log("done");
