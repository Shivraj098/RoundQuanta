import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SystemRoundLearningCard } from './SystemRoundLearningCard';

describe('SystemRoundLearningCard', () => {
  it('offers a contextual estimation lesson without implying product affiliation', () => {
    render(<SystemRoundLearningCard />);

    expect(
      screen.getByRole('heading', {
        name: 'Turn workload estimates into design decisions.',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /explore estimation lessons/i }),
    ).toHaveAttribute(
      'href',
      'https://thesystemround.com/learn/quick-reference/estimation',
    );
    expect(
      screen.getByText(/not an official SystemRound product/i),
    ).toBeInTheDocument();
  });
});
