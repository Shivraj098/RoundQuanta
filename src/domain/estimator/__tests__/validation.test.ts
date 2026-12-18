import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CACHE_HIT_RATE,
  DEFAULT_PEAK_MULTIPLIER,
  DEFAULT_WORKLOAD_INPUT,
} from '../constants';
import { validateWorkloadInput } from '../validation';
import type { WorkloadInput } from '../types';

function createRawInput(overrides: Partial<WorkloadInput> = {}): WorkloadInput {
  return {
    dailyActiveUsers: DEFAULT_WORKLOAD_INPUT.dailyActiveUsers,
    requestsPerUserPerDay: DEFAULT_WORKLOAD_INPUT.requestsPerUserPerDay,
    dataTransferredPerRequestBytes:
      DEFAULT_WORKLOAD_INPUT.dataTransferredPerRequestBytes,
    readRatio: DEFAULT_WORKLOAD_INPUT.readRatio,
    writeRatio: DEFAULT_WORKLOAD_INPUT.writeRatio,
    ...overrides,
  };
}

describe('validateWorkloadInput', () => {
  it('normalizes omitted peak, cache, and storage assumptions', () => {
    const result = validateWorkloadInput(createRawInput());

    expect(result.valid).toBe(true);
    if (!result.valid) return;

    expect(result.data.peakMultiplier).toBe(DEFAULT_PEAK_MULTIPLIER);
    expect(result.data.cacheHitRate).toBe(DEFAULT_CACHE_HIT_RATE);
    expect(result.data.storedBytesPerWrite).toBe(
      DEFAULT_WORKLOAD_INPUT.dataTransferredPerRequestBytes,
    );
  });

  it('preserves explicitly supplied optional assumptions', () => {
    const result = validateWorkloadInput(
      createRawInput({
        peakMultiplier: 4,
        cacheHitRate: 0.85,
        storedBytesPerWrite: 512,
      }),
    );

    expect(result.valid).toBe(true);
    if (!result.valid) return;

    expect(result.data).toMatchObject({
      peakMultiplier: 4,
      cacheHitRate: 0.85,
      storedBytesPerWrite: 512,
    });
  });

  it.each([null, undefined, [], 'workload', 42])(
    'rejects non-object workload input: %s',
    (input) => {
      const result = validateWorkloadInput(input);

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors.workload).toBe('Workload input must be an object.');
      }
    },
  );

  it('rejects missing required fields', () => {
    const result = validateWorkloadInput({
      dailyActiveUsers: 100,
      requestsPerUserPerDay: 10,
    });

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.dataTransferredPerRequestBytes).toBeDefined();
      expect(result.errors.readRatio).toBeDefined();
      expect(result.errors.writeRatio).toBeDefined();
    }
  });

  it.each([-1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN, Infinity])(
    'rejects invalid daily active user count: %s',
    (dailyActiveUsers) => {
      const result = validateWorkloadInput(createRawInput({ dailyActiveUsers }));

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors.dailyActiveUsers).toBeDefined();
      }
    },
  );

  it.each([-1, Number.NaN, Infinity])(
    'rejects invalid requests per user per day: %s',
    (requestsPerUserPerDay) => {
      const result = validateWorkloadInput(createRawInput({ requestsPerUserPerDay }));

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors.requestsPerUserPerDay).toBeDefined();
      }
    },
  );

  it.each([-1, Number.NaN, Infinity])(
    'rejects invalid transferred bytes per request: %s',
    (dataTransferredPerRequestBytes) => {
      const result = validateWorkloadInput(
        createRawInput({ dataTransferredPerRequestBytes }),
      );

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors.dataTransferredPerRequestBytes).toBeDefined();
      }
    },
  );

  it('rejects runtime values that are not numbers instead of coercing them', () => {
    const cases: unknown[] = [
      { ...createRawInput(), requestsPerUserPerDay: '20' },
      { ...createRawInput(), peakMultiplier: '3' },
      { ...createRawInput(), cacheHitRate: null },
      { ...createRawInput(), storedBytesPerWrite: '500' },
    ];

    for (const input of cases) {
      expect(validateWorkloadInput(input).valid).toBe(false);
    }
  });

  it('supports zero requests and zero-byte payloads', () => {
    const result = validateWorkloadInput(
      createRawInput({
        requestsPerUserPerDay: 0,
        dataTransferredPerRequestBytes: 0,
      }),
    );

    expect(result.valid).toBe(true);
  });

  it('rejects negative read and write ratio weights', () => {
    const readResult = validateWorkloadInput(createRawInput({ readRatio: -1 }));
    const writeResult = validateWorkloadInput(createRawInput({ writeRatio: -1 }));

    expect(readResult.valid).toBe(false);
    expect(writeResult.valid).toBe(false);
    if (!readResult.valid) expect(readResult.errors.readRatio).toBeDefined();
    if (!writeResult.valid) expect(writeResult.errors.writeRatio).toBeDefined();
  });

  it('rejects a read/write ratio in which both weights are zero', () => {
    const result = validateWorkloadInput(
      createRawInput({ readRatio: 0, writeRatio: 0 }),
    );

    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.readRatio).toContain('greater than zero');
      expect(result.errors.writeRatio).toContain('greater than zero');
    }
  });

  it('supports read-only and write-only ratios', () => {
    const readOnly = validateWorkloadInput(
      createRawInput({ readRatio: 1, writeRatio: 0 }),
    );
    const writeOnly = validateWorkloadInput(
      createRawInput({ readRatio: 0, writeRatio: 1 }),
    );

    expect(readOnly.valid).toBe(true);
    expect(writeOnly.valid).toBe(true);
  });

  it('normalizes large finite ratio weights without overflowing', () => {
    const result = validateWorkloadInput(
      createRawInput({ readRatio: 1e308, writeRatio: 1e308 }),
    );

    expect(result.valid).toBe(true);
  });

  it.each([0.99, -1, Number.NaN, Infinity])(
    'rejects a peak multiplier below one or non-finite: %s',
    (peakMultiplier) => {
      const result = validateWorkloadInput(createRawInput({ peakMultiplier }));

      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.errors.peakMultiplier).toBeDefined();
    },
  );

  it.each([-0.01, 1.01, Number.NaN, Infinity])(
    'rejects an invalid cache hit rate: %s',
    (cacheHitRate) => {
      const result = validateWorkloadInput(createRawInput({ cacheHitRate }));

      expect(result.valid).toBe(false);
      if (!result.valid) expect(result.errors.cacheHitRate).toBeDefined();
    },
  );

  it.each([-1, Number.NaN, Infinity])(
    'rejects invalid stored bytes per write: %s',
    (storedBytesPerWrite) => {
      const result = validateWorkloadInput(createRawInput({ storedBytesPerWrite }));

      expect(result.valid).toBe(false);
      if (!result.valid) {
        expect(result.errors.storedBytesPerWrite).toBeDefined();
      }
    },
  );
});
