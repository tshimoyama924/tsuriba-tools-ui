import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeTemperature } from '../src/weather-display.ts';

const place = { name: '銚子', code: '45148' };
const current = { area: place, report_datetime: '2026-12-17T17:00:00+09:00', kind: 'short' };
test('shows the high and low with a named location, including 0℃', () => {
  assert.deepEqual(describeTemperature({ ...current, temp_min: -2, temp_max: 0 }),
    { value: '最低 -2℃ / 最高 0℃', point: '銚子' });
  assert.deepEqual(describeTemperature({ ...current, temp_min: null, temp_max: 0 }),
    { value: '最高 0℃', point: '銚子' });
});
test('honors explicit missing and preserves backward compatibility with old API responses', () => {
  const older = { temp_min: 4, temp_max: 9 };
  assert.deepEqual(describeTemperature(null, older, place), { value: '気温の予報なし' });
  assert.deepEqual(describeTemperature(undefined, older, place), { value: '最低 4℃ / 最高 9℃', point: '銚子' });
});
