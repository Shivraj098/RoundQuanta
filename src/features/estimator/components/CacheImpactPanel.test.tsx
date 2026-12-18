import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calculateCacheImpact } from '../../../domain/estimator/cache';
import { calculateWorkload } from '../../../domain/estimator/calculations';
import { DEFAULT_WORKLOAD_INPUT } from '../../../domain/estimator/constants';
import { CacheImpactPanel } from './CacheImpactPanel';

describe('CacheImpactPanel', () => {
  it('shows no cache offload when the assumed hit rate is zero', () => {
    const input = DEFAULT_WORKLOAD_INPUT;
    const workload = calculateWorkload(input);
    const impact = calculateCacheImpact(workload, input.cacheHitRate);

    render(<CacheImpactPanel impact={impact} input={input} />);

    const panel = screen.getByRole('region', {
      name: 'Cache impact on origin traffic',
    });

    expect(panel).toHaveTextContent('0% hit-rate assumption');
    expect(panel).toHaveTextContent('0 RPS');
    expect(panel).toHaveTextContent('208.33 RPS');
    expect(panel).toHaveTextContent('231.48 RPS');
  });

  it('shows cache-served reads and remaining origin traffic for a 95 percent scenario', () => {
    const input = { ...DEFAULT_WORKLOAD_INPUT, cacheHitRate: 0.95 };
    const workload = calculateWorkload(input);
    const impact = calculateCacheImpact(workload, input.cacheHitRate);

    render(<CacheImpactPanel impact={impact} input={input} />);

    const panel = screen.getByRole('region', {
      name: 'Cache impact on origin traffic',
    });

    expect(panel).toHaveTextContent('95% hit-rate assumption');
    expect(panel).toHaveTextContent('197.92 RPS');
    expect(panel).toHaveTextContent('10.42 RPS');
    expect(panel).toHaveTextContent('33.56 RPS');
    expect(panel).toHaveTextContent('Peak total origin traffic: 100.69 RPS');
  });

  it('explains that cached responses still contribute to client-facing traffic', () => {
    const input = { ...DEFAULT_WORKLOAD_INPUT, cacheHitRate: 1 };
    const workload = calculateWorkload(input);
    const impact = calculateCacheImpact(workload, input.cacheHitRate);

    render(<CacheImpactPanel impact={impact} input={input} />);

    const panel = screen.getByRole('region', {
      name: 'Cache impact on origin traffic',
    });

    expect(
      screen.getByText(/cache-served responses still travel to the client/i),
    ).toBeInTheDocument();
    expect(panel).toHaveTextContent('23.15 RPS');
    expect(
      screen.getByRole('img', {
        name: /cache serves 100 percent of eligible reads; 0 percent reach the origin/i,
      }),
    ).toBeInTheDocument();
  });
});
