import { describe, expect, it } from 'vitest';
import { daysFromToday } from './dates';

describe('daysFromToday', () => {
  it('counts calendar days in local time, across month ends', () => {
    expect(daysFromToday(21, new Date(2026, 11, 20, 23, 30))).toBe('2027-01-10');
    expect(daysFromToday(1, new Date(2027, 1, 28))).toBe('2027-03-01');
  });
});
