import type {
  CacheImpactMetrics,
  NormalizedWorkloadInput,
  ScaleComparison,
  WorkloadMetrics,
} from '../../../domain/estimator';
import {
  formatBandwidth,
  formatBytes,
  formatCompactNumber,
  formatNumber,
} from '../presentation/formatters';

const percentFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

export interface WorkloadSummaryData {
  readonly input: NormalizedWorkloadInput;
  readonly metrics: WorkloadMetrics;
  readonly cacheImpact: CacheImpactMetrics;
  readonly scaleComparison?: ScaleComparison;
  readonly shareUrl?: string;
}

/**
 * Produces a portable, plain-text estimate that can be pasted into a discussion
 * or document. Values come from the same validated evaluation used by the UI.
 */
export function createWorkloadSummary(data: WorkloadSummaryData): string {
  const { input, metrics, cacheImpact, scaleComparison, shareUrl } = data;
  const readPercent = percentFormatter.format(metrics.readRequestFraction * 100);
  const writePercent = percentFormatter.format(metrics.writeRequestFraction * 100);
  const cacheHitPercent = percentFormatter.format(input.cacheHitRate * 100);
  const averageReduction = percentFormatter.format(
    cacheImpact.averageOriginReductionPercent,
  );
  const peakReduction = percentFormatter.format(cacheImpact.peakOriginReductionPercent);

  const lines = [
    'ROUNDQUANTA | SYSTEM DESIGN WORKLOAD ESTIMATE',
    '',
    'WORKLOAD ASSUMPTIONS',
    `Daily active users: ${formatCompactNumber(input.dailyActiveUsers)}`,
    `Requests per user per day: ${formatNumber(input.requestsPerUserPerDay)}`,
    `Average transferred payload per request: ${formatBytes(input.dataTransferredPerRequestBytes)}`,
    `Read/write request mix: ${readPercent}% reads / ${writePercent}% writes`,
    `Peak multiplier: ${formatNumber(input.peakMultiplier)}×`,
    `Cache hit rate assumption: ${cacheHitPercent}%`,
    `Stored data per write: ${formatBytes(input.storedBytesPerWrite)}`,
    '',
    'TRAFFIC, BANDWIDTH & STORAGE',
    `Daily requests: ${formatCompactNumber(metrics.dailyRequests)}`,
    `Average throughput: ${formatNumber(metrics.averageRps)} RPS`,
    `  Average reads: ${formatNumber(metrics.averageReadRps)} RPS`,
    `  Average writes: ${formatNumber(metrics.averageWriteRps)} RPS`,
    `Peak throughput: ${formatNumber(metrics.peakRps)} RPS`,
    `Average client-facing payload bandwidth: ${formatBandwidth(metrics.averageBandwidthBytesPerSecond)}`,
    `Peak client-facing payload bandwidth: ${formatBandwidth(metrics.peakBandwidthBytesPerSecond)}`,
    `Annual logical storage growth: ${formatBytes(metrics.annualStorageBytes)}`,
    '',
    'CACHE IMPACT ON ORIGIN TRAFFIC',
    `Average cache-served reads: ${formatNumber(cacheImpact.averageCacheServedReadRps)} RPS`,
    `Average origin reads: ${formatNumber(cacheImpact.averageOriginReadRps)} RPS`,
    `Average total origin traffic without cache: ${formatNumber(cacheImpact.averageOriginRpsWithoutCache)} RPS`,
    `Average total origin traffic with cache: ${formatNumber(cacheImpact.averageOriginRps)} RPS`,
    `Average total-origin traffic reduction: ${averageReduction}%`,
    `Peak total origin traffic without cache: ${formatNumber(cacheImpact.peakOriginRpsWithoutCache)} RPS`,
    `Peak total origin traffic with cache: ${formatNumber(cacheImpact.peakOriginRps)} RPS`,
    `Peak total-origin traffic reduction: ${peakReduction}%`,
  ];

  if (scaleComparison) {
    lines.push(
      '',
      `AUDIENCE GROWTH SCENARIO (${scaleComparison.factor}×)`,
      `Baseline DAU: ${formatCompactNumber(scaleComparison.baselineDailyActiveUsers)}`,
      `Scenario DAU: ${formatCompactNumber(scaleComparison.scaledDailyActiveUsers)}`,
      `Scenario average throughput: ${formatNumber(scaleComparison.scaled.averageRps)} RPS`,
      `Scenario peak throughput: ${formatNumber(scaleComparison.scaled.peakRps)} RPS`,
      `Scenario annual logical storage growth: ${formatBytes(scaleComparison.scaled.annualStorageBytes)}`,
      `Scenario average client-facing bandwidth: ${formatBandwidth(scaleComparison.scaled.averageBandwidthBytesPerSecond)}`,
    );
  }

  lines.push(
    '',
    'MODEL NOTES',
    'Peak traffic applies the selected multiplier to the 24-hour average and keeps the same read/write mix.',
    'Bandwidth uses one average transferred payload size for every request; cached responses still travel to the client.',
    'Annual storage is gross logical write growth over 365 days under an append-only assumption.',
    'The cache hit rate applies to eligible reads only; all writes continue to reach the origin.',
    'The estimate does not model latency, concurrency, cache capacity, database overhead, replication, backups, updates, deletes, or retention.',
    '',
    'Generated with RoundQuanta, an independent system-design learning utility.',
    'SystemRound estimation lesson: https://thesystemround.com/learn/quick-reference/estimation',
  );

  if (shareUrl) {
    lines.push('', 'REPRODUCIBLE WORKLOAD LINK', shareUrl);
  }

  return lines.join('\n');
}
