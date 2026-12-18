// -----------------------------------------------------------------------------
// Device registry. Each device type lives in its own file and exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config)
//   - onPoll(gladys, config)  (optional): periodic read
//   - sceneTriggers           (optional): keys of the manifest `scene_triggers`
//     the device fires with `gladys.publishSceneEvent`
// Every feature carries `name`, `min`, `max`, `read_only` and `has_feedback`.
// -----------------------------------------------------------------------------

import { spotPrice } from './spotPrice.js';

export const DEVICE_BLUEPRINTS = [spotPrice];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Build the discovery payload for Gladys (all devices). */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}
