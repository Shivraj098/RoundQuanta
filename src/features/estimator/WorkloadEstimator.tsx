import { useCallback, useMemo, useState } from 'react';
import {
  calculateScaleComparison,
  type ScaleComparison,
  type ScaleFactor,
} from '../../domain/estimator';
import { ResultsPanel } from './components/ResultsPanel';
import { ScaleScenarioPanel } from './components/ScaleScenarioPanel';
import { ShareWorkloadControl } from './components/ShareWorkloadControl';
import { SystemRoundLearningCard } from './components/SystemRoundLearningCard';
import { WorkloadForm } from './components/WorkloadForm';
import {
  createInitialWorkloadFormValues,
  evaluateWorkloadForm,
  type WorkloadFormField,
  type WorkloadFormValues,
} from './model/workload-form';
import { createWorkloadShareUrl, readWorkloadShare } from './sharing/workload-share';
import { createWorkloadSummary } from './sharing/workload-summary';
import type { WorkloadShareReadResult } from './sharing/workload-share';

const DEFAULT_SCALE_FACTOR: ScaleFactor = 2;

type ScaleScenarioEvaluation =
  | { readonly valid: true; readonly comparison: ScaleComparison }
  | { readonly valid: false; readonly message: string };

function getInitialShareState(): WorkloadShareReadResult {
  return readWorkloadShare(typeof window === 'undefined' ? '' : window.location.search);
}

export function WorkloadEstimator() {
  const [initialShareState] = useState<WorkloadShareReadResult>(getInitialShareState);
  const [values, setValues] = useState<WorkloadFormValues>(() =>
    initialShareState.status === 'loaded'
      ? initialShareState.values
      : createInitialWorkloadFormValues(),
  );
  const [scaleFactor, setScaleFactor] = useState<ScaleFactor>(() =>
    initialShareState.status === 'loaded'
      ? initialShareState.scaleFactor
      : DEFAULT_SCALE_FACTOR,
  );
  const [shareNotice, setShareNotice] = useState<string | undefined>(() =>
    initialShareState.status === 'loaded'
      ? 'Shared workload loaded. Review its assumptions before using the estimate.'
      : initialShareState.status === 'invalid'
        ? initialShareState.message
        : undefined,
  );
  const evaluation = useMemo(() => evaluateWorkloadForm(values), [values]);
  const scaleScenario = useMemo<ScaleScenarioEvaluation>(() => {
    if (!evaluation.valid) {
      return {
        valid: false,
        message: 'Correct the workload assumptions before comparing scale scenarios.',
      };
    }

    try {
      return {
        valid: true,
        comparison: calculateScaleComparison(evaluation.input, scaleFactor),
      };
    } catch (error) {
      return {
        valid: false,
        message:
          error instanceof Error
            ? error.message
            : 'The selected growth scenario exceeds the supported calculation range.',
      };
    }
  }, [evaluation, scaleFactor]);
  const shareUrlResult = useMemo(() => {
    if (!evaluation.valid || typeof window === 'undefined') {
      return null;
    }

    return createWorkloadShareUrl(window.location.href, values, scaleFactor);
  }, [evaluation, scaleFactor, values]);
  const shareUrl = shareUrlResult?.ok ? shareUrlResult.url : null;
  const summaryText = useMemo(() => {
    if (!evaluation.valid) {
      return null;
    }

    return createWorkloadSummary({
      input: evaluation.input,
      metrics: evaluation.metrics,
      cacheImpact: evaluation.cacheImpact,
      ...(scaleScenario.valid ? { scaleComparison: scaleScenario.comparison } : {}),
      ...(shareUrl ? { shareUrl } : {}),
    });
  }, [evaluation, scaleScenario, shareUrl]);
  const shareUnavailableReason = !evaluation.valid
    ? 'Correct the highlighted workload assumptions before creating a share link.'
    : shareUrlResult && !shareUrlResult.ok
      ? shareUrlResult.message
      : undefined;

  const handleValueChange = useCallback((field: WorkloadFormField, value: string) => {
    setShareNotice(undefined);
    setValues((current) => ({ ...current, [field]: value }));
  }, []);

  const handleRestoreExample = useCallback(() => {
    setShareNotice(undefined);
    setValues(createInitialWorkloadFormValues());
  }, []);

  const handleScaleFactorChange = useCallback((factor: ScaleFactor) => {
    setShareNotice(undefined);
    setScaleFactor(factor);
  }, []);

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.12),transparent_65%)]"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-5 sm:pb-6">
          <a
            aria-label="RoundQuanta home"
            className="group inline-flex items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-4 focus-visible:ring-offset-slate-950"
            href="/"
          >
            <span className="flex size-10 items-center justify-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-sm font-semibold tracking-tight text-cyan-100">
              RQ
            </span>
            <span className="text-base font-semibold tracking-tight text-white">
              RoundQuanta
            </span>
          </a>

          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 sm:text-[11px]">
            System design utility
          </span>
        </header>

        <section aria-labelledby="page-title" className="pb-7 pt-9 sm:pb-9 sm:pt-12">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
            Workload estimation / 01
          </p>
          <h1
            className="max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-[2.75rem]"
            id="page-title"
          >
            Estimate your system workload.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base sm:leading-7">
            Turn a few workload assumptions into traffic, storage, and bandwidth
            estimates. Every result stays connected to the calculation behind it.
          </p>
        </section>

        <div className="mb-5">
          <ShareWorkloadControl
            key={shareUrl ?? 'unavailable'}
            shareUrl={shareUrl}
            summaryText={summaryText}
            {...(shareNotice ? { notice: shareNotice } : {})}
            {...(shareUnavailableReason
              ? { unavailableReason: shareUnavailableReason }
              : {})}
          />
        </div>

        <div className="grid flex-1 items-start gap-5 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-6">
          <WorkloadForm
            errors={evaluation.valid ? {} : evaluation.errors}
            onRestoreExample={handleRestoreExample}
            onValueChange={handleValueChange}
            values={values}
          />

          {evaluation.valid ? (
            <div className="space-y-5">
              <ResultsPanel
                cacheImpact={evaluation.cacheImpact}
                input={evaluation.input}
                metrics={evaluation.metrics}
                storageSizeMode={evaluation.storageSizeMode}
              />
              <ScaleScenarioPanel
                comparison={scaleScenario.valid ? scaleScenario.comparison : null}
                factor={scaleFactor}
                {...(!scaleScenario.valid ? { error: scaleScenario.message } : {})}
                onFactorChange={handleScaleFactorChange}
              />
            </div>
          ) : (
            <section
              aria-labelledby="results-unavailable-heading"
              className="flex min-h-72 flex-col justify-center rounded-2xl border border-dashed border-white/15 bg-slate-900/35 p-6 sm:p-8"
              role="status"
            >
              <span className="flex size-10 items-center justify-center rounded-xl border border-amber-300/15 bg-amber-300/[0.06] text-amber-200">
                !
              </span>
              <h2
                className="mt-5 text-lg font-semibold tracking-tight text-white"
                id="results-unavailable-heading"
              >
                Estimates are paused
              </h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-slate-400">
                Correct the highlighted workload assumptions to refresh the estimates.
                RoundQuanta does not replace invalid or missing values with guesses.
              </p>
              <p className="mt-5 text-xs font-medium text-slate-400">
                Your last valid assumptions are not substituted silently.
              </p>
            </section>
          )}
        </div>

        <SystemRoundLearningCard />

        <footer className="mt-8 border-t border-white/10 py-5 text-xs text-slate-400">
          <p>
            RoundQuanta is an independent learning utility for system design interview
            preparation.
          </p>
        </footer>
      </div>
    </main>
  );
}
