import test from 'node:test';
import assert from 'node:assert/strict';
import { lunarCalendarDay, tideCycleForDate } from '../src/tide-cycle.ts';
import { japanDate } from '../src/japan-date.ts';

// Compare a full cycle in January with the officially published date-based convention.
test('covers all five categories and 2026 January boundary, based on NAOJ new moon dates', () => {
  const samples = [
    ['2026-01-01',13,'中潮'], ['2026-01-02',14,'大潮'],
    ['2026-01-10',22,'小潮'], ['2026-01-13',25,'長潮'],
    ['2026-01-14',26,'若潮'], ['2026-01-17',29,'大潮'],
    ['2026-01-18',30,'大潮'], ['2026-01-19',1,'大潮'],
    ['2026-01-20',2,'大潮'], ['2026-01-21',3,'中潮'],
    ['2026-01-25',7,'小潮'], ['2026-01-28',10,'長潮'],
    ['2026-01-29',11,'若潮'],
  ];
  for (const [date, day, type] of samples) {
    assert.equal(lunarCalendarDay(date), day, date);
    assert.equal(tideCycleForDate(date), type, date);
  }
});

test('JST date boundary, 29/30-day month and year crossover', () => {
  assert.equal(tideCycleForDate(japanDate(new Date('2026-12-31T14:59:59Z'))),'小潮');
  assert.equal(tideCycleForDate(japanDate(new Date('2026-12-31T15:00:00Z'))),'小潮');
  assert.equal(lunarCalendarDay('2027-01-07'),30);
  assert.equal(lunarCalendarDay('2027-01-08'),1);
  assert.equal(lunarCalendarDay('2027-03-07'),29);
  assert.equal(lunarCalendarDay('2027-03-08'),1);
  assert.equal(lunarCalendarDay('2027-12-31'),4);
});

test('no guessed label for unsupported and malformed dates', () => {
  for (const date of ['2025-12-31','2028-01-01','2026-02-29','2027-04-31','2027-1-1','2027-01-00','']) {
    assert.equal(tideCycleForDate(date),null,date);
  }
});

test('every valid day in supported years returns a known category', () => {
  const categories = new Set();
  let count = 0;
  for (let date = new Date('2026-01-01T00:00:00Z'); date.getUTCFullYear() <= 2027; date.setUTCDate(date.getUTCDate()+1)) {
    const day = date.toISOString().slice(0,10);
    const label = tideCycleForDate(day);
    assert.ok(label,day);
    categories.add(label);
    count++;
  }
  assert.equal(count,730);
  assert.equal(categories.size,5);
});
