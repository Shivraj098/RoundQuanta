import { describe, expect, it } from 'vitest';
import {
  formatBandwidth,
  formatBytes,
  formatCompactNumber,
  formatNumber,
} from './formatters';

describe('estimator presentation formatters', () => {
  it('formats finite numeric values without unnecessary decimal places', () => {
    expect(formatNumber(231.481481)).toBe('231.48');
    expect(formatNumber(20)).toBe('20');
  });

  it('preserves useful precision for small non-zero values', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(0.5)).toBe('0.5');
    expect(formatNumber(0.0011574074)).toBe('0.001157');
    expect(formatNumber(0.0000009)).toBe('9E-7');
  });

  it('uses compact notation for large request counts without hiding small values', () => {
    expect(formatCompactNumber(20_000_000)).toBe('20M');
    expect(formatCompactNumber(0.0011574074)).toBe('0.001157');
  });

  it('formats bytes using decimal SI units', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(1_000)).toBe('1 KB');
    expect(formatBytes(1_000_000)).toBe('1 MB');
    expect(formatBytes(730_000_000_000)).toBe('730 GB');
    expect(formatBytes(1_500)).toBe('1.5 KB');
    expect(formatBytes(0.000001)).toBe('0.000001 B');
    expect(formatBytes(1_000_000_000_000_000_000)).toBe('1 EB');
  });

  it('formats throughput as a network bit rate', () => {
    expect(formatBandwidth(0)).toBe('0 bps');
    expect(formatBandwidth(100)).toBe('800 bps');
    expect(formatBandwidth(0.0005)).toBe('0.004 bps');
    expect(formatBandwidth(1_000)).toBe('8 Kbps');
    expect(formatBandwidth(231_481.481)).toBe('1.85 Mbps');
    expect(formatBandwidth(694_444.444)).toBe('5.56 Mbps');
    expect(formatBandwidth(125_000_000)).toBe('1 Gbps');
    expect(formatBandwidth(125_000_000_000)).toBe('1 Tbps');
  });

  it('rejects negative or non-finite presentation values', () => {
    expect(() => formatNumber(Number.NaN)).toThrow(RangeError);
    expect(() => formatCompactNumber(-1)).toThrow(RangeError);
    expect(() => formatBytes(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => formatBandwidth(-10)).toThrow(RangeError);
  });
});
