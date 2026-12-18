import type {
  CacheImpactMetrics,
  NormalizedWorkloadInput,
} from '../../../domain/estimator/types';
import { formatNumber } from '../presentation/formatters';

interface CacheImpactPanelProps {
  readonly input: NormalizedWorkloadInput;
  readonly impact: CacheImpactMetrics;
}

interface TrafficMetricProps {
  readonly label: string;
  readonly value: number;
  readonly detail: string;
}

function TrafficMetric({ label, value, detail }: TrafficMetricProps) {
  return (
    <article className="min-w-0 rounded-xl border border-white/8 bg-slate-950/45 p-3.5">
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className="mt-2 break-words text-xl font-semibold tracking-tight text-white">
        {formatNumber(value)} RPS
      </p>
      <p className="mt-1 text-[11px] leading-5 text-slate-400">{detail}</p>
    </article>
  );
}

export function CacheImpactPanel({ input, impact }: CacheImpactPanelProps) {
  const hitRatePercent = input.cacheHitRate * 100;
  const cacheServedShare = `${hitRatePercent}%`;
  const originReadShare = `${100 - hitRatePercent}%`;

  return (
    <section
      aria-labelledby="cache-impact-heading"
      className="mt-5 rounded-xl border border-violet-300/15 bg-violet-300/[0.035] p-4 sm:p-5"
      role="region"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-300">
            Optional scenario
          </p>
          <h3
            className="mt-2 text-sm font-semibold text-slate-100"
            id="cache-impact-heading"
          >
            Cache impact on origin traffic
          </h3>
          <p className="mt-1.5 max-w-xl text-xs leading-5 text-slate-400">
            Compare total request traffic reaching the origin before and after applying
            the assumed read-through cache hit rate.
          </p>
        </div>
        <span className="rounded-md border border-violet-300/15 bg-violet-300/[0.07] px-2.5 py-1.5 text-xs font-semibold text-violet-200">
          {formatNumber(hitRatePercent)}% hit-rate assumption
        </span>
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <TrafficMetric
          detail="Eligible read requests assumed to be served by the cache."
          label="Cache-served reads · average"
          value={impact.averageCacheServedReadRps}
        />
        <TrafficMetric
          detail="Eligible read requests that continue to the origin."
          label="Origin reads · average"
          value={impact.averageOriginReadRps}
        />
      </div>

      <section
        aria-label="Average origin traffic comparison"
        className="mt-4 rounded-lg border border-white/8 bg-slate-950/35 p-3.5"
        role="group"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-300">
            Total origin traffic · average
          </p>
          <p className="text-[11px] text-slate-400">Reads plus writes</p>
        </div>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-lg border border-white/8 bg-white/[0.025] p-3">
            <p className="text-xs font-medium text-slate-400">Without cache</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-slate-100">
              {formatNumber(impact.averageOriginRpsWithoutCache)} RPS
            </p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              All reads and writes reach the origin.
            </p>
          </div>
          <div className="rounded-lg border border-violet-300/20 bg-violet-300/[0.055] p-3">
            <p className="text-xs font-medium text-violet-200">With cache</p>
            <p className="mt-2 text-xl font-semibold tabular-nums text-white">
              {formatNumber(impact.averageOriginRps)} RPS
            </p>
            <p className="mt-1 text-[11px] leading-5 text-slate-400">
              Remaining reads plus all writes reach the origin.
            </p>
          </div>
        </div>
        <p className="mt-3 border-t border-white/8 pt-3 text-xs leading-5 text-slate-300">
          Estimated origin traffic reduction:{' '}
          <span className="font-semibold text-violet-200">
            {formatNumber(impact.averageOriginReductionPercent)}%
          </span>{' '}
          ({formatNumber(impact.averageCacheServedReadRps)} RPS offloaded). This is
          lower than the read hit rate when writes contribute to total traffic, because
          writes continue to reach the origin.
        </p>
      </section>

      <div className="mt-4 rounded-lg border border-white/8 bg-slate-950/35 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-300">
            Distribution of eligible read requests
          </p>
          <p className="text-[11px] text-slate-400">Average workload</p>
        </div>
        <div
          aria-label={`Cache serves ${formatNumber(hitRatePercent)} percent of eligible reads; ${formatNumber(100 - hitRatePercent)} percent reach the origin`}
          className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-white/5"
          role="img"
        >
          <div
            className="h-full bg-violet-300 transition-[width] duration-200"
            style={{ width: cacheServedShare }}
          />
          <div
            className="h-full bg-cyan-300 transition-[width] duration-200"
            style={{ width: originReadShare }}
          />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-violet-300" />
            Cache-served · {formatNumber(hitRatePercent)}%
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-2 rounded-full bg-cyan-300" />
            Origin-bound · {formatNumber(100 - hitRatePercent)}%
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-2 border-t border-white/8 pt-3 sm:grid-cols-2">
        <p className="text-xs leading-5 text-slate-400">
          <span className="font-medium text-slate-200">Peak cache-served reads:</span>{' '}
          {formatNumber(impact.peakCacheServedReadRps)} RPS.
        </p>
        <p className="text-xs leading-5 text-slate-400">
          <span className="font-medium text-slate-200">Peak origin traffic:</span>{' '}
          {formatNumber(impact.peakOriginRpsWithoutCache)} RPS without cache to{' '}
          {formatNumber(impact.peakOriginRps)} RPS with cache{' ('}
          {formatNumber(impact.peakOriginReductionPercent)}% reduction).
        </p>
      </div>

      <p className="mt-3 text-[11px] leading-5 text-slate-400">
        The hit rate applies only to eligible reads; writes always reach the origin in
        this model. This is a traffic-offload estimate, not a cache-capacity or
        performance prediction. It assumes every read is cache-eligible, cache misses
        and writes reach the origin, and cache-served responses still travel to the
        client. It does not model cache capacity, eviction, stale data, latency,
        consistency, availability, or the memory needed to hold cached data.
      </p>
    </section>
  );
}
