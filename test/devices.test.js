import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  CHEAP_PRICE_TRIGGER,
  NEGATIVE_PRICE_TRIGGER,
  refreshPrices,
  resetLevel,
} from '../src/devices/spotPrice.js';
import { resetCache } from '../src/spot.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig();
const gladys = createFakeGladys();

// Serve hourly slots around the real clock, the first one being the current
// hour, with the given market prices (EUR/MWh).
function mockMarket(t, ref) {
  let prices = ref.prices;
  t.mock.method(globalThis, 'fetch', async () => {
    const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
    const data = prices().map((marketprice, i) => ({
      start_timestamp: hour + i * 3_600_000,
      end_timestamp: hour + (i + 1) * 3_600_000,
      marketprice,
    }));
    return { ok: true, json: async () => ({ data }) };
  });
}

beforeEach(() => {
  resetCache();
  resetLevel();
});

test('the discovery payload is accepted by Gladys and carries the mandatory columns', async () => {
  const fresh = createFakeGladys();
  const devices = buildDiscoveredDevices(fresh, config);
  await fresh.publishDiscoveredDevices(devices);
  assert.equal(fresh.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const device of devices) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id} lacks ${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('findBlueprintByDevice routes a device to its blueprint', () => {
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device), DEVICE_BLUEPRINTS[0]);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('a poll publishes the five prices, skipping the next one when unknown', async (t) => {
  mockMarket(t, { prices: () => [100] });
  const fresh = createFakeGladys();
  await refreshPrices(fresh, config);
  assert.equal(fresh.fake.states.length, 4);
  mockMarket(t, { prices: () => [100, 200] });
  resetCache();
  await refreshPrices(fresh, config);
  assert.equal(fresh.fake.states.length, 9);
});

test('entering a cheap then a negative hour fires the triggers once, declared data only', async (t) => {
  const market = { current: 500 };
  mockMarket(t, { prices: () => [market.current, 500] });
  const fresh = createFakeGladys();
  await refreshPrices(fresh, config); // first observation: no event
  assert.equal(fresh.fake.sceneEvents.length, 0);

  market.current = 20;
  await refreshPrices(fresh, config, { force: true });
  await refreshPrices(fresh, config, { force: true }); // same level: no new event
  assert.deepEqual(
    fresh.fake.sceneEvents.map((e) => e.key),
    [CHEAP_PRICE_TRIGGER],
  );

  market.current = -20;
  await refreshPrices(fresh, config, { force: true });
  assert.deepEqual(
    fresh.fake.sceneEvents.map((e) => e.key),
    [CHEAP_PRICE_TRIGGER, NEGATIVE_PRICE_TRIGGER],
  );

  const trigger = manifest.scene_triggers.find((entry) => entry.key === NEGATIVE_PRICE_TRIGGER);
  const declared = [...trigger.fields, ...trigger.variables].map((entry) => entry.key);
  for (const [key, value] of Object.entries(fresh.fake.sceneEvents.at(-1).data)) {
    assert.ok(declared.includes(key), `data.${key} is not declared`);
    assert.notEqual(typeof value, 'object');
  }
  assert.equal(
    fresh.fake.sceneEvents.at(-1).data.device,
    buildDiscoveredDevices(fresh, config)[0].external_id,
  );
});

test('events: false never fires a scene event', async (t) => {
  const market = { current: 500 };
  mockMarket(t, { prices: () => [market.current, 500] });
  const fresh = createFakeGladys();
  await refreshPrices(fresh, config);
  market.current = -20;
  await refreshPrices(fresh, config, { force: true, events: false });
  assert.equal(fresh.fake.sceneEvents.length, 0);
});
