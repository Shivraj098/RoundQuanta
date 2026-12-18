const ESTIMATION_LEARNING_URL =
  'https://thesystemround.com/learn/quick-reference/estimation';

/** A contextual learning step that follows the workload-estimation workflow. */
export function SystemRoundLearningCard() {
  return (
    <section
      aria-labelledby="estimation-learning-heading"
      className="mt-5 flex flex-col gap-4 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.035] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="max-w-2xl">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-200">
          Continue learning
        </p>
        <h2
          className="mt-2 text-base font-semibold tracking-tight text-white"
          id="estimation-learning-heading"
        >
          Turn workload estimates into design decisions.
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-slate-300">
          Explore the reasoning behind back-of-the-envelope estimation with
          SystemRound&apos;s focused lesson, then apply those techniques to your own
          system-design practice.
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          RoundQuanta is an independent learning utility, not an official SystemRound
          product.
        </p>
      </div>
      <a
        className="inline-flex min-h-10 w-fit shrink-0 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 px-4 text-xs font-semibold text-cyan-100 transition hover:border-cyan-300/45 hover:bg-cyan-300/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        href={ESTIMATION_LEARNING_URL}
        rel="noreferrer"
        target="_blank"
      >
        Explore estimation lessons
        <span aria-hidden="true" className="ml-2">
          ↗
        </span>
      </a>
    </section>
  );
}
