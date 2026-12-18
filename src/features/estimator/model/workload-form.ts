import {
  BYTES_PER_KILOBYTE,
  BYTES_PER_MEGABYTE,
  DEFAULT_WORKLOAD_INPUT,
} from '../../../domain/estimator/constants';
import { calculateCacheImpact } from '../../../domain/estimator/cache';
import { calculateWorkload } from '../../../domain/estimator/calculations';
import type {
  CacheImpactMetrics,
  NormalizedWorkloadInput,
  WorkloadInput,
  WorkloadMetrics,
  WorkloadValidationErrors,
} from '../../../domain/estimator/types';
import { validateWorkloadInput } from '../../../domain/estimator/validation';

/** Units offered by the workload form. Domain calculations always receive bytes. */
export type PayloadSizeUnit = 'B' | 'KB' | 'MB';
export type StoredSizeMode = 'inherited-payload' | 'separate-per-write';

/**
 * Form values remain strings so partially typed values (including an empty
 * field) are preserved without coercing them to zero or NaN in React state.
 * The checkbox is represented as a string to keep the controlled field-change
 * contract uniform; it is converted to a boolean at this adapter boundary.
 */
export interface WorkloadFormValues {
  readonly dailyActiveUsers: string;
  readonly requestsPerUserPerDay: string;
  readonly payloadSize: string;
  readonly payloadSizeUnit: PayloadSizeUnit;
  readonly readWriteRatio: string;
  readonly peakMultiplier: string;
  readonly cacheHitRatePercent: string;
  readonly useSeparateStoredSize: 'true' | 'false';
  readonly storedDataPerWrite: string;
  readonly storedDataUnit: PayloadSizeUnit;
}

export type WorkloadFormField =
  | 'dailyActiveUsers'
  | 'requestsPerUserPerDay'
  | 'payloadSize'
  | 'payloadSizeUnit'
  | 'readWriteRatio'
  | 'peakMultiplier'
  | 'cacheHitRatePercent'
  | 'useSeparateStoredSize'
  | 'storedDataPerWrite'
  | 'storedDataUnit';

export type WorkloadFormErrors = Partial<
  Record<
    | Exclude<
        WorkloadFormField,
        'payloadSizeUnit' | 'useSeparateStoredSize' | 'storedDataUnit'
      >
    | 'form',
    string
  >
>;

export type WorkloadFormEvaluation =
  | {
      readonly valid: true;
      readonly input: NormalizedWorkloadInput;
      readonly metrics: WorkloadMetrics;
      readonly cacheImpact: CacheImpactMetrics;
      readonly storageSizeMode: StoredSizeMode;
    }
  | {
      readonly valid: false;
      readonly errors: WorkloadFormErrors;
    };

const PAYLOAD_UNIT_MULTIPLIERS: Readonly<Record<PayloadSizeUnit, number>> = {
  B: 1,
  KB: BYTES_PER_KILOBYTE,
  MB: BYTES_PER_MEGABYTE,
};

const RATIO_PATTERN =
  /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*:\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/;

function parseNumber(value: string): number {
  const trimmed = value.trim();

  // Number('') returns zero. Empty fields must remain invalid instead.
  return trimmed.length === 0 ? Number.NaN : Number(trimmed);
}

function parseReadWriteRatio(
  value: string,
): { readonly readRatio: number; readonly writeRatio: number } | undefined {
  const match = RATIO_PATTERN.exec(value.trim());

  if (!match) {
    return undefined;
  }

  return {
    readRatio: Number(match[1]),
    writeRatio: Number(match[2]),
  };
}

function mapValidationErrors(
  errors: WorkloadValidationErrors,
  ratioWasParsed: boolean,
): WorkloadFormErrors {
  const mapped: WorkloadFormErrors = {};

  if (errors.dailyActiveUsers) {
    mapped.dailyActiveUsers = errors.dailyActiveUsers;
  }

  if (errors.requestsPerUserPerDay) {
    mapped.requestsPerUserPerDay = errors.requestsPerUserPerDay;
  }

  if (errors.dataTransferredPerRequestBytes) {
    mapped.payloadSize = errors.dataTransferredPerRequestBytes;
  }

  if (errors.readRatio || errors.writeRatio || !ratioWasParsed) {
    mapped.readWriteRatio =
      'Enter a ratio such as 9:1. Both weights must be non-negative, and at least one must be greater than zero.';
  }

  if (errors.peakMultiplier) {
    mapped.peakMultiplier = errors.peakMultiplier;
  }

  if (errors.cacheHitRate) {
    mapped.cacheHitRatePercent = 'Cache hit rate must be between 0 and 100 percent.';
  }

  if (errors.storedBytesPerWrite) {
    mapped.storedDataPerWrite = errors.storedBytesPerWrite;
  }

  return mapped;
}

/**
 * Builds form state from the canonical example workload. The sample is not a
 * production benchmark; it is a reproducible starting point for exploration.
 */
export function createInitialWorkloadFormValues(): WorkloadFormValues {
  const defaultPayloadInKilobytes =
    DEFAULT_WORKLOAD_INPUT.dataTransferredPerRequestBytes / BYTES_PER_KILOBYTE;
  const defaultStoredDataInKilobytes =
    DEFAULT_WORKLOAD_INPUT.storedBytesPerWrite / BYTES_PER_KILOBYTE;

  return {
    dailyActiveUsers: String(DEFAULT_WORKLOAD_INPUT.dailyActiveUsers),
    requestsPerUserPerDay: String(DEFAULT_WORKLOAD_INPUT.requestsPerUserPerDay),
    payloadSize: String(defaultPayloadInKilobytes),
    payloadSizeUnit: 'KB',
    readWriteRatio: `${DEFAULT_WORKLOAD_INPUT.readRatio}:${DEFAULT_WORKLOAD_INPUT.writeRatio}`,
    peakMultiplier: String(DEFAULT_WORKLOAD_INPUT.peakMultiplier),
    cacheHitRatePercent: String(DEFAULT_WORKLOAD_INPUT.cacheHitRate * 100),
    useSeparateStoredSize: 'false',
    storedDataPerWrite: String(defaultStoredDataInKilobytes),
    storedDataUnit: 'KB',
  };
}

/**
 * Adapts editable strings into the domain input contract, validates the
 * boundary, and calculates metrics only when every active assumption is valid.
 *
 * When the separate storage control is disabled, storedBytesPerWrite is
 * deliberately omitted so the domain validator applies its documented
 * transferred-payload fallback. When enabled, the explicit stored size is sent.
 */
export function evaluateWorkloadForm(
  values: WorkloadFormValues,
): WorkloadFormEvaluation {
  const ratio = parseReadWriteRatio(values.readWriteRatio);
  const payloadSize = parseNumber(values.payloadSize);
  const dataTransferredPerRequestBytes =
    payloadSize * PAYLOAD_UNIT_MULTIPLIERS[values.payloadSizeUnit];
  const cacheHitRate = parseNumber(values.cacheHitRatePercent) / 100;
  const usesSeparateStoredSize = values.useSeparateStoredSize === 'true';
  const candidate: WorkloadInput = {
    dailyActiveUsers: parseNumber(values.dailyActiveUsers),
    requestsPerUserPerDay: parseNumber(values.requestsPerUserPerDay),
    dataTransferredPerRequestBytes,
    readRatio: ratio?.readRatio ?? Number.NaN,
    writeRatio: ratio?.writeRatio ?? Number.NaN,
    peakMultiplier: parseNumber(values.peakMultiplier),
    cacheHitRate,
    ...(usesSeparateStoredSize
      ? {
          storedBytesPerWrite:
            parseNumber(values.storedDataPerWrite) *
            PAYLOAD_UNIT_MULTIPLIERS[values.storedDataUnit],
        }
      : {}),
  };

  const validation = validateWorkloadInput(candidate);

  if (!validation.valid) {
    return {
      valid: false,
      errors: mapValidationErrors(validation.errors, ratio !== undefined),
    };
  }

  try {
    const metrics = calculateWorkload(validation.data);
    const cacheImpact = calculateCacheImpact(metrics, validation.data.cacheHitRate);

    return {
      valid: true,
      input: validation.data,
      metrics,
      cacheImpact,
      storageSizeMode: usesSeparateStoredSize
        ? 'separate-per-write'
        : 'inherited-payload',
    };
  } catch (error) {
    return {
      valid: false,
      errors: {
        form:
          error instanceof Error
            ? error.message
            : 'These assumptions exceed the supported calculation range.',
      },
    };
  }
}
