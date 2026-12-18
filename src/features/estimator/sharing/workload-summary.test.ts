import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKLOAD_INPUT } from '../../../domain/estimator';
import { calculateCacheImpact } from '../../../domain/estimator/cache';
import { calculateScaleComparison } from '../../../domain/estimator/scenarios';
import { calculateWorkload } from '../../../domain/estimator/calculations';
import { createWorkloadSummary } from './workload-summary';

describe('createWorkloadSummary', () => {
  it('includes assumptions, derived metrics, cache impact, growth, and a reproducible URL', () => {
    const input = { ...DEFAULT_WORKLOAD_INPUT, cacheHitRate: 0.95 };
    const metrics = calculateWorkload(input);
    const cacheImpact = calculateCacheImpact(metrics, input.cacheHitRate);
    const scaleComparison = calculateScaleComparison(input, 5);
    const shareUrl = 'https://roundquanta.example/?rq=encoded-workload';

    const summary = createWorkloadSummary({
      input,
      metrics,
      cacheImpact,
      scaleComparison,
      shareUrl,
    });

    expect(summary).toContain('ROUNDQUANTA | SYSTEM DESIGN WORKLOAD ESTIMATE');
    expect(summary).toContain('Read/write request mix: 90% reads / 10% writes');
    expect(summary).toContain('Average throughput: 231.48 RPS');
    expect(summary).toContain('Annual logical storage growth: 730 GB');
    expect(summary).toContain('Average total-origin traffic reduction: 85.5%');
    expect(summary).toContain('Peak total origin traffic with cache: 100.69 RPS');
    expect(summary).toContain('AUDIENCE GROWTH SCENARIO (5×)');
    expect(summary).toContain('Scenario DAU: 5M');
    expect(summary).toContain(shareUrl);
    expect(summary).toContain('SystemRound estimation lesson:');
  });

  it('remains useful without a share URL or a valid scale scenario', () => {
    const input = DEFAULT_WORKLOAD_INPUT;
    const metrics = calculateWorkload(input);
    const cacheImpact = calculateCacheImpact(metrics, input.cacheHitRate);

    const summary = createWorkloadSummary({ input, metrics, cacheImpact });

    expect(summary).toContain('TRAFFIC, BANDWIDTH & STORAGE');
    expect(summary).not.toContain('REPRODUCIBLE WORKLOAD LINK');
    expect(summary).not.toContain('AUDIENCE GROWTH SCENARIO');
  });

  it('reflects a separate stored-data assumption', () => {
    const input = { ...DEFAULT_WORKLOAD_INPUT, storedBytesPerWrite: 4_000 };
    const metrics = calculateWorkload(input);
    const cacheImpact = calculateCacheImpact(metrics, input.cacheHitRate);

    const summary = createWorkloadSummary({ input, metrics, cacheImpact });

    expect(summary).toContain('Stored data per write: 4 KB');
    expect(summary).toContain('Annual logical storage growth: 2.92 TB');
  });
});
