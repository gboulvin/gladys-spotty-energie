import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { SPOT_PRICES_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { resetCache } from '../src/spot.js';
import { normalizeConfig } from '../src/config.js';

const gladys = createFakeGladys();
const config = normalizeConfig();
const widget = WIDGETS[SPOT_PRICES_WIDGET];

beforeEach(() => resetCache());

function mockMarket(t) {
  t.mock.method(globalThis, 'fetch', async () => {
    const hour = Math.floor(Date.now() / 3_600_000) * 3_600_000;
    const data = Array.from({ length: 30 }, (_, i) => ({
      start_timestamp: hour + i * 3_600_000,
      end_timestamp: hour + (i + 1) * 3_600_000,
      marketprice: 80 + i,
    }));
    return { ok: true, json: async () => ({ data }) };
  });
}

const getContent = () =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the spot_prices content is rendered exactly as sent', async (t) => {
  mockMarket(t);
  assert.deepEqual(validateWidgetContent(await getContent()), []);
});

test('the live tiles reference features the integration publishes', async (t) => {
  mockMarket(t);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button re-reads the market, publishes states and answers a short toast', async (t) => {
  mockMarket(t);
  const fresh = createFakeGladys();
  const [button] = (await getContent()).components.filter((c) => c.type === 'button');
  const message = await widget.action(fresh, {
    actionKey: button.action.key,
    params: button.action.params,
    settings: {},
    config,
  });
  assert.ok(message.en && message.en.length <= 200);
  assert.equal(fresh.fake.states.length, 5);
  assert.equal(fresh.fake.sceneEvents.length, 0);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'unknown', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
