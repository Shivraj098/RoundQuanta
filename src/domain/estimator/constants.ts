import type { NormalizedWorkloadInput, ScaleFactor } from './types';

export const SECONDS_PER_DAY = 86_400;
export const DAYS_PER_YEAR = 365;
export const BITS_PER_BYTE = 8;

/** Decimal SI units are used consistently throughout the estimator. */
export const BYTES_PER_KILOBYTE = 1_000;
export const BYTES_PER_MEGABYTE = 1_000_000;
export const BYTES_PER_GIGABYTE = 1_000_000_000;

export const DEFAULT_PEAK_MULTIPLIER = 3;
export const DEFAULT_CACHE_HIT_RATE = 0;

export const SUPPORTED_SCALE_FACTORS = Object.freeze([
  2, 5, 10,
] as const satisfies readonly ScaleFactor[]);

/**
 * The starter workload is illustrative, not a claim about a real production system.
 * Optional assumptions are explicit so the calculation engine remains deterministic.
 */
export const DEFAULT_WORKLOAD_INPUT: NormalizedWorkloadInput = Object.freeze({
  dailyActiveUsers: 1_000_000,
  requestsPerUserPerDay: 20,
  dataTransferredPerRequestBytes: BYTES_PER_KILOBYTE,
  readRatio: 9,
  writeRatio: 1,
  peakMultiplier: DEFAULT_PEAK_MULTIPLIER,
  cacheHitRate: DEFAULT_CACHE_HIT_RATE,
  storedBytesPerWrite: BYTES_PER_KILOBYTE,
});
