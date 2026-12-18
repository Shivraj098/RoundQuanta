import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calculateCacheImpact } from '../../../domain/estimator/cache';
import { calculateWorkload } from '../../../domain/estimator/calculations';
import { DEFAULT_WORKLOAD_INPUT } from '../../../domain/estimator/constants';
import type { NormalizedWorkloadInput } from '../../../domain/estimator/types';
import { ResultsPanel } from './ResultsPanel';

function renderResults(input: NormalizedWorkloadInput = DEFAULT_WORKLOAD_INPUT) {
  const metrics = calculateWorkload(input);
  const cacheImpact = calculateCacheImpact(metrics, input.cacheHitRate);

  render(
    <ResultsPanel
      cacheImpact={cacheImpact}
      input={input}
      metrics={metrics}
      storageSizeMode="inherited-payload"
    />,
  );
}

describe('ResultsPanel', () => {
  it('presents the reference workload metrics and their units', () => {
    renderResults();

    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('231.48 RPS');
    expect(
      screen.getByRole('article', { name: 'Estimated peak throughput' }),
    ).toHaveTextContent('694.44 RPS');
    expect(screen.getByText('730 GB')).toBeInTheDocument();
    expect(screen.getByText('1.85 Mbps')).toBeInTheDocument();
    expect(screen.getByText(/derived from 20M requests per day/i)).toBeInTheDocument();
  });

  it('explains peak, storage and infrastructure assumptions', () => {
    renderResults();

    expect(screen.getByText(/3× peak-load multiplier/i)).toBeInTheDocument();
    expect(
      screen.getByText(/each write adds a new logical record/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/replication and backups are not modelled/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/stored-data size inherits the transferred payload size/i),
    ).toBeInTheDocument();
  });

  it('makes the traffic, bandwidth and storage assumptions visible without opening the formula details', () => {
    renderResults();

    const assumptions = screen.getByRole('region', {
      name: 'How to interpret these estimates',
    });

    expect(assumptions).toHaveTextContent(/spreads daily requests across 24 hours/i);
    expect(assumptions).toHaveTextContent(/HTTP\/TLS overhead/i);
    expect(assumptions).toHaveTextContent(/counts each write as new logical data/i);
    expect(assumptions).toHaveTextContent(/bandwidth measures bytes moving/i);
    expect(assumptions).toHaveTextContent(/annual storage measures new logical bytes/i);
  });

  it('shows average read and write traffic separately', () => {
    renderResults();

    const trafficPanel = screen.getByRole('region', {
      name: 'Average read / write traffic',
    });

    expect(within(trafficPanel).getByText('208.33 RPS')).toBeInTheDocument();
    expect(within(trafficPanel).getByText('23.15 RPS')).toBeInTheDocument();
    expect(
      screen.getByRole('img', {
        name: /read traffic 90 percent; write traffic 10 percent/i,
      }),
    ).toBeInTheDocument();
  });

  it('presents the cache impact scenario and its origin-traffic caveat', () => {
    const input = { ...DEFAULT_WORKLOAD_INPUT, cacheHitRate: 0.95 };
    renderResults(input);

    const cachePanel = screen.getByRole('region', {
      name: 'Cache impact on origin traffic',
    });

    expect(cachePanel).toHaveTextContent('95% hit-rate assumption');
    expect(cachePanel).toHaveTextContent('197.92 RPS');
    expect(cachePanel).toHaveTextContent('10.42 RPS');
    expect(cachePanel).toHaveTextContent('33.56 RPS');
    expect(cachePanel).toHaveTextContent(/does not model cache capacity/i);
  });

  it('labels an explicitly overridden storage assumption accurately', () => {
    const input = {
      ...DEFAULT_WORKLOAD_INPUT,
      storedBytesPerWrite: 2_000,
    };
    const metrics = calculateWorkload(input);
    const cacheImpact = calculateCacheImpact(metrics, input.cacheHitRate);

    render(
      <ResultsPanel
        cacheImpact={cacheImpact}
        input={input}
        metrics={metrics}
        storageSizeMode="separate-per-write"
      />,
    );

    expect(
      screen.getByText(/using a separate stored-data assumption of 2 KB per write/i),
    ).toBeInTheDocument();
    expect(screen.getByText('1.46 TB')).toBeInTheDocument();
  });
});
