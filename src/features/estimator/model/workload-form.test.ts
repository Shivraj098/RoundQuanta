import { describe, expect, it } from 'vitest';
import { createInitialWorkloadFormValues, evaluateWorkloadForm } from './workload-form';

describe('workload form adapter', () => {
  it('starts from the documented reference workload and explicit defaults', () => {
    expect(createInitialWorkloadFormValues()).toEqual({
      dailyActiveUsers: '1000000',
      requestsPerUserPerDay: '20',
      payloadSize: '1',
      payloadSizeUnit: 'KB',
      readWriteRatio: '9:1',
      peakMultiplier: '3',
      cacheHitRatePercent: '0',
      useSeparateStoredSize: 'false',
      storedDataPerWrite: '1',
      storedDataUnit: 'KB',
    });
  });

  it('converts the form values into validated domain input and cache impact', () => {
    const evaluation = evaluateWorkloadForm(createInitialWorkloadFormValues());

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected the reference workload to be valid.');
    }

    expect(evaluation.input.dataTransferredPerRequestBytes).toBe(1_000);
    expect(evaluation.input.storedBytesPerWrite).toBe(1_000);
    expect(evaluation.input.cacheHitRate).toBe(0);
    expect(evaluation.metrics.dailyRequests).toBe(20_000_000);
    expect(evaluation.metrics.averageRps).toBeCloseTo(231.48148148, 7);
    expect(evaluation.cacheImpact.averageCacheServedReadRps).toBe(0);
    expect(evaluation.cacheImpact.averageOriginReadRps).toBeCloseTo(208.33333333, 7);
    expect(evaluation.storageSizeMode).toBe('inherited-payload');
  });

  it('supports decimal payload sizes and megabyte units', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      payloadSize: '1.5',
      payloadSizeUnit: 'MB',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected the payload size to be valid.');
    }

    expect(evaluation.input.dataTransferredPerRequestBytes).toBe(1_500_000);
    expect(evaluation.input.storedBytesPerWrite).toBe(1_500_000);
  });

  it('preserves byte-sized payload values without applying a unit multiplier', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      payloadSize: '512',
      payloadSizeUnit: 'B',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected a byte-sized payload to be valid.');
    }

    expect(evaluation.input.dataTransferredPerRequestBytes).toBe(512);
  });

  it('accepts ratios with whitespace and decimal weights', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      readWriteRatio: ' 0.9 : 0.1 ',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected the ratio to be valid.');
    }

    expect(evaluation.metrics.averageReadRps).toBeCloseTo(
      evaluation.metrics.averageRps * 0.9,
      10,
    );
  });

  it('converts a percentage cache hit rate to the domain fraction', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      cacheHitRatePercent: '95',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected a 95 percent cache scenario to be valid.');
    }

    expect(evaluation.input.cacheHitRate).toBe(0.95);
    expect(evaluation.cacheImpact.averageCacheServedReadRps).toBeCloseTo(
      197.91666667,
      7,
    );
    expect(evaluation.cacheImpact.averageOriginReadRps).toBeCloseTo(10.41666667, 7);
    expect(evaluation.metrics.averageBandwidthBytesPerSecond).toBeCloseTo(
      231_481.48148,
      5,
    );
  });

  it('supports fractional cache hit-rate percentages', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      cacheHitRatePercent: '95.5',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected a fractional cache hit rate to be valid.');
    }

    expect(evaluation.input.cacheHitRate).toBe(0.955);
  });

  it.each(['-1', '100.01', ''])('rejects an invalid cache percentage: %s', (value) => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      cacheHitRatePercent: value,
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected an invalid cache percentage to be rejected.');
    }

    expect(evaluation.errors.cacheHitRatePercent).toMatch(/0 and 100 percent/);
  });

  it('uses a separate stored size per write when the override is enabled', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      useSeparateStoredSize: 'true',
      storedDataPerWrite: '2',
      storedDataUnit: 'KB',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('Expected a separate stored-size assumption to be valid.');
    }

    expect(evaluation.input.dataTransferredPerRequestBytes).toBe(1_000);
    expect(evaluation.input.storedBytesPerWrite).toBe(2_000);
    expect(evaluation.metrics.annualStorageBytes).toBeCloseTo(1_460_000_000_000, 0);
    expect(evaluation.metrics.averageBandwidthBytesPerSecond).toBeCloseTo(
      231_481.48148,
      5,
    );
    expect(evaluation.storageSizeMode).toBe('separate-per-write');
  });

  it('ignores a dormant storage override while the override control is disabled', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      useSeparateStoredSize: 'false',
      storedDataPerWrite: '',
    });

    expect(evaluation.valid).toBe(true);

    if (!evaluation.valid) {
      throw new Error('A disabled optional field must not invalidate the form.');
    }

    expect(evaluation.input.storedBytesPerWrite).toBe(1_000);
    expect(evaluation.storageSizeMode).toBe('inherited-payload');
  });

  it('rejects an invalid active stored-size override', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      useSeparateStoredSize: 'true',
      storedDataPerWrite: '-1',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected a negative stored size to be invalid.');
    }

    expect(evaluation.errors.storedDataPerWrite).toMatch(/cannot be negative/);
  });

  it('rejects an empty numeric field instead of treating it as zero', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected an empty DAU field to be invalid.');
    }

    expect(evaluation.errors.dailyActiveUsers).toBeDefined();
  });

  it('rejects negative request counts and payload sizes at the form boundary', () => {
    const negativeRequests = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      requestsPerUserPerDay: '-1',
    });
    const negativePayload = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      payloadSize: '-1',
    });

    expect(negativeRequests.valid).toBe(false);
    expect(negativePayload.valid).toBe(false);

    if (negativeRequests.valid || negativePayload.valid) {
      throw new Error('Expected negative workload values to be invalid.');
    }

    expect(negativeRequests.errors.requestsPerUserPerDay).toBeDefined();
    expect(negativePayload.errors.payloadSize).toBeDefined();
  });

  it('rejects malformed read-to-write ratios with a field-specific message', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      readWriteRatio: 'nine to one',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected a malformed ratio to be invalid.');
    }

    expect(evaluation.errors.readWriteRatio).toMatch(/such as 9:1/);
  });

  it('rejects ratios whose weights are both zero', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      readWriteRatio: '0:0',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected a zero-to-zero ratio to be invalid.');
    }

    expect(evaluation.errors.readWriteRatio).toBeDefined();
  });

  it('rejects a peak multiplier below one', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      peakMultiplier: '0.5',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected a peak multiplier below one to be invalid.');
    }

    expect(evaluation.errors.peakMultiplier).toMatch(/at least 1/);
  });

  it('returns a form-level error when finite inputs overflow a derived result', () => {
    const evaluation = evaluateWorkloadForm({
      ...createInitialWorkloadFormValues(),
      dailyActiveUsers: '9007199254740991',
      requestsPerUserPerDay: '1e308',
    });

    expect(evaluation.valid).toBe(false);

    if (evaluation.valid) {
      throw new Error('Expected overflowing assumptions to be rejected.');
    }

    expect(evaluation.errors.form).toBeDefined();
  });
});
