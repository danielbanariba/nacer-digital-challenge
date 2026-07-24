interface Counter {
  label: string;
  value: number;
}

/**
 * The four counters GitHub keeps on every account. Rendered as a measured row
 * rather than four cards — they are one reading, not four unrelated facts.
 */
export function Counters({ counters }: { counters: Counter[] }) {
  return (
    <section
      className="rise grid grid-cols-2 border-t border-rule sm:grid-cols-4"
      style={{ animationDelay: '200ms' }}
      aria-label="Profile counters"
    >
      {counters.map(({ label, value }, index) => (
        <div
          key={label}
          className={[
            'px-6 py-6 sm:px-4 sm:py-7 xl:px-6 xl:py-9',
            // Hairlines between cells only — no box around each number.
            index % 2 === 1 ? 'border-l border-rule' : '',
            index >= 2 ? 'border-t border-rule sm:border-t-0' : '',
            'sm:border-l sm:first:border-l-0',
          ].join(' ')}
        >
          <p className="font-display text-3xl font-medium tabular-nums text-text xl:text-4xl">
            {value.toLocaleString('en-US')}
          </p>
          <p className="mt-1 text-[0.6875rem] uppercase tracking-[0.16em] text-muted xl:mt-1.5 xl:text-xs">
            {label}
          </p>
        </div>
      ))}
    </section>
  );
}
