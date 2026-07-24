/**
 * Mirrors the real layout's geometry so the swap to content does not jump.
 */
export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-12 sm:py-20 xl:max-w-3xl">
      <div className="animate-pulse overflow-hidden rounded-xl border border-rule bg-panel/70">
        <div className="flex flex-col gap-5 px-6 py-8 sm:flex-row sm:items-center sm:gap-6 sm:px-8 xl:gap-8 xl:px-10 xl:py-10">
          <div className="size-20 shrink-0 rounded-full bg-rule sm:size-22 xl:size-26" />
          <div className="w-full space-y-3">
            <div className="h-6 w-3/5 rounded bg-rule" />
            <div className="h-3 w-2/5 rounded bg-rule/70" />
            <div className="h-3 w-4/5 rounded bg-rule/50" />
          </div>
        </div>

        <div className="border-t border-rule px-6 py-7 sm:px-8 xl:px-10 xl:py-9">
          <div className="h-2 w-16 rounded bg-rule/70" />
          <div className="mt-6 h-px w-full bg-rule" />
          <div className="mt-4 h-2 w-2/5 rounded bg-rule/50" />
        </div>

        <div className="grid grid-cols-2 border-t border-rule sm:grid-cols-4">
          {[0, 1, 2, 3].map((cell) => (
            <div key={cell} className="space-y-2 px-6 py-6 sm:px-4 sm:py-7 xl:px-6 xl:py-9">
              <div className="h-8 w-12 rounded bg-rule" />
              <div className="h-2 w-16 rounded bg-rule/60" />
            </div>
          ))}
        </div>
      </div>

      <p className="mt-5 text-center text-[0.6875rem] tracking-wide text-muted">
        reading the profile…
      </p>
    </main>
  );
}
