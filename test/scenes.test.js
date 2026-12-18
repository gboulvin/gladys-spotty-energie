import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetCache } from '../src/spot.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

beforeEach(() => resetCache());

test('refresh_prices returns the declared outputs and fires no scene event', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
    const data = [200, 50, 90].map((marketprice, i) => ({
      start_timestamp: hour + i * 3_600_000,
      end_timestamp: hour + (i + 1) * 3_600_000,
      marketprice,
    }));
    return { ok: true, json: async () => ({ data }) };
  });
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_prices(gladys, {
    fields: {},
    config: normalizeConfig(),
  });
  assert.equal(outputs.current_price, 0.24);
  assert.equal(outputs.cheapest_price, 0.06);
  assert.ok(Number.isFinite(Date.parse(outputs.cheapest_start)));
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh_prices')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal(gladys.fake.states.length, 5);
});

test('refresh_prices fails when the market is unreachable', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 500 }));
  await assert.rejects(
    SCENE_ACTIONS.refresh_prices(createFakeGladys(), { fields: {}, config: normalizeConfig() }),
    /HTTP 500/,
  );
});
