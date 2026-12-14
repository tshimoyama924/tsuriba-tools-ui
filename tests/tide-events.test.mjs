import assert from 'node:assert/strict';
import test from 'node:test';
import { tideEvents } from '../src/tide-events.ts';

// 気象庁の東京（TK）潮位表、2026-12-31 / 2027-01-01。
test('keeps the reported 23:01 peak within the full day', () => {
  const [event] = tideEvents({ high: [{ time: '23:01', height_cm: 127 }], low: [] });
  assert.deepEqual(event, { type: '満潮', time: '23:01', height: 127, x: 23 + 1 / 60 });
  assert.ok(event.x > 23 && event.x < 24);
});

test('uses official event heights and keeps a single recorded high', () => {
  const events = tideEvents({
    high: [{ time: '10:34', height_cm: 163 }],
    low: [{ time: '18:30', height_cm: 69 }, { time: '04:21', height_cm: 95 }],
  });
  assert.deepEqual(events.map(({ type, time, height }) => [type, time, height]), [
    ['干潮', '04:21', 95],
    ['満潮', '10:34', 163],
    ['干潮', '18:30', 69],
  ]);
});

test('skips malformed times rather than fabricating a midnight event', () => {
  assert.deepEqual(tideEvents({ high: [{ time: '99:99', height_cm: 163 }], low: [] }), []);
});
