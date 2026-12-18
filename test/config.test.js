import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and rejects garbage', () => {
  const config = normalizeConfig({ markup: '1.5', vat: '10', cheap_threshold: 'abc' });
  assert.equal(config.markup, 1.5);
  assert.equal(config.vat, 10);
  assert.equal(config.cheap_threshold, DEFAULT_CONFIG.cheap_threshold);
});
