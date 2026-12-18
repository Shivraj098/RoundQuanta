const DECIMAL_BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'] as const;

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

const fractionalNumberFormatter = new Intl.NumberFormat('en-US', {
  maximumSignificantDigits: 4,
});

const scientificNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'scientific',
  maximumSignificantDigits: 4,
});

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

function assertFiniteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${label} must be a finite, non-negative number.`);
  }
}

/**
 * Keeps small non-zero rates visible with four significant digits. Values below
 * 1e-6 use scientific notation to avoid long strings of leading zeroes; values
 * at or above one retain the established two-decimal presentation.
 */
export function formatNumber(value: number): string {
  assertFiniteNonNegative(value, 'Value');

  if (value === 0) {
    return '0';
  }

  if (value < 1) {
    return value < 0.000001
      ? scientificNumberFormatter.format(value)
      : fractionalNumberFormatter.format(value);
  }

  return numberFormatter.format(value);
}

export function formatCompactNumber(value: number): string {
  assertFiniteNonNegative(value, 'Value');

  return value < 1_000 ? formatNumber(value) : compactNumberFormatter.format(value);
}

/** Formats decimal bytes using SI units (1 KB = 1,000 bytes). */
export function formatBytes(bytes: number): string {
  assertFiniteNonNegative(bytes, 'Bytes');

  if (bytes === 0) {
    return '0 B';
  }

  let scaledValue = bytes;
  let unitIndex = 0;

  while (scaledValue >= 1_000 && unitIndex < DECIMAL_BYTE_UNITS.length - 1) {
    scaledValue /= 1_000;
    unitIndex += 1;
  }

  const unit = DECIMAL_BYTE_UNITS[unitIndex] ?? 'EB';
  return `${formatNumber(scaledValue)} ${unit}`;
}

/**
 * Formats payload throughput as a network bit rate. The direct byte-rate
 * thresholds avoid multiplying very large finite byte rates by eight.
 */
export function formatBandwidth(bytesPerSecond: number): string {
  assertFiniteNonNegative(bytesPerSecond, 'Bandwidth');

  if (bytesPerSecond >= 125_000_000_000) {
    return `${formatNumber(bytesPerSecond / 125_000_000_000)} Tbps`;
  }

  if (bytesPerSecond >= 125_000_000) {
    return `${formatNumber(bytesPerSecond / 125_000_000)} Gbps`;
  }

  if (bytesPerSecond >= 125_000) {
    return `${formatNumber(bytesPerSecond / 125_000)} Mbps`;
  }

  if (bytesPerSecond >= 125) {
    return `${formatNumber(bytesPerSecond / 125)} Kbps`;
  }

  return `${formatNumber(bytesPerSecond * 8)} bps`;
}
