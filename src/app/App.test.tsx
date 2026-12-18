import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('RoundQuanta application', () => {
  it('communicates the product identity and estimator purpose', () => {
    render(<App />);

    expect(screen.getByRole('link', { name: 'RoundQuanta home' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(
      screen.getByRole('heading', { name: 'Estimate your system workload.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'Workload assumptions' }),
    ).toBeInTheDocument();
  });

  it('provides a single relevant learning path into SystemRound', () => {
    render(<App />);

    const learningLink = screen.getByRole('link', {
      name: /learn more with systemround/i,
    });

    expect(learningLink).toHaveAttribute(
      'href',
      'https://thesystemround.com/learn/quick-reference/estimation',
    );
  });
});
