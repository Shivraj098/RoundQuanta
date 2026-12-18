import type {
  CacheImpactMetrics,
  NormalizedWorkloadInput,
  WorkloadMetrics,
} from '../../../domain/estimator/types';
import type { StoredSizeMode } from '../model/workload-form';
import {
  formatBandwidth,
  formatBytes,
  formatCompactNumber,
  formatNumber,
} from '../presentation/formatters';
import { CacheImpactPanel } from './CacheImpactPanel';

interface ResultsPanelProps {
  readonly input: NormalizedWorkloadInput;
  readonly metrics: WorkloadMetrics;
  readonly cacheImpact: CacheImpactMetrics;
  readonly storageSizeMode: StoredSizeMode;
}

interface MetricCardProps {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  readonly emphasis?: boolean;
}

function MetricCard({ label, value, detail, emphasis = false }: MetricCardProps) {
  return (
    <article
      aria-label={label}
      className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${
        emphasis
          ? 'border-cyan-300/20 bg-cyan-300/[0.055]'
          : 'border-white/10 bg-white/[0.025]'
      }`}
    >
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-3 break-words text-2xl font-semibold tracking-tight text-white sm:text-3xl">
        {value}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-400">{detail}</p>
    </article>
  );
}

export function ResultsPanel({
  input,
  metrics,
  cacheImpact,
  storageSizeMode,
}: ResultsPanelProps) {
  const readSharePercent = metrics.readRequestFraction * 100;
  const writeSharePercent = metrics.writeRequestFraction * 100;
  const readWidth = `${readSharePercent}%`;
  const writeWidth = `${writeSharePercent}%`;
  const storageSourceDescription =
    storageSizeMode === 'separate-per-write'
      ? `Using a separate stored-data assumption of ${formatBytes(input.storedBytesPerWrite)} per write.`
      : `Stored-data size inherits the transferred payload size of ${formatBytes(input.dataTransferredPerRequestBytes)} per request.`;

  return (
    <section
      aria-labelledby="results-heading"
      className="rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl shadow-black/10 sm:p-6"
      id="workload-results"
      role="region"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
            Estimate
          </p>
          <h2
            className="mt-2 text-xl font-semibold tracking-tight text-white"
            id="results-heading"
          >
            Your workload at a glance
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-slate-400">
            Derived from {formatCompactNumber(metrics.dailyRequests)} requests per day.
          </p>
        </div>
        <span className="rounded-lg border border-emerald-300/15 bg-emerald-300/[0.06] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-200">
          Calculated live
        </span>
      </div>

      <div
        aria-atomic="false"
        aria-live="polite"
        className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <MetricCard
          detail="Average request throughput across 24 hours."
          emphasis
          label="Average throughput"
          value={`${formatNumber(metrics.averageRps)} RPS`}
        />
        <MetricCard
          detail={`Using a ${formatNumber(input.peakMultiplier)}× peak-load multiplier.`}
          label="Estimated peak throughput"
          value={`${formatNumber(metrics.peakRps)} RPS`}
        />
        <MetricCard
          detail="Gross logical write growth over 365 days; not provisioned database capacity."
          label="Annual storage growth"
          value={formatBytes(metrics.annualStorageBytes)}
        />
        <MetricCard
          detail={`Average client-facing payload rate; peak is ${formatBandwidth(
            metrics.peakBandwidthBytesPerSecond,
          )}. Protocol overhead is excluded.`}
          label="Average network bandwidth"
          value={formatBandwidth(metrics.averageBandwidthBytesPerSecond)}
        />
      </div>

      <section
        aria-labelledby="model-assumptions-heading"
        className="mt-4 rounded-xl border border-white/10 bg-slate-950/35 p-4 sm:p-5"
        role="region"
      >
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
            Model scope
          </p>
          <h3
            className="mt-1.5 text-sm font-semibold text-slate-100"
            id="model-assumptions-heading"
          >
            How to interpret these estimates
          </h3>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-slate-200">Traffic shape</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Average RPS spreads daily requests across 24 hours. Peak RPS applies your
              selected multiplier and keeps the same read/write mix.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">Payload bandwidth</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Counts application payload bytes per request. HTTP/TLS overhead, retries,
              transport framing and internal service fan-out are excluded.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">Logical storage</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Counts each write as new logical data over 365 days. Updates, deletes,
              retention expiry and physical database overhead are excluded.
            </p>
          </div>
        </div>
        <p className="mt-3 border-t border-white/8 pt-3 text-xs leading-5 text-slate-300">
          Bandwidth measures bytes moving through the client-facing network path; annual
          storage measures new logical bytes added by writes. They are separate
          estimates and can use different size assumptions.
        </p>
      </section>

      <section
        aria-labelledby="traffic-heading"
        className="mt-5 rounded-xl border border-white/10 bg-slate-950/45 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100" id="traffic-heading">
              Average read / write traffic
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              The ratio determines how total requests are distributed.
            </p>
          </div>
          <span className="rounded-md bg-white/[0.05] px-2 py-1 font-mono text-xs text-slate-300">
            {formatNumber(input.readRatio)}:{formatNumber(input.writeRatio)}
          </span>
        </div>

        <div
          aria-label={`Read traffic ${formatNumber(readSharePercent)} percent; write traffic ${formatNumber(writeSharePercent)} percent`}
          className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/5"
          role="img"
        >
          <div
            className="h-full bg-cyan-300 transition-[width] duration-200"
            style={{ width: readWidth }}
          />
          <div
            className="h-full bg-amber-300 transition-[width] duration-200"
            style={{ width: writeWidth }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span aria-hidden="true" className="size-2 rounded-full bg-cyan-300" />
              Reads · {formatNumber(readSharePercent)}%
            </div>
            <p className="mt-1.5 text-lg font-semibold text-white">
              {formatNumber(metrics.averageReadRps)} RPS
            </p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span aria-hidden="true" className="size-2 rounded-full bg-amber-300" />
              Writes · {formatNumber(writeSharePercent)}%
            </div>
            <p className="mt-1.5 text-lg font-semibold text-white">
              {formatNumber(metrics.averageWriteRps)} RPS
            </p>
          </div>
        </div>
        <p className="mt-4 border-t border-white/8 pt-3 text-xs leading-5 text-slate-400">
          Peak read traffic is {formatNumber(metrics.peakReadRps)} RPS and peak write
          traffic is {formatNumber(metrics.peakWriteRps)} RPS.
        </p>
      </section>

      <CacheImpactPanel impact={cacheImpact} input={input} />

      <details className="group mt-5 rounded-xl border border-white/10 bg-white/[0.02] open:bg-white/[0.035]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-slate-200 outline-none marker:hidden hover:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300 [&::-webkit-details-marker]:hidden">
          How these estimates are calculated
          <span
            aria-hidden="true"
            className="text-slate-400 transition-transform group-open:rotate-180"
          >
            ↓
          </span>
        </summary>
        <div className="space-y-3 border-t border-white/10 px-4 py-4 text-xs leading-6 text-slate-400">
          <p>
            <span className="font-medium text-slate-200">Daily requests</span> = DAU ×
            requests per user per day = {formatNumber(input.dailyActiveUsers)} ×{' '}
            {formatNumber(input.requestsPerUserPerDay)} ={' '}
            {formatCompactNumber(metrics.dailyRequests)}.
          </p>
          <p>
            <span className="font-medium text-slate-200">Average RPS</span> = daily
            requests ÷ 86,400 seconds = {formatNumber(metrics.averageRps)} RPS.
          </p>
          <p>
            <span className="font-medium text-slate-200">Read RPS</span> = average RPS ×
            read weight ÷ total ratio weight = {formatNumber(metrics.averageReadRps)}{' '}
            RPS. Write RPS uses the same calculation with the write weight.
          </p>
          <p>
            <span className="font-medium text-slate-200">Peak RPS</span> = average RPS ×
            peak multiplier = {formatNumber(metrics.averageRps)} ×{' '}
            {formatNumber(input.peakMultiplier)} = {formatNumber(metrics.peakRps)} RPS.
          </p>
          <p>
            <span className="font-medium text-slate-200">Bandwidth</span> = RPS ×
            average transferred bytes per request. Average bandwidth is{' '}
            {formatBandwidth(metrics.averageBandwidthBytesPerSecond)} and peak bandwidth
            is {formatBandwidth(metrics.peakBandwidthBytesPerSecond)}. Client-facing
            bandwidth includes both reads and writes; a cache hit does not remove the
            response from the client-facing network path.
          </p>
          <p>
            <span className="font-medium text-slate-200">Annual storage</span> = daily
            writes × stored bytes per write × 365 days. The current model uses{' '}
            {formatBytes(input.storedBytesPerWrite)} per write.{' '}
            {storageSourceDescription}
          </p>
          <p>
            <span className="font-medium text-slate-200">Cache-served reads</span> =
            read RPS × assumed cache hit rate = {formatNumber(metrics.averageReadRps)} ×{' '}
            {formatNumber(input.cacheHitRate * 100)}% ={' '}
            {formatNumber(cacheImpact.averageCacheServedReadRps)} RPS. Origin reads are
            the remaining eligible reads; writes continue to reach the origin.
          </p>
          <p className="border-t border-white/10 pt-3 text-slate-400">
            Assumptions: 86,400 seconds per day; 365 days per year; decimal byte units;
            each write adds a new logical record. Updates, deletes, indexes, metadata,
            compression, replication and backups are not modelled. The peak multiplier
            is an editable estimate, not a universal traffic pattern. The cache hit rate
            is a user-supplied scenario assumption, not measured performance; cache
            capacity, eviction, consistency, availability and latency are outside this
            model.
          </p>
        </div>
      </details>
    </section>
  );
}
