import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialWorkloadFormValues } from './model/workload-form';
import { createWorkloadShareUrl } from './sharing/workload-share';
import { WorkloadEstimator } from './WorkloadEstimator';

beforeEach(() => {
  window.history.replaceState({}, '', '/');
});

describe('WorkloadEstimator', () => {
  it('calculates the reference workload on first render', () => {
    render(<WorkloadEstimator />);

    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('231.48 RPS');
    expect(
      screen.getByRole('article', { name: 'Estimated peak throughput' }),
    ).toHaveTextContent('694.44 RPS');
    expect(
      screen.getByRole('article', { name: 'Annual storage growth' }),
    ).toHaveTextContent('730 GB');
    expect(
      screen.getByRole('article', { name: 'Average network bandwidth' }),
    ).toHaveTextContent('1.85 Mbps');
    expect(
      screen.getByRole('img', {
        name: 'Read traffic 90 percent; write traffic 10 percent',
      }),
    ).toBeInTheDocument();
  });

  it('preserves meaningful precision for a small non-zero workload', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '100' },
    });
    fireEvent.change(screen.getByLabelText('Requests per user / day'), {
      target: { value: '1' },
    });

    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('0.001157 RPS');
    expect(
      screen.getByRole('article', { name: 'Annual storage growth' }),
    ).toHaveTextContent('3.65 MB');
  });

  it('recalculates metrics immediately when a workload input changes', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '2000000' },
    });

    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('462.96 RPS');
    expect(
      screen.getByRole('article', { name: 'Estimated peak throughput' }),
    ).toHaveTextContent('1,388.89 RPS');
    expect(
      screen.getByRole('article', { name: 'Annual storage growth' }),
    ).toHaveTextContent('1.46 TB');
  });

  it('pauses estimates and identifies an invalid field instead of coercing it', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '' },
    });

    expect(screen.getByRole('status')).toHaveTextContent('Estimates are paused');
    expect(
      screen.getByRole('button', { name: 'Copy estimate summary' }),
    ).toBeDisabled();
    expect(screen.getByLabelText('Daily active users (DAU)')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.queryByText('231.48 RPS')).not.toBeInTheDocument();
  });

  it('recalculates from corrected values after invalid input is repaired', () => {
    render(<WorkloadEstimator />);

    const dailyActiveUsers = screen.getByLabelText('Daily active users (DAU)');
    fireEvent.change(dailyActiveUsers, { target: { value: '' } });

    expect(screen.getByRole('status')).toHaveTextContent('Estimates are paused');
    expect(
      screen.queryByRole('article', { name: 'Average throughput' }),
    ).not.toBeInTheDocument();

    fireEvent.change(dailyActiveUsers, { target: { value: '2000000' } });

    expect(dailyActiveUsers).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByText('Estimates are paused')).not.toBeInTheDocument();
    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('462.96 RPS');
    expect(screen.getByRole('button', { name: 'Copy share link' })).toBeEnabled();
  });

  it('updates cache-origin estimates when the assumed hit rate changes', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Cache hit rate (%)'), {
      target: { value: '95' },
    });

    const cachePanel = screen.getByRole('region', {
      name: 'Cache impact on origin traffic',
    });

    expect(cachePanel).toHaveTextContent('197.92 RPS');
    expect(cachePanel).toHaveTextContent('10.42 RPS');
    expect(cachePanel).toHaveTextContent('33.56 RPS');
  });

  it('uses the separate stored-data assumption when the override is enabled', () => {
    render(<WorkloadEstimator />);

    fireEvent.click(screen.getByLabelText('Use a separate stored data size per write'));
    fireEvent.change(screen.getByLabelText('Stored data per write'), {
      target: { value: '2' },
    });

    expect(
      screen.getByRole('article', { name: 'Annual storage growth' }),
    ).toHaveTextContent('1.46 TB');
    expect(
      screen.getByText(/using a separate stored-data assumption of 2 KB per write/i),
    ).toBeInTheDocument();
  });

  it('restores the reference assumptions and calculations', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '2000000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Restore example' }));

    expect(screen.getByLabelText('Daily active users (DAU)')).toHaveValue(1_000_000);
    expect(
      screen.getByRole('article', { name: 'Average throughput' }),
    ).toHaveTextContent('231.48 RPS');
  });

  it('surfaces a form-level message when valid finite inputs overflow a derived result', () => {
    render(<WorkloadEstimator />);

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '9007199254740991' },
    });
    fireEvent.change(screen.getByLabelText('Requests per user / day'), {
      target: { value: '1e308' },
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      /exceeds the supported numeric range/i,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Estimates are paused');
  });

  it('offers a relevant SystemRound learning destination', () => {
    render(<WorkloadEstimator />);

    expect(
      screen.getByRole('link', { name: /explore estimation lessons/i }),
    ).toHaveAttribute(
      'href',
      'https://thesystemround.com/learn/quick-reference/estimation',
    );
  });

  it('renders and updates the 2x, 5x, and 10x scale comparisons', () => {
    render(<WorkloadEstimator />);

    expect(
      screen.getByRole('region', { name: 'Explore user growth' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2× users' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: '5× users' }));

    expect(screen.getByRole('button', { name: '5× users' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('5M DAU')).toBeInTheDocument();
    expect(screen.getByText('1,157.41 RPS')).toBeInTheDocument();
    expect(screen.getByText('3.65 TB')).toBeInTheDocument();
  });

  it('offers a readable estimate summary for the active workload', () => {
    render(<WorkloadEstimator />);

    expect(screen.getByRole('button', { name: 'Copy estimate summary' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: '5× users' }));

    const summaryText = screen.getByRole('button', {
      name: 'Copy estimate summary',
    });
    expect(summaryText).toBeEnabled();
  });

  it('restores a valid shared workload from the current URL', () => {
    const sharedValues = {
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '2500000',
      requestsPerUserPerDay: '12',
      cacheHitRatePercent: '87.5',
      useSeparateStoredSize: 'true' as const,
      storedDataPerWrite: '3',
      storedDataUnit: 'KB' as const,
    };
    const shareUrl = createWorkloadShareUrl(
      `${window.location.origin}/?source=shared`,
      sharedValues,
      5,
    );

    if (!shareUrl.ok) {
      throw new Error(shareUrl.message);
    }

    const sharedLocation = new URL(shareUrl.url);
    window.history.replaceState(
      {},
      '',
      `${sharedLocation.pathname}${sharedLocation.search}${sharedLocation.hash}`,
    );

    render(<WorkloadEstimator />);

    expect(screen.getByLabelText('Daily active users (DAU)')).toHaveValue(2_500_000);
    expect(screen.getByLabelText('Requests per user / day')).toHaveValue(12);
    expect(screen.getByLabelText('Cache hit rate (%)')).toHaveValue(87.5);
    expect(
      screen.getByLabelText('Use a separate stored data size per write'),
    ).toBeChecked();
    expect(screen.getByLabelText('Stored data per write')).toHaveValue(3);
    expect(screen.getByText(/shared workload loaded/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '5× users' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('falls back to the example workload and explains a malformed shared URL', () => {
    window.history.replaceState({}, '', '/?rq=%7Bmalformed');

    render(<WorkloadEstimator />);

    expect(screen.getByLabelText('Daily active users (DAU)')).toHaveValue(1_000_000);
    expect(screen.getByText(/share link is malformed/i)).toBeInTheDocument();
  });
});
