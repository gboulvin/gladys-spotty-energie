import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { getSlots, levelOf, resetCache, summarize, tariff, viennaDay } from '../src/spot.js';
import { normalizeConfig } from '../src/config.js';

const HOUR = 3_600_000;
const config = normalizeConfig();

// Hourly slots starting at 2026-06-10 00:00 Vienna (= 22:00 UTC on the 9th).
const DAY_START = Date.UTC(2026, 5, 9, 22);
const NOW = DAY_START + 14.5 * HOUR;
export const slotsFor = (prices) =>
  prices.map((eurPerMwh, i) => ({
    start: DAY_START + i * HOUR,
    end: DAY_START + (i + 1) * HOUR,
    eurPerMwh,
  }));
const apiBody = (slots) => ({
  object: 'list',
  data: slots.map((s) => ({
    start_timestamp: s.start,
    end_timestamp: s.end,
    marketprice: s.eurPerMwh,
    unit: 'Eur/MWh',
  })),
});

beforeEach(() => resetCache());

test('tariff adds the supplement, then the VAT', () => {
  assert.equal(tariff(normalizeConfig({ markup: 0, vat: 0 }), 100), 0.1);
  assert.equal(tariff(normalizeConfig({ markup: 2, vat: 20 }), 100), 0.144);
  assert.equal(tariff(config, -50), -0.06);
});

test('levelOf distinguishes negative, cheap and normal prices', () => {
  assert.equal(levelOf(config, -0.01), 'negative');
  assert.equal(levelOf(config, 0.1), 'cheap');
  assert.equal(levelOf(config, 0.11), 'normal');
});

test('summarize finds the current and next slot, the day stats and the cheapest slot', () => {
  const prices = Array.from({ length: 36 }, (_, i) => (i === 20 ? -10 : 100 + i));
  const summary = summarize(slotsFor(prices), config, NOW);
  assert.equal(summary.current.start, DAY_START + 14 * HOUR);
  assert.equal(summary.next.start, DAY_START + 15 * HOUR);
  assert.equal(summary.cheapest.start, DAY_START + 20 * HOUR);
  assert.equal(summary.level, 'normal');
  // Only the 24 slots of the Vienna day count for the stats.
  assert.equal(summary.min, tariff(config, -10));
  assert.equal(summary.max, tariff(config, 123));
  assert.equal(viennaDay(NOW), '2026-06-10');
});

test('summarize returns null when no slot covers now, and no next slot at the end', () => {
  assert.equal(summarize(slotsFor([50]), config, NOW), null);
  const last = summarize(slotsFor([50, 60]), config, DAY_START + 1.5 * HOUR);
  assert.equal(last.next, null);
});

test('getSlots fetches once, then serves the cache; a failure falls back to it', async (t) => {
  let calls = 0;
  let fail = false;
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls += 1;
    assert.match(String(url), /^https:\/\/api\.awattar\.at\/v1\/marketdata\?start=\d+&end=\d+$/);
    if (fail) return { ok: false, status: 503 };
    return { ok: true, json: async () => apiBody(slotsFor([10, 20, 30, 40])) };
  });
  const now = DAY_START + 1.5 * HOUR;
  assert.equal((await getSlots({ now })).length, 4);
  await getSlots({ now });
  assert.equal(calls, 1);
  fail = true;
  assert.equal((await getSlots({ now, force: true })).length, 4, 'stale cache is served');
  resetCache();
  await assert.rejects(getSlots({ now }), /HTTP 503/);
});

test('getSlots rejects an unexpected payload', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({}) }));
  await assert.rejects(getSlots({ now: NOW }), /Unexpected/);
  assert.ok(createFakeGladys());
});
