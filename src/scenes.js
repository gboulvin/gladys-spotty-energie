// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Scene TRIGGERS are fired by
// the device (src/devices/spotPrice.js).
//
// A scene action never fires a scene event (it would loop through a scene).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshPrices } from './devices/spotPrice.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Re-read the market now and return the figures, for the next actions of the
  // scene to gate on (a scene action is never a condition).
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const summary = await refreshPrices(gladys, config, { force: true, events: false });
    return {
      current_price: summary.current.price,
      cheapest_price: summary.cheapest.price,
      cheapest_start: new Date(summary.cheapest.start).toISOString(),
    };
  },
};
