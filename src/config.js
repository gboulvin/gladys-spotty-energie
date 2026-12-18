// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema`
// of `gladys-assistant-integration.json`. This module provides the defaults and
// normalizes the received object, so the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Supplier supplement added to the market price, in ct/kWh, before VAT.
  markup: 0,
  // Value added tax in Austria, in percent.
  vat: 20,
  // A price at or under this value (ct/kWh, VAT included) counts as cheap.
  cheap_threshold: 10,
};

const toNumber = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    // Config may arrive as strings from a form.
    markup: toNumber(raw.markup, DEFAULT_CONFIG.markup),
    vat: toNumber(raw.vat, DEFAULT_CONFIG.vat),
    cheap_threshold: toNumber(raw.cheap_threshold, DEFAULT_CONFIG.cheap_threshold),
  };
}
