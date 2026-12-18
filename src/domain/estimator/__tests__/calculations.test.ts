import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKLOAD_INPUT } from '../constants';
import { calculateWorkload } from '../calculations';
import { validateWorkloadInput } from '../validation';
import type { NormalizedWorkloadInput } from '../types';

function createInput(
  overrides: Partial<NormalizedWorkloadInput> = {},
): NormalizedWorkloadInput {
  const result = validateWorkloadInput({
    ...DEFAULT_WORKLOAD_INPUT,
    ...overrides,
  });

  if (!result.valid) {
    throw new Error(`Invalid test workload: ${JSON.stringify(result.errors)}`);
  }

  return result.data;
}

describe('calculateWorkload', () => {
  it('calculates the reference workload with decimal units and explicit assumptions', () => {
    const metrics = calculateWorkload(createInput({ cacheHitRate: 0.95 }));

    expect(metrics.dailyRequests).toBe(20_000_000);
    expect(metrics.readRequestFraction).toBeCloseTo(0.9, 12);
    expect(metrics.writeRequestFraction).toBeCloseTo(0.1, 12);
    expect(metrics.averageRps).toBeCloseTo(231.4814814815, 9);
    expect(metrics.averageReadRps).toBeCloseTo(208.3333333333, 9);
    expect(metrics.averageWriteRps).toBeCloseTo(23.1481481481, 9);
    expect(metrics.peakRps).toBeCloseTo(694.4444444444, 9);
    expect(metrics.peakReadRps).toBeCloseTo(625, 9);
    expect(metrics.peakWriteRps).toBeCloseTo(69.4444444444, 9);
    expect(metrics.averageBandwidthBytesPerSecond).toBeCloseTo(231_481.4814814815, 6);
    expect(metrics.peakBandwidthBytesPerSecond).toBeCloseTo(694_444.4444444444, 6);
    expect(metrics.annualStorageBytes).toBeCloseTo(730_000_000_000, 2);
  });

  it('supports a read-only workload', () => {
    const metrics = calculateWorkload(
      createInput({
        dailyActiveUsers: 1_000,
        requestsPerUserPerDay: 2,
        readRatio: 1,
        writeRatio: 0,
      }),
    );

    expect(metrics.readRequestFraction).toBe(1);
    expect(metrics.writeRequestFraction).toBe(0);
    expect(metrics.averageReadRps).toBe(metrics.averageRps);
    expect(metrics.averageWriteRps).toBe(0);
    expect(metrics.annualStorageBytes).toBe(0);
  });

  it('supports a write-only workload', () => {
    const metrics = calculateWorkload(
      createInput({
        dailyActiveUsers: 1_000,
        requestsPerUserPerDay: 2,
        readRatio: 0,
        writeRatio: 1,
        storedBytesPerWrite: 500,
      }),
    );

    expect(metrics.readRequestFraction).toBe(0);
    expect(metrics.writeRequestFraction).toBe(1);
    expect(metrics.averageReadRps).toBe(0);
    expect(metrics.averageWriteRps).toBe(metrics.averageRps);
    expect(metrics.annualStorageBytes).toBe(365_000_000);
  });

  it('returns zero traffic while preserving the configured mix for a zero-DAU workload', () => {
    const metrics = calculateWorkload(createInput({ dailyActiveUsers: 0 }));

    expect(metrics.dailyRequests).toBe(0);
    expect(metrics.averageRps).toBe(0);
    expect(metrics.averageReadRps).toBe(0);
    expect(metrics.averageWriteRps).toBe(0);
    expect(metrics.peakRps).toBe(0);
    expect(metrics.averageBandwidthBytesPerSecond).toBe(0);
    expect(metrics.annualStorageBytes).toBe(0);
    expect(metrics.readRequestFraction).toBeCloseTo(0.9, 12);
    expect(metrics.writeRequestFraction).toBeCloseTo(0.1, 12);
  });

  it('uses a peak multiplier of one without changing average traffic', () => {
    const metrics = calculateWorkload(createInput({ peakMultiplier: 1 }));

    expect(metrics.peakRps).toBe(metrics.averageRps);
    expect(metrics.peakReadRps).toBe(metrics.averageReadRps);
    expect(metrics.peakWriteRps).toBe(metrics.averageWriteRps);
    expect(metrics.peakBandwidthBytesPerSecond).toBe(
      metrics.averageBandwidthBytesPerSecond,
    );
  });

  it('supports independently overriding stored bytes per write', () => {
    const defaultStorage = calculateWorkload(createInput());
    const overriddenStorage = calculateWorkload(
      createInput({ storedBytesPerWrite: 250 }),
    );

    expect(overriddenStorage.averageBandwidthBytesPerSecond).toBe(
      defaultStorage.averageBandwidthBytesPerSecond,
    );
    expect(overriddenStorage.annualStorageBytes).toBe(
      defaultStorage.annualStorageBytes / 4,
    );
  });

  it('normalizes equal ratio weights into a 50/50 request mix', () => {
    const metrics = calculateWorkload(createInput({ readRatio: 1, writeRatio: 1 }));

    expect(metrics.readRequestFraction).toBe(0.5);
    expect(metrics.writeRequestFraction).toBe(0.5);
    expect(metrics.readRequestFraction + metrics.writeRequestFraction).toBe(1);
    expect(metrics.averageReadRps).toBeCloseTo(metrics.averageRps / 2, 10);
    expect(metrics.averageWriteRps).toBeCloseTo(metrics.averageRps / 2, 10);
  });

  it('normalizes very large ratio weights without overflowing their sum', () => {
    const metrics = calculateWorkload(
      createInput({ readRatio: 1e308, writeRatio: 1e308 }),
    );

    expect(metrics.readRequestFraction).toBe(0.5);
    expect(metrics.writeRequestFraction).toBe(0.5);
    expect(metrics.averageReadRps).toBeCloseTo(metrics.averageRps / 2, 10);
    expect(metrics.averageWriteRps).toBeCloseTo(metrics.averageRps / 2, 10);
  });

  it('rejects derived request counts that overflow the numeric range', () => {
    const input = createInput({
      dailyActiveUsers: Number.MAX_SAFE_INTEGER,
      requestsPerUserPerDay: Number.MAX_VALUE,
      dataTransferredPerRequestBytes: 0,
      storedBytesPerWrite: 0,
    });

    expect(() => calculateWorkload(input)).toThrow(RangeError);
  });

  it('preserves finite byte throughput when its bit-rate equivalent overflows', () => {
    const input = createInput({
      dailyActiveUsers: 1,
      requestsPerUserPerDay: 86_400,
      dataTransferredPerRequestBytes: Number.MAX_VALUE,
      readRatio: 1,
      writeRatio: 0,
      peakMultiplier: 1,
      storedBytesPerWrite: 0,
    });

    expect(calculateWorkload(input).averageBandwidthBytesPerSecond).toBe(
      Number.MAX_VALUE,
    );
  });

  it('rejects annual storage calculations that overflow', () => {
    const input = createInput({
      dailyActiveUsers: 1,
      requestsPerUserPerDay: 1,
      dataTransferredPerRequestBytes: 0,
      readRatio: 0,
      writeRatio: 1,
      peakMultiplier: 1,
      storedBytesPerWrite: Number.MAX_VALUE,
    });

    expect(() => calculateWorkload(input)).toThrow(RangeError);
  });

  it('rejects peak traffic that exceeds the numeric range', () => {
    const input = createInput({
      dailyActiveUsers: 1,
      requestsPerUserPerDay: Number.MAX_VALUE,
      dataTransferredPerRequestBytes: 0,
      readRatio: 1,
      writeRatio: 0,
      peakMultiplier: Number.MAX_VALUE,
      storedBytesPerWrite: 0,
    });

    expect(() => calculateWorkload(input)).toThrow(RangeError);
  });

  it('rejects invalid runtime input instead of returning misleading metrics', () => {
    expect(() =>
      calculateWorkload({
        ...DEFAULT_WORKLOAD_INPUT,
        readRatio: 0,
        writeRatio: 0,
      }),
    ).toThrow(TypeError);
  });
});
