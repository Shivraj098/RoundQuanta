import {
  BITS_PER_BYTE,
  BYTES_PER_GIGABYTE,
  BYTES_PER_KILOBYTE,
  BYTES_PER_MEGABYTE,
} from './constants';

function assertFiniteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, non-negative number.`);
  }
}

function assertFiniteResult(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`${label} exceeds the supported numeric range.`);
  }

  return value;
}

export function kilobytesToBytes(kilobytes: number): number {
  assertFiniteNonNegative(kilobytes, 'Kilobytes');
  return assertFiniteResult(kilobytes * BYTES_PER_KILOBYTE, 'Byte conversion');
}

export function megabytesToBytes(megabytes: number): number {
  assertFiniteNonNegative(megabytes, 'Megabytes');
  return assertFiniteResult(megabytes * BYTES_PER_MEGABYTE, 'Byte conversion');
}

export function gigabytesToBytes(gigabytes: number): number {
  assertFiniteNonNegative(gigabytes, 'Gigabytes');
  return assertFiniteResult(gigabytes * BYTES_PER_GIGABYTE, 'Byte conversion');
}

export function bytesToKilobytes(bytes: number): number {
  assertFiniteNonNegative(bytes, 'Bytes');
  return bytes / BYTES_PER_KILOBYTE;
}

export function bytesToMegabytes(bytes: number): number {
  assertFiniteNonNegative(bytes, 'Bytes');
  return bytes / BYTES_PER_MEGABYTE;
}

export function bytesToGigabytes(bytes: number): number {
  assertFiniteNonNegative(bytes, 'Bytes');
  return bytes / BYTES_PER_GIGABYTE;
}

export function bytesPerSecondToBitsPerSecond(bytesPerSecond: number): number {
  assertFiniteNonNegative(bytesPerSecond, 'Bytes per second');
  return assertFiniteResult(bytesPerSecond * BITS_PER_BYTE, 'Bit-rate conversion');
}

export function bytesPerSecondToKilobitsPerSecond(bytesPerSecond: number): number {
  assertFiniteNonNegative(bytesPerSecond, 'Bytes per second');
  // 1 kbit/s equals 125 decimal bytes/s. Divide directly to avoid an
  // unnecessary intermediate multiplication that could overflow.
  return bytesPerSecond / 125;
}

export function bytesPerSecondToMegabitsPerSecond(bytesPerSecond: number): number {
  assertFiniteNonNegative(bytesPerSecond, 'Bytes per second');
  // 1 Mbit/s equals 125,000 decimal bytes/s.
  return bytesPerSecond / 125_000;
}
