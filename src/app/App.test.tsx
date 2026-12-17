import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('RoundQuanta application shell', () => {
  it('communicates the product name and purpose', () => {
    render(<App />);

    expect(screen.getByRole('link', { name: 'RoundQuanta home' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /make the numbers behind your design make sense/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('System design workload estimator')).toBeInTheDocument();
  });

  it('provides a relevant learning path into SystemRound', () => {
    render(<App />);

    expect(
      screen.getByRole('link', { name: /explore systemround estimation lessons/i }),
    ).toHaveAttribute(
      'href',
      'https://thesystemround.com/learn/quick-reference/estimation',
    );
  });

  it('does not imply that the estimator engine is already implemented', () => {
    render(<App />);

    expect(screen.getByText('Next phase')).toBeInTheDocument();
    expect(screen.getByText('Configured')).toBeInTheDocument();
    expect(screen.getByText('Ready to connect')).toBeInTheDocument();
  });
});
