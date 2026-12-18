import { DAYS_PER_YEAR, SECONDS_PER_DAY } from './constants';
import { validateWorkloadInput } from './validation';
import type { NormalizedWorkloadInput, WorkloadMetrics } from './types';

function getRatioFractions(
  readRatio: number,
  writeRatio: number,
): { readFraction: number; writeFraction: number } {
  // Scale first to avoid overflowing when two individually finite weights are added.
  const scale = Math.max(readRatio, writeRatio);
  const scaledReadRatio = readRatio / scale;
  const scaledWriteRatio = writeRatio / scale;
  const scaledTotal = scaledReadRatio + scaledWriteRatio;

  return {
    readFraction: scaledReadRatio / scaledTotal,
    writeFraction: scaledWriteRatio / scaledTotal,
  };
}

/**
 * Calculates the base workload estimates from validated assumptions.
 *
 * This function is deterministic and has no dependency on React, the DOM, or
 * browser state. It validates at runtime as a boundary safeguard even though
 * its TypeScript contract expects a normalized input.
 */
export function calculateWorkload(input: NormalizedWorkloadInput): WorkloadMetrics {
  const validation = validateWorkloadInput(input);

  if (!validation.valid) {
    const details = Object.values(validation.errors).join(' ');
    throw new TypeError(`Cannot calculate an invalid workload: ${details}`);
  }

  const workload = validation.data;
  const { readFraction, writeFraction } = getRatioFractions(
    workload.readRatio,
    workload.writeRatio,
  );

  const dailyRequests = workload.dailyActiveUsers * workload.requestsPerUserPerDay;
  const averageRps = dailyRequests / SECONDS_PER_DAY;
  const averageReadRps = averageRps * readFraction;
  const averageWriteRps = averageRps * writeFraction;
  const peakRps = averageRps * workload.peakMultiplier;
  const peakReadRps = peakRps * readFraction;
  const peakWriteRps = peakRps * writeFraction;
  const averageBandwidthBytesPerSecond =
    averageRps * workload.dataTransferredPerRequestBytes;
  const peakBandwidthBytesPerSecond = peakRps * workload.dataTransferredPerRequestBytes;
  const dailyWrites = dailyRequests * writeFraction;
  const annualStorageBytes = dailyWrites * workload.storedBytesPerWrite * DAYS_PER_YEAR;

  const metrics: WorkloadMetrics = {
    dailyRequests,
    readRequestFraction: readFraction,
    writeRequestFraction: writeFraction,
    averageRps,
    averageReadRps,
    averageWriteRps,
    peakRps,
    peakReadRps,
    peakWriteRps,
    averageBandwidthBytesPerSecond,
    peakBandwidthBytesPerSecond,
    annualStorageBytes,
  };

  const supportedResults = Object.values(metrics);

  if (!supportedResults.every(Number.isFinite)) {
    throw new RangeError(
      'The calculated workload exceeds the supported numeric range.',
    );
  }

  return metrics;
}
