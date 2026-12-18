import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKLOAD_INPUT } from '../constants';
import { calculateWorkload } from '../calculations';
import { calculateCacheImpact } from '../cache';
import { validateWorkloadInput } from '../validation';
import type { NormalizedWorkloadInput, WorkloadMetrics } from '../types';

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

function createMetrics(): WorkloadMetrics {
  return calculateWorkload(createInput());
}

describe('calculateCacheImpact', () => {
  it('calculates average and peak cache offload for a 95% hit rate', () => {
    const result = calculateCacheImpact(createMetrics(), 0.95);

    expect(result.averageCacheServedReadRps).toBeCloseTo(197.9166666667, 9);
    expect(result.averageOriginReadRps).toBeCloseTo(10.4166666667, 9);
    expect(result.peakCacheServedReadRps).toBeCloseTo(593.75, 9);
    expect(result.peakOriginReadRps).toBeCloseTo(31.25, 9);
    expect(result.averageOriginRps).toBeCloseTo(33.5648148148, 9);
    expect(result.peakOriginRps).toBeCloseTo(100.6944444444, 9);
    expect(result.averageOriginRpsWithoutCache).toBeCloseTo(231.4814814815, 9);
    expect(result.peakOriginRpsWithoutCache).toBeCloseTo(694.4444444444, 9);
    expect(result.averageOriginReductionPercent).toBeCloseTo(85.5, 9);
    expect(result.peakOriginReductionPercent).toBeCloseTo(85.5, 9);
  });

  it('sends all reads to the origin when the cache hit rate is zero', () => {
    const workload = createMetrics();
    const result = calculateCacheImpact(workload, 0);

    expect(result.averageCacheServedReadRps).toBe(0);
    expect(result.averageOriginReadRps).toBe(workload.averageReadRps);
    expect(result.peakOriginReadRps).toBe(workload.peakReadRps);
    expect(result.averageOriginRps).toBeCloseTo(result.averageOriginRpsWithoutCache, 9);
    expect(result.averageOriginReductionPercent).toBe(0);
    expect(result.peakOriginReductionPercent).toBe(0);
  });

  it('serves all reads from cache at a 100% hit rate while writes still reach origin', () => {
    const workload = createMetrics();
    const result = calculateCacheImpact(workload, 1);

    expect(result.averageOriginReadRps).toBe(0);
    expect(result.peakOriginReadRps).toBe(0);
    expect(result.averageOriginRps).toBe(workload.averageWriteRps);
    expect(result.peakOriginRps).toBe(workload.peakWriteRps);
  });

  it('reports the total-origin reduction rather than equating it with the read hit rate', () => {
    const result = calculateCacheImpact(createMetrics(), 1);

    expect(result.averageOriginReductionPercent).toBeCloseTo(90, 9);
    expect(result.peakOriginReductionPercent).toBeCloseTo(90, 9);
    expect(result.averageOriginRps).toBeCloseTo(23.1481481481, 9);
  });

  it('returns zero reduction for a zero-traffic workload without dividing by zero', () => {
    const zeroWorkload = calculateWorkload(createInput({ dailyActiveUsers: 0 }));
    const result = calculateCacheImpact(zeroWorkload, 1);

    expect(result.averageOriginRpsWithoutCache).toBe(0);
    expect(result.peakOriginRpsWithoutCache).toBe(0);
    expect(result.averageOriginReductionPercent).toBe(0);
    expect(result.peakOriginReductionPercent).toBe(0);
  });

  it('matches the hit rate as the total-origin reduction for a read-only workload', () => {
    const readOnlyInput = createInput({ readRatio: 1, writeRatio: 0 });
    const result = calculateCacheImpact(calculateWorkload(readOnlyInput), 0.8);

    expect(result.averageOriginReductionPercent).toBeCloseTo(80, 9);
    expect(result.peakOriginReductionPercent).toBeCloseTo(80, 9);
  });

  it('reports no cache reduction for a write-only workload', () => {
    const writeOnlyInput = createInput({ readRatio: 0, writeRatio: 1 });
    const result = calculateCacheImpact(calculateWorkload(writeOnlyInput), 1);

    expect(result.averageCacheServedReadRps).toBe(0);
    expect(result.averageOriginRps).toBe(result.averageOriginRpsWithoutCache);
    expect(result.averageOriginReductionPercent).toBe(0);
  });

  it.each([-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid cache hit rate %s',
    (cacheHitRate) => {
      expect(() => calculateCacheImpact(createMetrics(), cacheHitRate)).toThrow(
        RangeError,
      );
    },
  );

  it('rejects invalid traffic metrics rather than propagating them', () => {
    const invalidMetrics = {
      ...createMetrics(),
      averageReadRps: -1,
    };

    expect(() => calculateCacheImpact(invalidMetrics, 0.5)).toThrow(RangeError);
  });

  it('rejects non-finite origin totals', () => {
    const invalidMetrics = {
      ...createMetrics(),
      averageWriteRps: Number.MAX_VALUE,
      averageReadRps: Number.MAX_VALUE,
    };

    expect(() => calculateCacheImpact(invalidMetrics, 0)).toThrow(RangeError);
  });
});
