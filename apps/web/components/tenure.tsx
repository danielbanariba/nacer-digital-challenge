const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const formatDay = (date: Date): string =>
  `${date.getUTCDate()} ${MONTH_LABELS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;

/** Whole years and months between two dates, without pulling in a date library. */
function elapsed(from: Date, to: Date): string {
  let months =
    (to.getUTCFullYear() - from.getUTCFullYear()) * 12 +
    (to.getUTCMonth() - from.getUTCMonth());
  if (to.getUTCDate() < from.getUTCDate()) months -= 1;
  months = Math.max(0, months);

  const years = Math.floor(months / 12);
  const remainder = months % 12;

  if (years === 0) return `${remainder} mo`;
  if (remainder === 0) return `${years} yr`;
  return `${years} yr ${remainder} mo`;
}

/**
 * The signature element.
 *
 * A profile card normally throws the join date away in a caption. Here the
 * account's lifespan is the one thing given room to breathe, because duration
 * is the only dimension in this dataset where order actually carries meaning.
 */
export function Tenure({ createdAt }: { createdAt: string }) {
  const joined = new Date(createdAt);
  const now = new Date();

  return (
    <section
      className="rise px-6 py-7 sm:px-8 xl:px-10 xl:py-9"
      style={{ animationDelay: '120ms' }}
      aria-label="Account tenure"
    >
      <p className="text-[0.6875rem] uppercase tracking-[0.2em] text-muted xl:text-xs">
        tenure
      </p>

      <div className="mt-5 flex items-center gap-3" aria-hidden="true">
        <span className="font-display text-sm text-muted tabular-nums">
          {joined.getUTCFullYear()}
        </span>
        <span className="flex flex-1 items-center">
          <span className="size-1.5 shrink-0 rounded-full bg-amber" />
          {/* The fade must stay visible all the way to the end dot: a line
              that dies before it lands reads as broken, not as tapered. */}
          <span className="tenure-line h-px flex-1 bg-gradient-to-r from-amber to-amber/65" />
          <span className="size-1.5 shrink-0 rounded-full bg-amber/65" />
        </span>
        <span className="font-display text-sm text-muted tabular-nums">
          {now.getUTCFullYear()}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs xl:mt-4 xl:text-sm">
        <span className="text-muted">joined {formatDay(joined)}</span>
        <span className="text-text">
          {elapsed(joined, now)} <span className="text-muted">on GitHub</span>
        </span>
      </div>
    </section>
  );
}
