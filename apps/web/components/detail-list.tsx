interface Detail {
  label: string;
  value: string | null;
  href?: string;
}

/**
 * Metadata rows. Any field GitHub left empty is dropped rather than rendered
 * as an em dash — an absent field is not information the reader needs.
 */
export function DetailList({ details }: { details: Detail[] }) {
  const present = details.filter(
    (detail): detail is Detail & { value: string } => Boolean(detail.value),
  );

  if (present.length === 0) return null;

  return (
    <dl
      className="rise border-t border-rule text-sm xl:text-base"
      style={{ animationDelay: '280ms' }}
    >
      {present.map(({ label, value, href }) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-4 border-b border-rule/60 px-6 py-3.5 last:border-b-0 sm:px-8 xl:px-10 xl:py-4.5"
        >
          <dt className="shrink-0 text-[0.6875rem] uppercase tracking-[0.16em] text-muted xl:text-xs">
            {label}
          </dt>
          <dd className="min-w-0 truncate text-right text-text">
            {href ? (
              <a
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                className="underline decoration-rule underline-offset-4 transition-colors hover:decoration-amber"
              >
                {value}
              </a>
            ) : (
              value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
