import assert from 'node:assert/strict';
import test from 'node:test';
import { japanDate } from '../src/japan-date.ts';

test('changes date at midnight in Japan, not midnight UTC', () => {
  assert.equal(japanDate(new Date('2026-12-12T14:59:59Z')), '2026-12-12');
  assert.equal(japanDate(new Date('2026-12-12T15:00:00Z')), '2026-12-13');
});

test('tomorrow works across the end of the year and leap day', () => {
  assert.equal(japanDate(new Date('2026-12-31T10:00:00Z'), 1), '2027-01-01');
  assert.equal(japanDate(new Date('2028-02-28T10:00:00Z'), 1), '2028-02-29');
});
