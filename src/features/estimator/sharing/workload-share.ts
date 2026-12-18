import { evaluateWorkloadForm } from '../model/workload-form';
import type { WorkloadFormValues } from '../model/workload-form';
import type { ScaleFactor } from '../../../domain/estimator';

/** Query key reserved for RoundQuanta's versioned workload payload. */
export const WORKLOAD_SHARE_QUERY_KEY = 'rq';

/** Increment this when the serialized payload contract changes incompatibly. */
export const WORKLOAD_SHARE_VERSION = 1 as const;

/** Keep shared URLs comfortably below common proxy and messaging URL limits. */
const MAX_SHARE_PAYLOAD_LENGTH = 1_800;
const MAX_SHARE_URL_LENGTH = 4_096;
const MAX_SHARE_SEARCH_LENGTH = 4_096;
const MAX_FORM_VALUE_LENGTH = 64;
const DEFAULT_SHARED_SCALE_FACTOR: ScaleFactor = 2;

const FORM_VALUE_KEYS = [
  'dailyActiveUsers',
  'requestsPerUserPerDay',
  'payloadSize',
  'payloadSizeUnit',
  'readWriteRatio',
  'peakMultiplier',
  'cacheHitRatePercent',
  'useSeparateStoredSize',
  'storedDataPerWrite',
  'storedDataUnit',
] as const satisfies readonly (keyof WorkloadFormValues)[];

const SIZE_UNITS = new Set(['B', 'KB', 'MB']);

interface WorkloadShareEnvelopeV1 {
  readonly version: typeof WORKLOAD_SHARE_VERSION;
  readonly values: WorkloadFormValues;
  readonly scaleFactor: ScaleFactor;
}

export type WorkloadShareReadResult =
  | { readonly status: 'absent' }
  | {
      readonly status: 'loaded';
      readonly values: WorkloadFormValues;
      readonly scaleFactor: ScaleFactor;
    }
  | {
      readonly status: 'invalid';
      readonly message: string;
    };

export type WorkloadShareUrlResult =
  | { readonly ok: true; readonly url: string }
  | { readonly ok: false; readonly message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  expectedKeys: readonly string[],
): boolean {
  const actualKeys = Object.keys(value).sort();
  const sortedExpectedKeys = [...expectedKeys].sort();

  return (
    actualKeys.length === sortedExpectedKeys.length &&
    actualKeys.every((key, index) => key === sortedExpectedKeys[index])
  );
}

function isWorkloadFormValues(value: unknown): value is WorkloadFormValues {
  if (!isRecord(value) || !hasExactKeys(value, FORM_VALUE_KEYS)) {
    return false;
  }

  for (const key of FORM_VALUE_KEYS) {
    const fieldValue = value[key];

    if (typeof fieldValue !== 'string' || fieldValue.length > MAX_FORM_VALUE_LENGTH) {
      return false;
    }
  }

  return (
    SIZE_UNITS.has(value.payloadSizeUnit as string) &&
    SIZE_UNITS.has(value.storedDataUnit as string) &&
    (value.useSeparateStoredSize === 'true' || value.useSeparateStoredSize === 'false')
  );
}

function isScaleFactor(value: unknown): value is ScaleFactor {
  return value === 2 || value === 5 || value === 10;
}

function isWorkloadShareEnvelope(value: unknown): value is WorkloadShareEnvelopeV1 {
  return (
    isRecord(value) &&
    hasExactKeys(value, ['version', 'values', 'scaleFactor']) &&
    value.version === WORKLOAD_SHARE_VERSION &&
    isWorkloadFormValues(value.values) &&
    isScaleFactor(value.scaleFactor)
  );
}

/**
 * Creates a portable URL containing only validated workload assumptions.
 * Existing query parameters and fragments are removed to avoid copying transient
 * tokens or unrelated URL state into a link intended for sharing.
 * Invalid or partially edited forms are deliberately not shareable.
 */
export function createWorkloadShareUrl(
  baseUrl: string,
  values: WorkloadFormValues,
  scaleFactor: ScaleFactor = DEFAULT_SHARED_SCALE_FACTOR,
): WorkloadShareUrlResult {
  const evaluation = evaluateWorkloadForm(values);

  if (!evaluation.valid) {
    return {
      ok: false,
      message: 'Correct the workload assumptions before creating a share link.',
    };
  }

  if (!isScaleFactor(scaleFactor)) {
    return {
      ok: false,
      message: 'Choose a supported 2×, 5×, or 10× scale scenario before sharing.',
    };
  }

  const envelope: WorkloadShareEnvelopeV1 = {
    version: WORKLOAD_SHARE_VERSION,
    scaleFactor,
    values: {
      dailyActiveUsers: values.dailyActiveUsers,
      requestsPerUserPerDay: values.requestsPerUserPerDay,
      payloadSize: values.payloadSize,
      payloadSizeUnit: values.payloadSizeUnit,
      readWriteRatio: values.readWriteRatio,
      peakMultiplier: values.peakMultiplier,
      cacheHitRatePercent: values.cacheHitRatePercent,
      useSeparateStoredSize: values.useSeparateStoredSize,
      storedDataPerWrite: values.storedDataPerWrite,
      storedDataUnit: values.storedDataUnit,
    },
  };
  const payload = JSON.stringify(envelope);

  if (payload.length > MAX_SHARE_PAYLOAD_LENGTH) {
    return {
      ok: false,
      message: 'These assumptions are too large to fit in a shareable URL.',
    };
  }

  try {
    const url = new URL(baseUrl);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return {
        ok: false,
        message: 'Share links require an HTTP or HTTPS page URL.',
      };
    }

    if (url.username || url.password) {
      return {
        ok: false,
        message: 'Share links cannot contain URL credentials.',
      };
    }

    // Do not propagate unrelated query parameters or fragments. They may hold
    // temporary state or credentials that should not travel with a shared link.
    url.search = '';
    url.hash = '';
    url.searchParams.set(WORKLOAD_SHARE_QUERY_KEY, payload);

    const serializedUrl = url.toString();

    if (serializedUrl.length > MAX_SHARE_URL_LENGTH) {
      return {
        ok: false,
        message: 'The page URL is too long to create a reliable share link.',
      };
    }

    return { ok: true, url: serializedUrl };
  } catch {
    return {
      ok: false,
      message: 'A valid page URL is required to create a share link.',
    };
  }
}

/**
 * Restores a versioned workload payload from location.search.
 * The payload is untrusted input and is structurally checked and domain-validated
 * before it is returned to the application.
 */
export function readWorkloadShare(search: string): WorkloadShareReadResult {
  if (search.length > MAX_SHARE_SEARCH_LENGTH) {
    return {
      status: 'invalid',
      message:
        'This share URL is too long to process safely. Start with the example workload.',
    };
  }

  // URLSearchParams intentionally tolerates malformed percent escapes. JSON and
  // domain validation below remain the authoritative payload checks.
  const parameters = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  );
  const payloads = parameters.getAll(WORKLOAD_SHARE_QUERY_KEY);

  if (payloads.length === 0) {
    return { status: 'absent' };
  }

  if (payloads.length !== 1) {
    return {
      status: 'invalid',
      message:
        'This share link contains duplicate workload data. Start with the example workload.',
    };
  }

  const payload = payloads[0];

  if (!payload || payload.length > MAX_SHARE_PAYLOAD_LENGTH) {
    return {
      status: 'invalid',
      message:
        'This share link is empty or exceeds the supported size. Start with the example workload.',
    };
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(payload);
  } catch {
    return {
      status: 'invalid',
      message: 'This share link is malformed. Start with the example workload.',
    };
  }

  if (!isRecord(parsed) || typeof parsed.version !== 'number') {
    return {
      status: 'invalid',
      message: 'This share link does not contain a supported workload format.',
    };
  }

  if (parsed.version !== WORKLOAD_SHARE_VERSION) {
    return {
      status: 'invalid',
      message:
        'This share link uses an unsupported format version. Update RoundQuanta or start with the example workload.',
    };
  }

  if (!isWorkloadShareEnvelope(parsed)) {
    return {
      status: 'invalid',
      message: 'This share link contains incomplete or unsupported workload fields.',
    };
  }

  const evaluation = evaluateWorkloadForm(parsed.values);

  if (!evaluation.valid) {
    return {
      status: 'invalid',
      message:
        'This share link contains invalid workload assumptions. Start with the example workload.',
    };
  }

  return {
    status: 'loaded',
    values: { ...parsed.values },
    scaleFactor: parsed.scaleFactor,
  };
}
