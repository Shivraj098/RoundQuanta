/**
 * Raw workload assumptions supplied by a user or restored from a shared URL.
 * All data sizes are expressed in decimal bytes, not formatted KB/MB strings.
 */
export interface WorkloadInput {
  readonly dailyActiveUsers: number;
  readonly requestsPerUserPerDay: number;
  readonly dataTransferredPerRequestBytes: number;
  readonly readRatio: number;
  readonly writeRatio: number;
  readonly peakMultiplier?: number;
  readonly cacheHitRate?: number;
  readonly storedBytesPerWrite?: number;
}

/** Workload assumptions after optional values have been resolved to defaults. */
export interface NormalizedWorkloadInput {
  readonly dailyActiveUsers: number;
  readonly requestsPerUserPerDay: number;
  readonly dataTransferredPerRequestBytes: number;
  readonly readRatio: number;
  readonly writeRatio: number;
  readonly peakMultiplier: number;
  readonly cacheHitRate: number;
  readonly storedBytesPerWrite: number;
}

export type WorkloadInputField =
  | 'dailyActiveUsers'
  | 'requestsPerUserPerDay'
  | 'dataTransferredPerRequestBytes'
  | 'readRatio'
  | 'writeRatio'
  | 'peakMultiplier'
  | 'cacheHitRate'
  | 'storedBytesPerWrite'
  | 'workload';

export type WorkloadValidationErrors = Partial<Record<WorkloadInputField, string>>;

/**
 * A successful validation result always contains a fully normalized input.
 * Invalid input is returned as field-addressable errors suitable for a form.
 */
export type WorkloadValidationResult =
  | {
      readonly valid: true;
      readonly data: NormalizedWorkloadInput;
    }
  | {
      readonly valid: false;
      readonly errors: WorkloadValidationErrors;
    };

/** Core traffic, bandwidth, and logical storage estimates. */
export interface WorkloadMetrics {
  readonly dailyRequests: number;
  /**
   * Normalized request-count mix; these fractions are invariant under DAU scaling.
   */
  readonly readRequestFraction: number;
  readonly writeRequestFraction: number;
  readonly averageRps: number;
  readonly averageReadRps: number;
  readonly averageWriteRps: number;
  readonly peakRps: number;
  readonly peakReadRps: number;
  readonly peakWriteRps: number;
  readonly averageBandwidthBytesPerSecond: number;
  readonly peakBandwidthBytesPerSecond: number;
  readonly annualStorageBytes: number;
}

/** Effect of a read-through cache on traffic reaching the origin service. */
export interface CacheImpactMetrics {
  readonly averageCacheServedReadRps: number;
  readonly averageOriginReadRps: number;
  readonly peakCacheServedReadRps: number;
  readonly peakOriginReadRps: number;
  readonly averageOriginRps: number;
  readonly peakOriginRps: number;
  /** Total origin traffic if no reads were served from cache. */
  readonly averageOriginRpsWithoutCache: number;
  readonly peakOriginRpsWithoutCache: number;
  /** Share of the no-cache origin request rate removed by cache-served reads. */
  readonly averageOriginReductionPercent: number;
  readonly peakOriginReductionPercent: number;
}

export type ScaleFactor = 2 | 5 | 10;

/** Side-by-side baseline and scaled workload results. */
export interface ScaleComparison {
  readonly factor: ScaleFactor;
  readonly baselineDailyActiveUsers: number;
  readonly scaledDailyActiveUsers: number;
  readonly baseline: WorkloadMetrics;
  readonly scaled: WorkloadMetrics;
}
