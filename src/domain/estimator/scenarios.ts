import { SUPPORTED_SCALE_FACTORS } from './constants';
import { calculateWorkload } from './calculations';
import { validateWorkloadInput } from './validation';
import type { NormalizedWorkloadInput, ScaleComparison, ScaleFactor } from './types';

function isScaleFactor(value: number): value is ScaleFactor {
  return SUPPORTED_SCALE_FACTORS.some((factor) => factor === value);
}

/**
 * Compares the baseline workload with a 2x, 5x, or 10x DAU scenario.
 * All per-user assumptions remain unchanged so the comparison isolates the
 * effect of user growth rather than silently changing workload behaviour.
 */
export function calculateScaleComparison(
  input: NormalizedWorkloadInput,
  factor: ScaleFactor,
): ScaleComparison {
  if (!isScaleFactor(factor)) {
    throw new RangeError('Scale factor must be one of 2, 5, or 10.');
  }

  const baselineValidation = validateWorkloadInput(input);

  if (!baselineValidation.valid) {
    const details = Object.values(baselineValidation.errors).join(' ');
    throw new TypeError(`Cannot scale an invalid workload: ${details}`);
  }

  const baselineInput = baselineValidation.data;
  const scaledDailyActiveUsers = baselineInput.dailyActiveUsers * factor;

  if (!Number.isSafeInteger(scaledDailyActiveUsers)) {
    throw new RangeError(
      'The scaled daily active user count exceeds the supported safe-integer range.',
    );
  }

  const scaledInput: NormalizedWorkloadInput = {
    ...baselineInput,
    dailyActiveUsers: scaledDailyActiveUsers,
  };

  return {
    factor,
    baselineDailyActiveUsers: baselineInput.dailyActiveUsers,
    scaledDailyActiveUsers,
    baseline: calculateWorkload(baselineInput),
    scaled: calculateWorkload(scaledInput),
  };
}
