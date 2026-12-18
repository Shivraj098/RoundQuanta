import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  calculateScaleComparison,
  DEFAULT_WORKLOAD_INPUT,
} from '../../../domain/estimator';
import type { ScaleFactor } from '../../../domain/estimator';
import { ScaleScenarioPanel } from './ScaleScenarioPanel';

function renderPanel(factor: ScaleFactor = 2) {
  const comparison = calculateScaleComparison(DEFAULT_WORKLOAD_INPUT, factor);
  const onFactorChange = vi.fn();

  render(
    <ScaleScenarioPanel
      comparison={comparison}
      factor={factor}
      onFactorChange={onFactorChange}
    />,
  );

  return { onFactorChange };
}

describe('ScaleScenarioPanel', () => {
  it('shows a baseline and the selected 2x growth scenario', () => {
    renderPanel(2);

    expect(
      screen.getByRole('region', { name: 'Explore user growth' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2× users' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('2M DAU')).toBeInTheDocument();
    expect(screen.getByText('40M')).toBeInTheDocument();
    expect(screen.getByText('462.96 RPS')).toBeInTheDocument();
    expect(screen.getByText('1,388.89 RPS')).toBeInTheDocument();
    expect(screen.getByText('1.46 TB')).toBeInTheDocument();
  });

  it('notifies the application when a different growth factor is selected', () => {
    const { onFactorChange } = renderPanel(2);

    fireEvent.click(screen.getByRole('button', { name: '5× users' }));

    expect(onFactorChange).toHaveBeenCalledWith(5);
  });

  it('marks exactly one scale factor as selected', () => {
    renderPanel(10);

    expect(screen.getByRole('button', { name: '2× users' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: '5× users' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: '10× users' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('10M DAU')).toBeInTheDocument();
  });

  it('explains when the selected scenario exceeds the safe numeric range', () => {
    render(
      <ScaleScenarioPanel
        comparison={null}
        error="The scaled daily active user count exceeds the supported safe-integer range."
        factor={10}
        onFactorChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      /exceeds the supported safe-integer range/i,
    );
  });

  it('states that the comparison keeps per-user assumptions constant', () => {
    renderPanel(5);

    expect(screen.getByText(/changes DAU only/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /does not imply that infrastructure cost or capacity will scale linearly/i,
      ),
    ).toBeInTheDocument();
  });
});
