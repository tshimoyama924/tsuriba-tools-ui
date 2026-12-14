import assert from 'node:assert/strict';
import test from 'node:test';
import { loadTideResults, sharedTideDomain } from '../src/tide-comparison.ts';

const date = '2027-01-01';
const ok = code => Response.json({ station: { station_code: code }, date });

test('fetches both stations for exactly the same date and preserves selection order', async () => {
  const pending = [];
  const task = loadTideResults('', date, 'TK', 'YH', path => new Promise(resolve => {
    const p = new URL(path, 'https://example.test').searchParams;
    assert.equal(p.get('date'), date);
    pending.push({ code: p.get('station_code'), resolve });
  }));
  assert.deepEqual(pending.map(row => row.code), ['TK', 'YH']);
  for (const { code, resolve } of pending.reverse()) resolve(ok(code));
  const result = await task;
  assert.equal(result.date, date);
  assert.deepEqual(result.stations.map(row => row.data.station.station_code), ['TK', 'YH']);
});

test('returns the available station when the other station has no forecast', async () => {
  const result = await loadTideResults('', date, 'TK', 'YH', path =>
    Promise.resolve(path.includes('TK') ? ok('TK') : new Response('', { status: 404 })));
  assert.ok(result.stations[0].data);
  assert.equal(result.stations[1].data, null);
  assert.match(result.stations[1].error, /見つかりません/);
});

test('keeps single-station search and does not request duplicate stations', async () => {
  for (const other of ['', 'TK']) {
    let count = 0;
    const result = await loadTideResults('', date, 'TK', other, async () => { count++; return ok('TK'); });
    assert.equal(count, 1);
    assert.equal(result.stations.length, 1);
  }
});

test('does not label the response as a different station or date', async () => {
  for (const response of [ok('YH'), Response.json({ station: { station_code: 'TK' }, date: '2027-01-02' })]) {
    const result = await loadTideResults('', date, 'TK', '', async () => response);
    assert.equal(result.stations[0].data, null);
  }
});

test('shared scales include both hourly values and exact high/low events', () => {
  const t = (hourly_cm, highs, lows) => ({ hourly_cm, high: highs.map(height_cm => ({ height_cm })), low: lows.map(height_cm => ({ height_cm })) });
  assert.deepEqual(sharedTideDomain([t([null, 80, 120], [163], []), t([90, 0], [], [-3])]), [-20, 180]);
  assert.equal(sharedTideDomain([t([null], [], [])]), undefined);
  assert.deepEqual(sharedTideDomain([t([0], [], [])]), [0, 20]);
});
