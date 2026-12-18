import { useState } from 'react';

interface ShareWorkloadControlProps {
  readonly shareUrl: string | null;
  readonly notice?: string;
  readonly unavailableReason?: string;
}

/** Provides a copy action and a selectable URL fallback when clipboard access is unavailable. */
export function ShareWorkloadControl({
  shareUrl,
  notice,
  unavailableReason,
}: ShareWorkloadControlProps) {
  const [copyStatus, setCopyStatus] = useState('');

  const handleCopy = async () => {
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

  const statusMessage =
    copyStatus ||
    notice ||
    unavailableReason ||
    'No account or saved server-side data is required.';

  return (
    <section
      aria-labelledby="share-workload-heading"
      className="rounded-2xl border border-white/10 bg-slate-900/55 p-4 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:p-5"
    >
      <div className="min-w-0 flex-1">
        <h2
          className="text-sm font-semibold text-slate-100"
          id="share-workload-heading"
        >
          Share this workload
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">
          Create a link that restores the current valid assumptions on another device.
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
          This URL contains readable workload assumptions. Do not include confidential,
          personal, or customer data.
        </p>
      </div>
      <div className="mt-3 flex shrink-0 flex-col items-stretch gap-2 sm:mt-0 sm:items-end">
        <button
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-cyan-300/20 bg-cyan-300/10 px-4 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300/40 hover:bg-cyan-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
          disabled={!shareUrl}
          onClick={handleCopy}
          type="button"
        >
          Copy share link
        </button>
        <p
          aria-live="polite"
          className="max-w-xs text-xs leading-5 text-slate-400 sm:text-right"
        >
          {statusMessage}
        </p>
      </div>
    </section>
  );
}
