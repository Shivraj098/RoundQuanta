import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShareWorkloadControl } from './ShareWorkloadControl';

const originalClipboardDescriptor = Object.getOwnPropertyDescriptor(
  navigator,
  'clipboard',
);

describe('ShareWorkloadControl', () => {
  afterEach(() => {
    vi.restoreAllMocks();

    if (originalClipboardDescriptor) {
      Object.defineProperty(navigator, 'clipboard', originalClipboardDescriptor);
    } else {
      Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('shows a selectable read-only share URL', () => {
    render(
      <ShareWorkloadControl shareUrl="https://roundquanta.example/?rq=workload" />,
    );

    expect(screen.getByLabelText('Shareable workload URL')).toHaveValue(
      'https://roundquanta.example/?rq=workload',
    );
    expect(screen.getByLabelText('Shareable workload URL')).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Copy share link' })).toBeEnabled();
    expect(
      screen.getByText(/this URL contains readable workload assumptions/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/do not include confidential, personal, or customer data/i),
    ).toBeInTheDocument();
  });

  it('copies the URL and announces a successful result', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(
      <ShareWorkloadControl shareUrl="https://roundquanta.example/?rq=workload" />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        'https://roundquanta.example/?rq=workload',
      );
    });
    expect(screen.getByText(/share link copied/i)).toHaveTextContent(
      /share link copied/i,
    );
    expect(
      screen.getByText(/this URL contains readable workload assumptions/i),
    ).toBeInTheDocument();
  });

  it('keeps the URL manually selectable when clipboard access fails', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error('Permission denied')),
      },
    });

    render(
      <ShareWorkloadControl shareUrl="https://roundquanta.example/?rq=workload" />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Copy share link' }));

    await waitFor(() => {
      expect(
        screen.getByText(/select the link above and copy it manually/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Shareable workload URL')).toHaveValue(
      'https://roundquanta.example/?rq=workload',
    );
  });

  it('disables copying and explains why when the form cannot be shared', () => {
    render(
      <ShareWorkloadControl
        shareUrl={null}
        unavailableReason="Correct the highlighted fields first."
      />,
    );

    expect(screen.getByRole('button', { name: 'Copy share link' })).toBeDisabled();
    expect(screen.getByLabelText('Shareable workload URL')).toHaveValue('');
    expect(
      screen.getByText('Correct the highlighted fields first.'),
    ).toBeInTheDocument();
  });

  it('shows a notice when a shared configuration has been restored', () => {
    render(
      <ShareWorkloadControl
        notice="Shared workload loaded. Review its assumptions before using the estimate."
        shareUrl="https://roundquanta.example/?rq=workload"
      />,
    );

    expect(screen.getByText(/shared workload loaded/i)).toBeInTheDocument();
  });
});
