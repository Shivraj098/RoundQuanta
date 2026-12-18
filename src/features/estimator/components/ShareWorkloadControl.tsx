import { useState } from 'react';

interface ShareWorkloadControlProps {
  readonly shareUrl: string | null;
  readonly summaryText?: string | null;
  readonly notice?: string;
  readonly unavailableReason?: string;
}

/** Copies a reproducible URL and a plain-text estimate with manual fallbacks. */
export function ShareWorkloadControl({
  shareUrl,
  summaryText = null,
  notice,
  unavailableReason,
}: ShareWorkloadControlProps) {
  const [copyStatus, setCopyStatus] = useState('');
  const [summaryStatus, setSummaryStatus] = useState('');
  const [showSummaryFallback, setShowSummaryFallback] = useState(false);

  const handleCopyLink = async () => {
    if (!shareUrl) {
      return;
    }

    try {
      const clipboard = navigator.clipboard;

      if (!clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable.');
      }

      await clipboard.writeText(shareUrl);
      setCopyStatus('Share link copied.');
    } catch {
      setCopyStatus(
        'Clipboard access is unavailable. Select the link above and copy it manually.',
      );
    }
  };

  const handleCopySummary = async () => {
    if (!summaryText) {
      return;
    }

    try {
      const clipboard = navigator.clipboard;

      if (!clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable.');
      }

      await clipboard.writeText(summaryText);
      setSummaryStatus('Estimate summary copied.');
      setShowSummaryFallback(false);
    } catch {
      setSummaryStatus(
        'Clipboard access is unavailable. Select the summary below and copy it manually.',
      );
      setShowSummaryFallback(true);
    }
  };

  const statusMessage =
    copyStatus ||
    notice ||
    unavailableReason ||
    'No account or saved server-side data is required.';

  return (
    <section
      aria-labelledby="share-workload-heading"
      className="rounded-2xl border border-white/10 bg-slate-900/55 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="min-w-0 flex-1">
          <h2
            className="text-sm font-semibold text-slate-100"
            id="share-workload-heading"
          >
            Share this workload
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Share a link that restores the assumptions, or copy a readable estimate
            summary for a design discussion.
          </p>
          <label className="sr-only" htmlFor="shareable-workload-url">
            Shareable workload URL
          </label>
          <input
            autoComplete="off"
            className="mt-3 min-h-10 w-full rounded-lg border border-white/10 bg-slate-950/80 px-3 text-xs text-slate-300 outline-none focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-50"
            id="shareable-workload-url"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={shareUrl ?? ''}
          />
          <p className="mt-2 rounded-lg border border-white/8 bg-slate-950/45 px-3 py-2 text-xs leading-5 text-slate-300">
            The share URL and copied estimate summary contain readable workload
            assumptions. Do not include confidential, personal, or customer data.
          </p>
          {showSummaryFallback && summaryText ? (
            <div className="mt-3">
              <label
                className="mb-1.5 block text-xs font-medium text-slate-300"
                htmlFor="estimate-summary-fallback"
              >
                Selectable estimate summary
              </label>
              <textarea
                className="min-h-48 w-full resize-y rounded-lg border border-white/10 bg-slate-950/80 p-3 font-mono text-xs leading-5 text-slate-200 outline-none focus:border-cyan-300/50 focus:ring-2 focus:ring-cyan-300/10"
                id="estimate-summary-fallback"
                onFocus={(event) => event.currentTarget.select()}
                readOnly
                rows={12}
                value={summaryText}
              />
            </div>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2 lg:w-52 lg:pt-6">
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!shareUrl}
            onClick={handleCopyLink}
            type="button"
          >
            Copy share link
          </button>
          <button
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] px-4 text-xs font-semibold text-slate-200 transition hover:border-white/20 hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!summaryText}
            onClick={handleCopySummary}
            type="button"
          >
            Copy estimate summary
          </button>
          <p
            aria-live="polite"
            className="max-w-xs text-xs leading-5 text-slate-400 lg:text-right"
          >
            {statusMessage}
          </p>
          {summaryStatus ? (
            <p
              aria-live="polite"
              className="max-w-xs text-xs leading-5 text-slate-400 lg:text-right"
            >
              {summaryStatus}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
