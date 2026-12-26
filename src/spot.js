// -----------------------------------------------------------------------------
// Driver: Austrian day-ahead spot prices (EPEX Spot, market area AT).
//
// Spotty Energie publishes no documented API, and its tariff is the EPEX spot
// price plus its own fees. The integration therefore reads the public, keyless
// aWATTar Austria market data and lets the user enter the supplement and the
// VAT that turn the market price into their own tariff.
//
// Pure helpers (tariff, summarize) are kept apart from the network call so the
// tests never touch the network.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'spot' });

const API_URL = 'https://api.awattar.at/v1/marketdata';
export const TIME_ZONE = 'Europe/Vienna';

const HOUR_MS = 3_600_000;
// The day-ahead prices change once a day: a quarter of an hour is plenty.
const CACHE_TTL_MS = 15 * 60_000;

let cache = null;

export function resetCache() {
  cache = null;
}

// Built once and reused: an Intl formatter holds native memory the garbage
// collector does not see, so one per call grows the container's memory.
const VIENNA_DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Calendar day (YYYY-MM-DD) of a timestamp in the Austrian time zone. */
export function viennaDay(ms) {
  return VIENNA_DAY_FORMAT.format(ms);
}

/**
 * Fetch the market slots around now (yesterday's end to tomorrow).
 * @returns {Promise<Array<{ start: number, end: number, eurPerMwh: number }>>}
 */
export async function fetchSlots(now = Date.now()) {
  // 25 h back covers the start of today even on a 25-hour DST day.
  const url = `${API_URL}?start=${now - 25 * HOUR_MS}&end=${now + 48 * HOUR_MS}`;
  logger.debug('Market data request ->', url);
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error(`aWATTar HTTP ${response.status}`);
  }
  const body = await response.json();
  if (!Array.isArray(body.data)) {
    throw new Error('Unexpected market data format');
  }
  return body.data
    .map((entry) => ({
      start: Number(entry.start_timestamp),
      end: Number(entry.end_timestamp),
      eurPerMwh: Number(entry.marketprice),
    }))
    .filter((slot) => [slot.start, slot.end, slot.eurPerMwh].every(Number.isFinite))
    .sort((a, b) => a.start - b.start);
}

const covers = (slots, now) => slots.some((slot) => slot.start <= now && now < slot.end);

/**
 * Slots from the cache, refreshed when stale. A failed refresh falls back to
 * the cached data as long as it still covers the current time.
 */
export async function getSlots({ force = false, now = Date.now() } = {}) {
  if (!force && cache && now - cache.fetchedAt < CACHE_TTL_MS && covers(cache.slots, now)) {
    return cache.slots;
  }
  try {
    cache = { fetchedAt: now, slots: await fetchSlots(now) };
  } catch (err) {
    if (cache && covers(cache.slots, now)) {
      logger.warn(`Refresh failed, serving cached prices: ${err.message}`);
      return cache.slots;
    }
    throw err;
  }
  return cache.slots;
}

/**
 * Consumer price in EUR/kWh from a market price in EUR/MWh: the supplement
 * (ct/kWh, net) is added first, then the VAT (%) applies to the sum.
 */
export function tariff(config, eurPerMwh) {
  const net = eurPerMwh / 1000 + config.markup / 100;
  return Math.round(net * (1 + config.vat / 100) * 100_000) / 100_000;
}

/** 'negative' | 'cheap' | 'normal', the threshold being in ct/kWh. */
export function levelOf(config, price) {
  if (price < 0) return 'negative';
  return price * 100 <= config.cheap_threshold ? 'cheap' : 'normal';
}

/**
 * Everything the device, the widget and the scene action need, or `null`
 * when the data does not cover `now`.
 */
export function summarize(slots, config, now = Date.now()) {
  const priced = slots.map((slot) => ({
    start: slot.start,
    end: slot.end,
    price: tariff(config, slot.eurPerMwh),
  }));
  const current = priced.find((slot) => slot.start <= now && now < slot.end);
  if (!current) {
    return null;
  }
  const next = priced.find((slot) => slot.start === current.end) ?? null;
  const today = priced.filter((slot) => viennaDay(slot.start) === viennaDay(now));
  const prices = today.map((slot) => slot.price);
  const upcoming = priced.filter((slot) => slot.end > now);
  const cheapest = upcoming.reduce((best, slot) => (slot.price < best.price ? slot : best));
  return {
    current,
    next,
    min: Math.min(...prices),
    max: Math.max(...prices),
    avg: Math.round((prices.reduce((sum, p) => sum + p, 0) / prices.length) * 100_000) / 100_000,
    cheapest,
    level: levelOf(config, current.price),
    slots: priced,
  };
}
