import type { ScaleComparison, ScaleFactor } from '../../../domain/estimator';
import {
  formatBandwidth,
  formatBytes,
  formatCompactNumber,
  formatNumber,
} from '../presentation/formatters';

interface ScaleScenarioPanelProps {
  readonly comparison: ScaleComparison | null;
  readonly factor: ScaleFactor;
  readonly error?: string;
  readonly onFactorChange: (factor: ScaleFactor) => void;
}

const SCALE_FACTORS = [2, 5, 10] as const satisfies readonly ScaleFactor[];

interface ScenarioMetricRowProps {
  readonly label: string;
  readonly baseline: string;
  readonly scaled: string;
}

function ScenarioMetricRow({ label, baseline, scaled }: ScenarioMetricRowProps) {
  return (
    <tr className="border-t border-white/8">
      <th
        className="whitespace-nowrap py-3 pr-4 text-left text-xs font-medium text-slate-400"
        scope="row"
      >
        {label}
      </th>
      <td className="whitespace-nowrap px-3 py-3 text-right text-xs tabular-nums text-slate-200">
        {baseline}
      </td>
      <td className="whitespace-nowrap pl-3 py-3 text-right text-xs font-semibold tabular-nums text-cyan-200">
        {scaled}
      </td>
    </tr>
  );
}

/**
 * Presents the existing deterministic scale calculation as a comparison.
 * This component never derives workload formulas or mutates the baseline.
 */
export function ScaleScenarioPanel({
  comparison,
  factor,
  error,
  onFactorChange,
}: ScaleScenarioPanelProps) {
  return (
    <section
      aria-labelledby="scale-scenario-heading"
      className="rounded-2xl border border-white/10 bg-slate-900/75 p-5 shadow-2xl shadow-black/10 sm:p-6"
      role="region"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-300">
            Capacity thinking
          </p>
          <h2
            className="mt-2 text-lg font-semibold tracking-tight text-white"
            id="scale-scenario-heading"
          >
            Explore user growth
          </h2>
          <p className="mt-1.5 max-w-lg text-xs leading-5 text-slate-400">
            Compare the current workload with a larger audience while keeping per-user
            behaviour and all other assumptions unchanged.
          </p>
        </div>
        <span className="rounded-lg border border-violet-300/15 bg-violet-300/[0.06] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-200">
          Scenario analysis
        </span>
      </div>

      <div
        aria-label="Select user growth scenario"
        className="mt-5 flex flex-wrap gap-2"
        role="group"
      >
        {SCALE_FACTORS.map((scaleFactor) => {
          const selected = factor === scaleFactor;

          return (
            <button
              aria-pressed={selected}
              className={`min-h-10 rounded-lg border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                selected
                  ? 'border-violet-300/40 bg-violet-300/15 text-violet-100'
                  : 'border-white/10 bg-white/[0.035] text-slate-300 hover:border-white/20 hover:bg-white/[0.07]'
              }`}
              key={scaleFactor}
              onClick={() => onFactorChange(scaleFactor)}
              type="button"
            >
              {scaleFactor}× users
            </button>
          );
        })}
      </div>

      {error ? (
        <p
          className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] px-4 py-3 text-sm leading-6 text-amber-100"
          role="alert"
        >
          This growth scenario cannot be represented safely: {error}
        </p>
      ) : comparison ? (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-950/45 p-4">
              <p className="text-xs font-medium text-slate-500">Current audience</p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-white">
                {formatCompactNumber(comparison.baselineDailyActiveUsers)} DAU
              </p>
            </div>
            <div className="rounded-xl border border-cyan-300/15 bg-cyan-300/[0.045] p-4">
              <p className="text-xs font-medium text-cyan-200/70">
                {comparison.factor}× audience scenario
              </p>
              <p className="mt-2 text-xl font-semibold tabular-nums text-cyan-100">
                {formatCompactNumber(comparison.scaledDailyActiveUsers)} DAU
              </p>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[31rem] border-collapse">
              <caption className="sr-only">
                Current workload compared with the {comparison.factor} times user growth
                scenario
              </caption>
              <thead className="bg-slate-950/60">
                <tr>
                  <th
                    className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500"
                    scope="col"
                  >
                    Metric
                  </th>
                  <th
                    className="px-3 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500"
                    scope="col"
                  >
                    Current
                  </th>
                  <th
                    className="px-4 py-3 text-right text-[10px] font-semibold uppercase tracking-[0.12em] text-cyan-200/70"
                    scope="col"
                  >
                    {comparison.factor}× scenario
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                <ScenarioMetricRow
                  baseline={formatCompactNumber(comparison.baseline.dailyRequests)}
                  label="Daily requests"
                  scaled={formatCompactNumber(comparison.scaled.dailyRequests)}
                />
                <ScenarioMetricRow
                  baseline={`${formatNumber(comparison.baseline.averageRps)} RPS`}
                  label="Average throughput"
                  scaled={`${formatNumber(comparison.scaled.averageRps)} RPS`}
                />
                <ScenarioMetricRow
                  baseline={`${formatNumber(comparison.baseline.peakRps)} RPS`}
                  label="Peak throughput"
                  scaled={`${formatNumber(comparison.scaled.peakRps)} RPS`}
                />
                <ScenarioMetricRow
                  baseline={`${formatNumber(comparison.baseline.averageReadRps)} RPS`}
                  label="Average read traffic"
                  scaled={`${formatNumber(comparison.scaled.averageReadRps)} RPS`}
                />
                <ScenarioMetricRow
                  baseline={`${formatNumber(comparison.baseline.averageWriteRps)} RPS`}
                  label="Average write traffic"
                  scaled={`${formatNumber(comparison.scaled.averageWriteRps)} RPS`}
                />
                <ScenarioMetricRow
                  baseline={formatBytes(comparison.baseline.annualStorageBytes)}
                  label="Annual logical storage growth"
                  scaled={formatBytes(comparison.scaled.annualStorageBytes)}
                />
                <ScenarioMetricRow
                  baseline={formatBandwidth(
                    comparison.baseline.averageBandwidthBytesPerSecond,
                  )}
                  label="Average client-facing bandwidth"
                  scaled={formatBandwidth(
                    comparison.scaled.averageBandwidthBytesPerSecond,
                  )}
                />
                <ScenarioMetricRow
                  baseline={formatBandwidth(
                    comparison.baseline.peakBandwidthBytesPerSecond,
                  )}
                  label="Peak client-facing bandwidth"
                  scaled={formatBandwidth(
                    comparison.scaled.peakBandwidthBytesPerSecond,
                  )}
                />
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            This scenario changes DAU only. Requests per user, payload size, read/write
            ratio, peak multiplier, cache assumptions, and stored data per write remain
            constant. Linear workload growth does not imply that infrastructure cost or
            capacity will scale linearly.
          </p>
        </>
      ) : null}
    </section>
  );
}
