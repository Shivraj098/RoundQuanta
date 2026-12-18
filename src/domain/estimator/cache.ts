import type { CacheImpactMetrics, WorkloadMetrics } from './types';

function assertFiniteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, non-negative number.`);
  }
}

/**
 * Estimates cache-served reads, remaining origin traffic, and the total-origin
 * reduction relative to a no-cache baseline. Client-facing bandwidth is deliberately
 * not reduced here: cached responses still travel from the cache to the client.
 */
export function calculateCacheImpact(
  workload: WorkloadMetrics,
  cacheHitRate: number,
): CacheImpactMetrics {
  if (!Number.isFinite(cacheHitRate) || cacheHitRate < 0 || cacheHitRate > 1) {
    throw new RangeError('Cache hit rate must be a finite value between 0 and 1.');
  }

  assertFiniteNonNegative(workload.averageRps, 'Average RPS');
  assertFiniteNonNegative(workload.averageReadRps, 'Average read RPS');
  assertFiniteNonNegative(workload.averageWriteRps, 'Average write RPS');
  assertFiniteNonNegative(workload.peakRps, 'Peak RPS');
  assertFiniteNonNegative(workload.peakReadRps, 'Peak read RPS');
  assertFiniteNonNegative(workload.peakWriteRps, 'Peak write RPS');

  const averageCacheServedReadRps = workload.averageReadRps * cacheHitRate;
  const averageOriginReadRps = workload.averageReadRps - averageCacheServedReadRps;
  const peakCacheServedReadRps = workload.peakReadRps * cacheHitRate;
  const peakOriginReadRps = workload.peakReadRps - peakCacheServedReadRps;
  const averageOriginRps = averageOriginReadRps + workload.averageWriteRps;
  const peakOriginRps = peakOriginReadRps + workload.peakWriteRps;
  const averageOriginRpsWithoutCache = workload.averageRps;
  const peakOriginRpsWithoutCache = workload.peakRps;
  // Calculate the reduction from the traffic explicitly offloaded by the cache.
  // This is algebraically equivalent to (baseline - after) / baseline, but avoids
  // subtracting nearly equal floating-point totals when the hit rate is zero or tiny.
  const averageOriginReductionPercent =
    averageOriginRpsWithoutCache === 0
      ? 0
      : (averageCacheServedReadRps / averageOriginRpsWithoutCache) * 100;
  const peakOriginReductionPercent =
    peakOriginRpsWithoutCache === 0
      ? 0
      : (peakCacheServedReadRps / peakOriginRpsWithoutCache) * 100;

  const result: CacheImpactMetrics = {
    averageCacheServedReadRps,
    averageOriginReadRps,
    peakCacheServedReadRps,
    peakOriginReadRps,
    averageOriginRps,
    peakOriginRps,
    averageOriginRpsWithoutCache,
    peakOriginRpsWithoutCache,
    averageOriginReductionPercent,
    peakOriginReductionPercent,
  };

  if (!Object.values(result).every(Number.isFinite)) {
    throw new RangeError(
      'Cache impact calculation exceeds the supported numeric range.',
    );
  }

  return result;
}
