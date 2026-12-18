import { describe, expect, it } from 'vitest';
import {
  bytesPerSecondToBitsPerSecond,
  bytesPerSecondToKilobitsPerSecond,
  bytesPerSecondToMegabitsPerSecond,
  bytesToGigabytes,
  bytesToKilobytes,
  bytesToMegabytes,
  gigabytesToBytes,
  kilobytesToBytes,
  megabytesToBytes,
} from '../units';

describe('decimal byte conversions', () => {
  it('converts decimal kilobytes, megabytes, and gigabytes to bytes', () => {
    expect(kilobytesToBytes(1)).toBe(1_000);
    expect(megabytesToBytes(1)).toBe(1_000_000);
    expect(gigabytesToBytes(1)).toBe(1_000_000_000);
  });

  it('converts bytes to decimal kilobytes, megabytes, and gigabytes', () => {
    expect(bytesToKilobytes(1_000)).toBe(1);
    expect(bytesToMegabytes(1_000_000)).toBe(1);
    expect(bytesToGigabytes(1_000_000_000)).toBe(1);
  });

  it('preserves fractional values for small quantities', () => {
    expect(bytesToKilobytes(500)).toBe(0.5);
    expect(kilobytesToBytes(0.25)).toBe(250);
  });

  it.each([-1, Number.NaN, Infinity])('rejects invalid input values: %s', (value) => {
    expect(() => kilobytesToBytes(value)).toThrow(RangeError);
    expect(() => megabytesToBytes(value)).toThrow(RangeError);
    expect(() => gigabytesToBytes(value)).toThrow(RangeError);
    expect(() => bytesToKilobytes(value)).toThrow(RangeError);
    expect(() => bytesToMegabytes(value)).toThrow(RangeError);
    expect(() => bytesToGigabytes(value)).toThrow(RangeError);
  });

  it('rejects a conversion whose result would overflow', () => {
    expect(() => gigabytesToBytes(Number.MAX_VALUE)).toThrow(RangeError);
  });
});

describe('network throughput conversions', () => {
  it('converts bytes per second to bits per second', () => {
    expect(bytesPerSecondToBitsPerSecond(1_000)).toBe(8_000);
  });

  it('converts bytes per second to decimal kilobits and megabits per second', () => {
    expect(bytesPerSecondToKilobitsPerSecond(125_000)).toBe(1_000);
    expect(bytesPerSecondToMegabitsPerSecond(231_481.4814814815)).toBeCloseTo(
      1.8518518519,
      9,
    );
  });

  it.each([-1, Number.NaN, Infinity])(
    'rejects invalid throughput values: %s',
    (value) => {
      expect(() => bytesPerSecondToBitsPerSecond(value)).toThrow(RangeError);
      expect(() => bytesPerSecondToKilobitsPerSecond(value)).toThrow(RangeError);
      expect(() => bytesPerSecondToMegabitsPerSecond(value)).toThrow(RangeError);
    },
  );

  it('converts large finite byte rates to Mbps without an overflowing intermediate', () => {
    expect(bytesPerSecondToMegabitsPerSecond(Number.MAX_VALUE)).toBeCloseTo(
      Number.MAX_VALUE / 125_000,
      15,
    );
  });

  it('rejects a bit-rate conversion whose result would overflow', () => {
    expect(() => bytesPerSecondToBitsPerSecond(Number.MAX_VALUE)).toThrow(RangeError);
  });
});
