// -----------------------------------------------------------------------------
// Dashboard widget (declared in the manifest `widgets`): the current price, the
// next one, a chart of the known prices and the cheapest upcoming slot.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { getSlots, summarize, TIME_ZONE } from './spot.js';
import { refreshPrices, FEATURE } from './devices/spotPrice.js';

const logger = createLogger({ name: 'widgets' });

export const SPOT_PRICES_WIDGET = 'spot_prices';
const ACTIONS = { REFRESH: 'refresh' };

const LEVELS = {
  negative: {
    color: WIDGET_COLORS.SUCCESS,
    value: { en: 'Negative', fr: 'Négatif', de: 'Negativ', es: 'Negativo' },
  },
  cheap: {
    color: WIDGET_COLORS.SUCCESS,
    value: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
  },
  normal: {
    color: WIDGET_COLORS.NEUTRAL,
    value: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
  },
};

// Built once and reused: an Intl formatter holds native memory the garbage
// collector does not see, so one per call grows the container's memory.
const HHMM_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

// Local time of a slot, e.g. "14:00" (the user's own clock is not known here).
const hhmm = (ms) => HHMM_FORMAT.format(ms);

export const WIDGETS = {
  [SPOT_PRICES_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${SPOT_PRICES_WIDGET}`);
      const ids = gladys.externalIds('spot-price', 'at');
      const summary = summarize(await getSlots(), config);
      if (!summary) {
        throw new Error('No price covers the current time');
      }
      const level = LEVELS[summary.level];
      return {
        // Slots change on the hour: a short TTL keeps the computed rows fresh.
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: {
              en: 'Current price',
              fr: 'Prix actuel',
              de: 'Aktueller Preis',
              es: 'Precio actual',
            },
            icon: 'zap',
            device_feature: ids.feature(FEATURE.CURRENT),
          },
          {
            type: 'value',
            label: {
              en: 'Next price',
              fr: 'Prix suivant',
              de: 'Nächster Preis',
              es: 'Precio siguiente',
            },
            icon: 'clock',
            device_feature: ids.feature(FEATURE.NEXT),
          },
          {
            type: 'chart',
            chart_type: 'stepline',
            title: { en: 'Prices', fr: 'Prix', de: 'Preise', es: 'Precios' },
            unit: '€/kWh',
            now_marker: true,
            series: [
              {
                name: 'EUR/kWh',
                points: summary.slots
                  .filter((slot) => slot.end > Date.now() - 6 * 3_600_000)
                  .slice(0, 290)
                  .map((slot) => ({ t: new Date(slot.start).toISOString(), v: slot.price })),
              },
            ],
          },
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Price level',
                  fr: 'Niveau de prix',
                  de: 'Preisniveau',
                  es: 'Nivel de precio',
                },
                icon: 'trending-down',
                value: level.value,
                color: level.color,
              },
              {
                label: {
                  en: 'Cheapest upcoming',
                  fr: 'Moins cher à venir',
                  de: 'Günstigster kommender',
                  es: 'Más barato próximo',
                },
                icon: 'calendar',
                value: `${hhmm(summary.cheapest.start)} · ${(summary.cheapest.price * 100).toFixed(2)} ct`,
                color: WIDGET_COLORS.INFO,
              },
            ],
          },
          {
            type: 'button',
            label: {
              en: 'Refresh prices',
              fr: 'Actualiser les prix',
              de: 'Preise aktualisieren',
              es: 'Actualizar precios',
            },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${SPOT_PRICES_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshPrices(gladys, config, { force: true, events: false });
        return {
          en: 'Prices refreshed.',
          fr: 'Prix actualisés.',
          de: 'Preise aktualisiert.',
          es: 'Precios actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
