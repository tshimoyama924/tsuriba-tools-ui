import assert from 'node:assert/strict';
import test from 'node:test';
import { formatPrecipitation, formatTemperature, hasDailyForecast } from '../src/weather-display.ts';

const blankDay = { weather: { code: null, text_ja: null }, wind_text: null, wave_text: null, pop: [{ time: '06:00', value: null }] };

test('an all-blank daily row does not suppress a weekly forecast', () => {
  assert.equal(hasDailyForecast(blankDay), false);
  assert.equal(hasDailyForecast({ ...blankDay, weather: { text_ja: '晴れ' } }), true);
});

test('0% is valid and missing precipitation is shown as unknown', () => {
  assert.equal(hasDailyForecast({ ...blankDay, pop: [{ time: '12:00', value: 0 }] }), true);
  assert.deepEqual([null, undefined, NaN, 0, 30].map(formatPrecipitation), ['不明', '不明', '不明', '0%', '30%']);
});

test('render complete and partial temperatures without displaying null', () => {
  assert.equal(formatTemperature(null, null), '不明');
  assert.equal(formatTemperature(0, null), '最低 0℃');
  assert.equal(formatTemperature(null, 12), '最高 12℃');
  assert.equal(formatTemperature(-2, 12), '-2℃ / 12℃');
});
