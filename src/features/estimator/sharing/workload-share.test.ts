import { describe, expect, it } from 'vitest';
import { createInitialWorkloadFormValues } from '../model/workload-form';
import {
  createWorkloadShareUrl,
  readWorkloadShare,
  WORKLOAD_SHARE_QUERY_KEY,
  WORKLOAD_SHARE_VERSION,
} from './workload-share';
import type { WorkloadFormValues } from '../model/workload-form';

function createPayload(
  values: WorkloadFormValues,
  version = 1,
  scaleFactor = 2,
): string {
  const envelope = { version, values, scaleFactor };
  return `?${new URLSearchParams({
    [WORKLOAD_SHARE_QUERY_KEY]: JSON.stringify(envelope),
  }).toString()}`;
}

describe('workload share URL contract', () => {
  it('round-trips every workload assumption and selected scale without changing units', () => {
    const values: WorkloadFormValues = {
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '2450000',
      requestsPerUserPerDay: '18.5',
      payloadSize: '512',
      payloadSizeUnit: 'B',
      readWriteRatio: '8.5:1.5',
      peakMultiplier: '4.25',
      cacheHitRatePercent: '92.5',
      useSeparateStoredSize: 'true',
      storedDataPerWrite: '2.75',
      storedDataUnit: 'KB',
    };

    const created = createWorkloadShareUrl(
      'https://roundquanta.example/estimate?source=docs#results',
      values,
      5,
    );

    expect(created.ok).toBe(true);

    if (!created.ok) {
      throw new Error(created.message);
    }

    const url = new URL(created.url);
    const restored = readWorkloadShare(url.search);

    expect(url.searchParams.getAll(WORKLOAD_SHARE_QUERY_KEY)).toHaveLength(1);
    expect(url.searchParams.has('source')).toBe(false);
    expect(url.hash).toBe('');
    expect(restored).toEqual({ status: 'loaded', values, scaleFactor: 5 });
  });

  it('overwrites an older workload parameter rather than creating duplicates', () => {
    const values = createInitialWorkloadFormValues();
    const first = createWorkloadShareUrl('https://roundquanta.example/?rq=old', values);

    expect(first.ok).toBe(true);

    if (!first.ok) {
      throw new Error(first.message);
    }

    expect(new URL(first.url).searchParams.getAll('rq')).toHaveLength(1);
  });

  it('rejects unsupported scale factors before creating a share URL', () => {
    expect(
      createWorkloadShareUrl(
        'https://roundquanta.example/',
        createInitialWorkloadFormValues(),
        3 as never,
      ),
    ).toMatchObject({ ok: false });
  });

  it('does not create a share URL for invalid or partially edited forms', () => {
    const values = {
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '',
    };

    expect(
      createWorkloadShareUrl('https://roundquanta.example/', values),
    ).toMatchObject({ ok: false });
  });

  it('rejects non-HTTP protocols and malformed base URLs', () => {
    const values = createInitialWorkloadFormValues();

    expect(createWorkloadShareUrl('javascript:alert(1)', values)).toMatchObject({
      ok: false,
    });
    expect(createWorkloadShareUrl('not a url', values)).toMatchObject({
      ok: false,
    });
    expect(
      createWorkloadShareUrl('https://user:password@roundquanta.example/', values),
    ).toMatchObject({ ok: false });
  });

  it('returns absent when the URL does not contain a RoundQuanta payload', () => {
    expect(readWorkloadShare('?source=docs')).toEqual({ status: 'absent' });
  });

  it('rejects malformed JSON without throwing', () => {
    expect(readWorkloadShare('?rq=%7Bnot-json')).toMatchObject({
      status: 'invalid',
    });
  });

  it('rejects duplicate workload parameters', () => {
    expect(readWorkloadShare('?rq=%7B%7D&rq=%7B%7D')).toMatchObject({
      status: 'invalid',
      message: expect.stringMatching(/duplicate/i),
    });
  });

  it('rejects unsupported share format versions', () => {
    expect(
      readWorkloadShare(createPayload(createInitialWorkloadFormValues(), 99)),
    ).toMatchObject({
      status: 'invalid',
      message: expect.stringMatching(/unsupported format version/i),
    });
  });

  it('rejects structurally incomplete or unexpected payload fields', () => {
    const payload = JSON.stringify({
      version: WORKLOAD_SHARE_VERSION,
      values: { dailyActiveUsers: '1000' },
      scaleFactor: 2,
    });

    expect(
      readWorkloadShare(`?${new URLSearchParams({ rq: payload }).toString()}`),
    ).toMatchObject({ status: 'invalid' });
  });

  it('rejects structurally valid but domain-invalid workload assumptions', () => {
    const values = {
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '-1',
    };

    expect(readWorkloadShare(createPayload(values))).toMatchObject({
      status: 'invalid',
      message: expect.stringMatching(/invalid workload assumptions/i),
    });
  });

  it('rejects unsupported scale factors from untrusted payloads', () => {
    expect(
      readWorkloadShare(createPayload(createInitialWorkloadFormValues(), 1, 4)),
    ).toMatchObject({ status: 'invalid' });
  });

  it('rejects a query string that exceeds the supported URL length', () => {
    expect(readWorkloadShare(`?source=${'a'.repeat(4_100)}`)).toMatchObject({
      status: 'invalid',
    });
  });

  it('rejects oversized payloads before parsing them', () => {
    const oversized = 'a'.repeat(1_801);

    expect(
      readWorkloadShare(`?${new URLSearchParams({ rq: oversized }).toString()}`),
    ).toMatchObject({ status: 'invalid' });
  });
});
