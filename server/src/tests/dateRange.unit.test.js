import { describe, expect, it } from 'vitest';

import { parseDateOnly, rangesOverlap, todayUTC } from '../utils/dateRange.js';

describe('parseDateOnly', () => {
  it('parses a valid date-only string as UTC midnight', () => {
    const date = parseDateOnly('2026-01-05');
    expect(date.toISOString()).toBe('2026-01-05T00:00:00.000Z');
  });

  it.each(['2026-02-30', '2026-13-01', '2026/01/05', '05-01-2026', 'not-a-date', '', null, undefined])(
    'rejects %s',
    (value) => {
      expect(parseDateOnly(value)).toBeNull();
    },
  );
});

describe('todayUTC', () => {
  it('returns UTC midnight, matching the UTC calendar date right now', () => {
    const today = todayUTC();
    expect(today.getUTCHours()).toBe(0);
    expect(today.getUTCMinutes()).toBe(0);
    expect(today.getUTCSeconds()).toBe(0);
    expect(today.toISOString().slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));
  });
});

describe('rangesOverlap', () => {
  const d = (value) => parseDateOnly(value);

  it('treats adjacent half-open ranges as non-overlapping', () => {
    // one booking ends 7 Jan, the next begins 7 Jan: they must not conflict
    expect(rangesOverlap(d('2026-01-05'), d('2026-01-07'), d('2026-01-07'), d('2026-01-09'))).toBe(false);
  });

  it('detects a genuine overlap', () => {
    expect(rangesOverlap(d('2026-01-05'), d('2026-01-10'), d('2026-01-08'), d('2026-01-12'))).toBe(true);
  });

  it('detects one range fully containing another', () => {
    expect(rangesOverlap(d('2026-01-01'), d('2026-01-31'), d('2026-01-10'), d('2026-01-12'))).toBe(true);
  });

  it('treats identical ranges as overlapping', () => {
    expect(rangesOverlap(d('2026-01-05'), d('2026-01-07'), d('2026-01-05'), d('2026-01-07'))).toBe(true);
  });

  it('treats clearly separate ranges as non-overlapping', () => {
    expect(rangesOverlap(d('2026-01-01'), d('2026-01-02'), d('2026-01-10'), d('2026-01-12'))).toBe(false);
  });
});
