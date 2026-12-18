import { describe, expect, it } from 'vitest';
import {
  DEFAULT_WORKLOAD_INPUT,
  calculateCacheImpact,
  calculateScaleComparison,
  calculateWorkload,
  validateWorkloadInput,
} from '../index';

describe('estimator domain public API', () => {
  it('exposes the stable entry points required by the application layer', () => {
    expect(DEFAULT_WORKLOAD_INPUT.dailyActiveUsers).toBe(1_000_000);
    expect(typeof validateWorkloadInput).toBe('function');
    expect(typeof calculateWorkload).toBe('function');
    expect(typeof calculateCacheImpact).toBe('function');
    expect(typeof calculateScaleComparison).toBe('function');
  });
});
