import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKLOAD_INPUT } from '../constants';
import { calculateScaleComparison } from '../scenarios';
import { validateWorkloadInput } from '../validation';
import type { NormalizedWorkloadInput, ScaleFactor } from '../types';

function createInput(
  overrides: Partial<NormalizedWorkloadInput> = {},
): NormalizedWorkloadInput {
  const result = validateWorkloadInput({
    ...DEFAULT_WORKLOAD_INPUT,
    ...overrides,
  });

  if (!result.valid) {
    throw new Error(`Invalid test workload: ${JSON.stringify(result.errors)}`);
  }

  return result.data;
}

describe('calculateScaleComparison', () => {
  it.each([2, 5, 10] as const)(
    'scales every workload metric by %sx while preserving workload assumptions',
    (factor: ScaleFactor) => {
      const input = createInput();
      const result = calculateScaleComparison(input, factor);

      expect(result.factor).toBe(factor);
      expect(result.baselineDailyActiveUsers).toBe(input.dailyActiveUsers);
      expect(result.scaledDailyActiveUsers).toBe(input.dailyActiveUsers * factor);
      expect(result.scaled.dailyRequests).toBe(result.baseline.dailyRequests * factor);
      expect(result.scaled.readRequestFraction).toBe(
        result.baseline.readRequestFraction,
      );
      expect(result.scaled.writeRequestFraction).toBe(
        result.baseline.writeRequestFraction,
      );
      expect(result.scaled.averageRps).toBeCloseTo(
        result.baseline.averageRps * factor,
        9,
      );
      expect(result.scaled.averageReadRps).toBeCloseTo(
        result.baseline.averageReadRps * factor,
        9,
      );
      expect(result.scaled.averageWriteRps).toBeCloseTo(
        result.baseline.averageWriteRps * factor,
        9,
      );
      expect(result.scaled.peakRps).toBeCloseTo(result.baseline.peakRps * factor, 9);
      expect(result.scaled.averageBandwidthBytesPerSecond).toBeCloseTo(
        result.baseline.averageBandwidthBytesPerSecond * factor,
        6,
      );
      expect(result.scaled.annualStorageBytes).toBeCloseTo(
        result.baseline.annualStorageBytes * factor,
        2,
      );
    },
  );

  it('keeps the baseline estimates unchanged', () => {
    const input = createInput();
    const result = calculateScaleComparison(input, 10);

    expect(result.baselineDailyActiveUsers).toBe(1_000_000);
    expect(result.scaledDailyActiveUsers).toBe(10_000_000);
    expect(result.baseline.dailyRequests).toBe(20_000_000);
    expect(result.baseline.averageRps).toBeCloseTo(231.4814814815, 9);
    expect(input.dailyActiveUsers).toBe(1_000_000);
  });

  it('supports a zero-user baseline', () => {
    const result = calculateScaleComparison(createInput({ dailyActiveUsers: 0 }), 10);

    expect(result.scaled.dailyRequests).toBe(0);
    expect(result.scaled.annualStorageBytes).toBe(0);
  });

  it('rejects unsupported scale factors at runtime', () => {
    expect(() => calculateScaleComparison(createInput(), 3 as ScaleFactor)).toThrow(
      RangeError,
    );
  });

  it('rejects a scaled DAU count that is no longer a safe integer', () => {
    expect(() =>
      calculateScaleComparison(
        createInput({ dailyActiveUsers: Number.MAX_SAFE_INTEGER }),
        2,
      ),
    ).toThrow(RangeError);
  });

  it('rejects a scaled workload whose derived request count overflows', () => {
    const input = createInput({
      dailyActiveUsers: 1,
      requestsPerUserPerDay: Number.MAX_VALUE / 2,
      dataTransferredPerRequestBytes: 0,
      readRatio: 1,
      writeRatio: 0,
      peakMultiplier: 1,
      cacheHitRate: 0,
      storedBytesPerWrite: 0,
    });

    expect(() => calculateScaleComparison(input, 5)).toThrow(RangeError);
  });

  it('rejects invalid baseline input', () => {
    expect(() =>
      calculateScaleComparison(
        {
          ...DEFAULT_WORKLOAD_INPUT,
          readRatio: 0,
          writeRatio: 0,
        },
        2,
      ),
    ).toThrow(TypeError);
  });
});
