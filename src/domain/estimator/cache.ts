import type { CacheImpactMetrics, WorkloadMetrics } from './types';

function assertFiniteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, non-negative number.`);
  }
}

/**
 * Estimates how many read requests are served by a cache and how many continue
 * to the origin. Client-facing bandwidth is deliberately not reduced here:
 * cached responses still travel from the cache to the client.
 */
export function calculateCacheImpact(
  workload: WorkloadMetrics,
  cacheHitRate: number,
): CacheImpactMetrics {
  if (!Number.isFinite(cacheHitRate) || cacheHitRate < 0 || cacheHitRate > 1) {
    throw new RangeError('Cache hit rate must be a finite value between 0 and 1.');
  }

  assertFiniteNonNegative(workload.averageReadRps, 'Average read RPS');
  assertFiniteNonNegative(workload.averageWriteRps, 'Average write RPS');
  assertFiniteNonNegative(workload.peakReadRps, 'Peak read RPS');
  assertFiniteNonNegative(workload.peakWriteRps, 'Peak write RPS');

  const averageCacheServedReadRps = workload.averageReadRps * cacheHitRate;
  const averageOriginReadRps = workload.averageReadRps - averageCacheServedReadRps;
  const peakCacheServedReadRps = workload.peakReadRps * cacheHitRate;
  const peakOriginReadRps = workload.peakReadRps - peakCacheServedReadRps;
  const averageOriginRps = averageOriginReadRps + workload.averageWriteRps;
  const peakOriginRps = peakOriginReadRps + workload.peakWriteRps;

  const result: CacheImpactMetrics = {
    averageCacheServedReadRps,
    averageOriginReadRps,
    peakCacheServedReadRps,
    peakOriginReadRps,
    averageOriginRps,
    peakOriginRps,
  };

  if (!Object.values(result).every(Number.isFinite)) {
    throw new RangeError(
      'Cache impact calculation exceeds the supported numeric range.',
    );
  }

  return result;
}
