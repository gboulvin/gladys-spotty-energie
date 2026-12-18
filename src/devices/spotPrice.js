// -----------------------------------------------------------------------------
// Device type: SPOT PRICE
// One virtual device for the Austrian market area. Its sensors are refreshed by
// polling; entering the "cheap" or "negative" price zone fires a scene trigger.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { getSlots, summarize } from '../spot.js';

const DEVICE_TYPE = 'spot-price';
const logger = createLogger({ name: DEVICE_TYPE });

// The market area is the stable identity of the device (never a label).
const PLATFORM_DEVICE_ID = 'at';

// Feature keys: Gladys keys history and dashboards on them, never rename.
export const FEATURE = {
  CURRENT: 'current',
  NEXT: 'next',
  MIN_TODAY: 'min-today',
  MAX_TODAY: 'max-today',
  AVG_TODAY: 'avg-today',
};

// Scene trigger keys, as declared in the manifest `scene_triggers` field.
export const CHEAP_PRICE_TRIGGER = 'cheap_price_started';
export const NEGATIVE_PRICE_TRIGGER = 'negative_price_started';

const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  unit: DEVICE_FEATURE_UNITS.EURO,
  min: -5,
  max: 5,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

// Level seen at the previous poll; undefined until the first observation, so
// that starting the container inside a cheap hour is not a "start".
let lastLevel;

export function resetLevel() {
  lastLevel = undefined;
}

export const spotPrice = {
  key: DEVICE_TYPE,

  sceneTriggers: [CHEAP_PRICE_TRIGGER, NEGATIVE_PRICE_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Spot price Austria (EUR/kWh)',
      external_id: ids.device,
      // Gladys polls once a minute: the current price follows the slot change.
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.CURRENT, 'Current price'),
        priceFeature(ids, FEATURE.NEXT, 'Next price'),
        priceFeature(ids, FEATURE.MIN_TODAY, 'Lowest price today'),
        priceFeature(ids, FEATURE.MAX_TODAY, 'Highest price today'),
        priceFeature(ids, FEATURE.AVG_TODAY, 'Average price today'),
      ],
    };
  },

  async onPoll(gladys, config) {
    await refreshPrices(gladys, config);
  },
};

/**
 * Read the prices, publish the states and (unless `events` is false) fire the
 * scene triggers on a level change.
 *
 * A scene action must never fire events (a scene bound to them would loop
 * through the integration): it calls this with `events: false`.
 */
export async function refreshPrices(gladys, config, { force = false, events = true } = {}) {
  const slots = await getSlots({ force });
  const summary = summarize(slots, config);
  if (!summary) {
    throw new Error('No price covers the current time');
  }
  const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
  const states = [
    [FEATURE.CURRENT, summary.current.price],
    [FEATURE.NEXT, summary.next?.price],
    [FEATURE.MIN_TODAY, summary.min],
    [FEATURE.MAX_TODAY, summary.max],
    [FEATURE.AVG_TODAY, summary.avg],
  ]
    // The slot after the last known one is not published yet (before ~2 pm).
    .filter(([, state]) => state !== undefined)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  await gladys.publishStates(states);
  logger.info(`Current price ${summary.current.price} EUR/kWh (${summary.level})`);

  if (events) {
    await fireTransitions(gladys, ids, summary);
  }
  return summary;
}

async function fireTransitions(gladys, ids, summary) {
  const previous = lastLevel;
  lastLevel = summary.level;
  if (previous === undefined || previous === summary.level) {
    return;
  }
  const data = {
    device: ids.device,
    price: summary.current.price,
    start: new Date(summary.current.start).toISOString(),
    level: summary.level,
  };
  if (summary.level !== 'normal' && previous === 'normal') {
    await gladys.publishSceneEvent(CHEAP_PRICE_TRIGGER, data);
  }
  if (summary.level === 'negative') {
    await gladys.publishSceneEvent(NEGATIVE_PRICE_TRIGGER, data);
  }
}
