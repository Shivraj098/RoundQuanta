import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  createInitialWorkloadFormValues,
  type WorkloadFormErrors,
  type WorkloadFormField,
  type WorkloadFormValues,
} from '../model/workload-form';
import { WorkloadForm } from './WorkloadForm';

function renderWorkloadForm(
  errors: WorkloadFormErrors = {},
  values: WorkloadFormValues = createInitialWorkloadFormValues(),
) {
  const onValueChange = vi.fn<(field: WorkloadFormField, value: string) => void>();
  const onRestoreExample = vi.fn();

  render(
    <WorkloadForm
      errors={errors}
      onRestoreExample={onRestoreExample}
      onValueChange={onValueChange}
      values={values}
    />,
  );

  return { onValueChange, onRestoreExample };
}

describe('WorkloadForm', () => {
  it('exposes the core workload assumptions with understandable labels', () => {
    renderWorkloadForm();

    expect(screen.getByLabelText('Daily active users (DAU)')).toHaveValue(1_000_000);
    expect(screen.getByLabelText('Requests per user / day')).toHaveValue(20);
    expect(screen.getByLabelText('Average data per request')).toHaveValue(1);
    expect(screen.getByLabelText('Payload size unit')).toHaveValue('KB');
    expect(screen.getByLabelText('Read-to-write ratio')).toHaveValue('9:1');
    expect(screen.getByLabelText('Peak-load multiplier')).toHaveValue(3);
  });

  it('reports core numeric changes through the controlled form contract', () => {
    const { onValueChange } = renderWorkloadForm();

    fireEvent.change(screen.getByLabelText('Daily active users (DAU)'), {
      target: { value: '2500000' },
    });

    expect(onValueChange).toHaveBeenCalledWith('dailyActiveUsers', '2500000');
  });

  it('reports requests, payload-size and peak-multiplier edits', () => {
    const { onValueChange } = renderWorkloadForm();

    fireEvent.change(screen.getByLabelText('Requests per user / day'), {
      target: { value: '25' },
    });
    fireEvent.change(screen.getByLabelText('Average data per request'), {
      target: { value: '2.5' },
    });
    fireEvent.change(screen.getByLabelText('Peak-load multiplier'), {
      target: { value: '4' },
    });

    expect(onValueChange).toHaveBeenCalledWith('requestsPerUserPerDay', '25');
    expect(onValueChange).toHaveBeenCalledWith('payloadSize', '2.5');
    expect(onValueChange).toHaveBeenCalledWith('peakMultiplier', '4');
  });

  it('reports payload unit changes separately from the numeric amount', () => {
    const { onValueChange } = renderWorkloadForm();

    fireEvent.change(screen.getByLabelText('Payload size unit'), {
      target: { value: 'MB' },
    });

    expect(onValueChange).toHaveBeenCalledWith('payloadSizeUnit', 'MB');
  });

  it('reports read-to-write ratio edits without interpreting them in the component', () => {
    const { onValueChange } = renderWorkloadForm();

    fireEvent.change(screen.getByLabelText('Read-to-write ratio'), {
      target: { value: '4:1' },
    });

    expect(onValueChange).toHaveBeenCalledWith('readWriteRatio', '4:1');
  });

  it('exposes the cache hit-rate assumption as a percentage', () => {
    const { onValueChange } = renderWorkloadForm();

    expect(screen.getByLabelText('Cache hit rate (%)')).toHaveValue(0);

    fireEvent.change(screen.getByLabelText('Cache hit rate (%)'), {
      target: { value: '95' },
    });

    expect(onValueChange).toHaveBeenCalledWith('cacheHitRatePercent', '95');
  });

  it('keeps the separate storage-size input hidden until explicitly enabled', () => {
    const { onValueChange } = renderWorkloadForm();

    expect(screen.queryByLabelText('Stored data per write')).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Use a separate stored data size per write'));

    expect(onValueChange).toHaveBeenCalledWith('useSeparateStoredSize', 'true');
  });

  it('shows and reports the storage-size override when it is enabled', () => {
    const { onValueChange } = renderWorkloadForm(
      {},
      {
        ...createInitialWorkloadFormValues(),
        useSeparateStoredSize: 'true',
      },
    );

    expect(screen.getByLabelText('Stored data per write')).toHaveValue(1);
    expect(screen.getByLabelText('Stored data size unit')).toHaveValue('KB');

    fireEvent.change(screen.getByLabelText('Stored data per write'), {
      target: { value: '2.5' },
    });
    fireEvent.change(screen.getByLabelText('Stored data size unit'), {
      target: { value: 'MB' },
    });

    expect(onValueChange).toHaveBeenCalledWith('storedDataPerWrite', '2.5');
    expect(onValueChange).toHaveBeenCalledWith('storedDataUnit', 'MB');
  });

  it('associates validation messages with the corresponding input', () => {
    renderWorkloadForm({
      dailyActiveUsers: 'Daily active users must be a non-negative safe integer.',
    });

    const field = screen.getByLabelText('Daily active users (DAU)');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(
      /daily active users must be a non-negative safe integer/i,
    );
  });

  it('associates cache validation feedback with the cache input', () => {
    renderWorkloadForm({
      cacheHitRatePercent: 'Cache hit rate must be between 0 and 100 percent.',
    });

    const field = screen.getByLabelText('Cache hit rate (%)');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/between 0 and 100 percent/i);
  });

  it('associates stored-size validation feedback with the override input', () => {
    renderWorkloadForm(
      { storedDataPerWrite: 'Stored data per write cannot be negative.' },
      {
        ...createInitialWorkloadFormValues(),
        useSeparateStoredSize: 'true',
      },
    );

    const field = screen.getByLabelText('Stored data per write');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/cannot be negative/i);
  });

  it('marks a malformed ratio as invalid and associates the explanation', () => {
    renderWorkloadForm({ readWriteRatio: 'Enter a ratio such as 9:1.' });

    const field = screen.getByLabelText('Read-to-write ratio');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription(/enter a ratio such as 9:1/i);
  });

  it('allows the user to restore the example workload', () => {
    const { onRestoreExample } = renderWorkloadForm();

    fireEvent.click(screen.getByRole('button', { name: 'Restore example' }));

    expect(onRestoreExample).toHaveBeenCalledOnce();
  });
});
