const learningUrl = 'https://thesystemround.com/learn/quick-reference/estimation';

export function App() {
  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.12),transparent_65%)]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-6 py-7 sm:px-8 lg:px-10">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 pb-6">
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

          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Engineering foundation
          </span>
        </header>

        <section
          aria-labelledby="page-title"
          className="flex flex-1 flex-col justify-center py-20 sm:py-28"
        >
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
            System design workload estimator
          </p>
          <h1
            className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl"
            id="page-title"
          >
            Make the numbers behind your design{' '}
            <span className="text-cyan-200">make sense.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
            RoundQuanta turns workload assumptions into understandable estimates for
            traffic, storage, and bandwidth — with the reasoning kept visible.
          </p>

          <div className="mt-12 grid gap-3 sm:grid-cols-3">
            <FoundationCard
              label="Calculation engine"
              value="Next phase"
              description="Deterministic workload calculations with explicit assumptions."
            />
            <FoundationCard
              label="Quality baseline"
              value="Configured"
              description="Type checking, linting, automated tests, and production builds."
            />
            <FoundationCard
              label="Release pipeline"
              value="Ready to connect"
              description="GitHub Actions CI is defined; Vercel delivery activates after repository connection."
            />
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Independent learning utility for system design interview preparation.</p>
          <a
            className="w-fit rounded-sm text-cyan-200 underline decoration-cyan-200/30 underline-offset-4 transition hover:text-cyan-100 hover:decoration-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            href={learningUrl}
            rel="noreferrer"
            target="_blank"
          >
            Explore SystemRound estimation lessons
            <span aria-hidden="true"> ↗</span>
          </a>
        </footer>
      </div>
    </main>
  );
}

type FoundationCardProps = {
  label: string;
  value: string;
  description: string;
};

function FoundationCard({ label, value, description }: FoundationCardProps) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-3 text-lg font-semibold tracking-tight text-slate-100">
        {value}
      </p>
      <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
    </article>
  );
}
