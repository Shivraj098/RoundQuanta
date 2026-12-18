import { DEFAULT_CACHE_HIT_RATE, DEFAULT_PEAK_MULTIPLIER } from './constants';
import type {
  NormalizedWorkloadInput,
  WorkloadInputField,
  WorkloadValidationErrors,
  WorkloadValidationResult,
} from './types';

type RequiredWorkloadInputField = Extract<
  WorkloadInputField,
  | 'dailyActiveUsers'
  | 'requestsPerUserPerDay'
  | 'dataTransferredPerRequestBytes'
  | 'readRatio'
  | 'writeRatio'
>;

type InputRecord = Record<string, unknown>;

function isInputRecord(value: unknown): value is InputRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function addError(
  errors: WorkloadValidationErrors,
  field: WorkloadInputField,
  message: string,
): void {
  errors[field] = message;
}

function readRequiredFiniteNumber(
  input: InputRecord,
  field: RequiredWorkloadInputField,
  errors: WorkloadValidationErrors,
): number | undefined {
  const value = input[field];

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    addError(errors, field, 'Enter a valid finite number.');
    return undefined;
  }

  return value;
}

function readOptionalFiniteNumber(
  input: InputRecord,
  field: 'peakMultiplier' | 'cacheHitRate' | 'storedBytesPerWrite',
  fallback: number,
  errors: WorkloadValidationErrors,
): number | undefined {
  const value = input[field];

  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== 'number' || !Number.isFinite(value)) {
    addError(errors, field, 'Enter a valid finite number.');
    return undefined;
  }

  return value;
}

/**
 * Validates untrusted input and resolves optional assumptions to explicit defaults.
 * This function is safe to call with values parsed from a URL or browser form.
 */
export function validateWorkloadInput(value: unknown): WorkloadValidationResult {
  if (!isInputRecord(value)) {
    return {
      valid: false,
      errors: { workload: 'Workload input must be an object.' },
    };
  }

  const errors: WorkloadValidationErrors = {};
  const dailyActiveUsers = readRequiredFiniteNumber(value, 'dailyActiveUsers', errors);
  const requestsPerUserPerDay = readRequiredFiniteNumber(
    value,
    'requestsPerUserPerDay',
    errors,
  );
  const dataTransferredPerRequestBytes = readRequiredFiniteNumber(
    value,
    'dataTransferredPerRequestBytes',
    errors,
  );
  const readRatio = readRequiredFiniteNumber(value, 'readRatio', errors);
  const writeRatio = readRequiredFiniteNumber(value, 'writeRatio', errors);
  const peakMultiplier = readOptionalFiniteNumber(
    value,
    'peakMultiplier',
    DEFAULT_PEAK_MULTIPLIER,
    errors,
  );
  const cacheHitRate = readOptionalFiniteNumber(
    value,
    'cacheHitRate',
    DEFAULT_CACHE_HIT_RATE,
    errors,
  );
  const storedBytesPerWrite = readOptionalFiniteNumber(
    value,
    'storedBytesPerWrite',
    dataTransferredPerRequestBytes ?? 0,
    errors,
  );

  if (dailyActiveUsers !== undefined) {
    if (!Number.isSafeInteger(dailyActiveUsers) || dailyActiveUsers < 0) {
      addError(
        errors,
        'dailyActiveUsers',
        'Daily active users must be a non-negative safe integer.',
      );
    }
  }

  if (requestsPerUserPerDay !== undefined && requestsPerUserPerDay < 0) {
    addError(
      errors,
      'requestsPerUserPerDay',
      'Requests per user per day cannot be negative.',
    );
  }

  if (
    dataTransferredPerRequestBytes !== undefined &&
    dataTransferredPerRequestBytes < 0
  ) {
    addError(
      errors,
      'dataTransferredPerRequestBytes',
      'Transferred data per request cannot be negative.',
    );
  }

  if (readRatio !== undefined && readRatio < 0) {
    addError(errors, 'readRatio', 'Read ratio cannot be negative.');
  }

  if (writeRatio !== undefined && writeRatio < 0) {
    addError(errors, 'writeRatio', 'Write ratio cannot be negative.');
  }

  if (
    readRatio !== undefined &&
    writeRatio !== undefined &&
    readRatio === 0 &&
    writeRatio === 0
  ) {
    const message = 'At least one read/write ratio must be greater than zero.';
    addError(errors, 'readRatio', message);
    addError(errors, 'writeRatio', message);
  }

  if (peakMultiplier !== undefined && peakMultiplier < 1) {
    addError(errors, 'peakMultiplier', 'Peak multiplier must be at least 1.');
  }

  if (cacheHitRate !== undefined && (cacheHitRate < 0 || cacheHitRate > 1)) {
    addError(errors, 'cacheHitRate', 'Cache hit rate must be between 0 and 1.');
  }

  if (storedBytesPerWrite !== undefined && storedBytesPerWrite < 0) {
    addError(
      errors,
      'storedBytesPerWrite',
      'Stored data per write cannot be negative.',
    );
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  // All required values have been checked above; the guards preserve soundness
  // when this function receives an arbitrary runtime object.
  if (
    dailyActiveUsers === undefined ||
    requestsPerUserPerDay === undefined ||
    dataTransferredPerRequestBytes === undefined ||
    readRatio === undefined ||
    writeRatio === undefined ||
    peakMultiplier === undefined ||
    cacheHitRate === undefined ||
    storedBytesPerWrite === undefined
  ) {
    return {
      valid: false,
      errors: { workload: 'One or more required workload values are missing.' },
    };
  }

  const normalizedInput: NormalizedWorkloadInput = {
    dailyActiveUsers,
    requestsPerUserPerDay,
    dataTransferredPerRequestBytes,
    readRatio,
    writeRatio,
    peakMultiplier,
    cacheHitRate,
    storedBytesPerWrite,
  };

  return { valid: true, data: normalizedInput };
}
