'use client';

/**
 * Error boundaries must be Client Components — they hold the retry handler.
 * The copy names what failed and what the reader can do, with no apology.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-12">
      <div className="rounded-xl border border-rule bg-panel/70 px-6 py-8 sm:px-8">
        <p className="text-[0.6875rem] uppercase tracking-[0.2em] text-amber">
          profile unavailable
        </p>

        <h1 className="mt-4 font-display text-xl font-medium text-text">
          The profile service did not answer.
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {error.message ||
            'The request to the profile API failed before any data arrived.'}
        </p>

        <button
          type="button"
          onClick={reset}
          className="mt-6 rounded-md border border-rule px-4 py-2 text-sm text-text transition-colors hover:border-amber hover:text-amber"
        >
          Try again
        </button>

        {error.digest && (
          <p className="mt-6 text-[0.6875rem] text-muted">
            digest {error.digest}
          </p>
        )}
      </div>
    </main>
  );
}
