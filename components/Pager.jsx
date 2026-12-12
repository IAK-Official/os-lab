'use client';

import Link from 'next/link';

/* Layout and typography only — no colour, no border colour. Each of the four
   states below supplies those exactly once, so nothing has to out-rank
   anything else in the generated stylesheet. */
const base =
  'flex-1 flex items-center gap-2.5 px-4 py-[13px] rounded-xl border text-sm ' +
  '[font-weight:560] text-left transition-colors ' +
  '[&_small]:block [&_small]:font-normal [&_small]:text-[10.5px] [&_small]:font-mono ' +
  '[&_small]:tracking-[0.07em] [&_small]:uppercase [&_small]:opacity-[0.62]';

const quiet = 'bg-[var(--surface-1)] border-[var(--line)] text-[var(--text-primary)]';
const loud =
  'bg-[var(--text-primary)] border-[var(--text-primary)] text-[var(--page)] justify-between';

const prevLink = `${base} ${quiet} cursor-pointer hover:border-[var(--line-strong)]`;
const nextLink = `${base} ${loud} cursor-pointer`;
const prevDead = `${base} ${quiet} opacity-40 cursor-not-allowed`;
const nextDead = `${base} ${loud} opacity-40 cursor-not-allowed`;

export function Pager({ lessonId, stepIndex, steps }) {
  const prev = stepIndex > 0 ? steps[stepIndex - 1] : null;
  const next = stepIndex < steps.length - 1 ? steps[stepIndex + 1] : null;

  /* The ends of a lesson render as spans, not links: there is nothing to
     navigate to, and a dead <a> is a trap for keyboard and screen-reader
     users. */
  return (
    <nav className="flex gap-2.5 mt-4" aria-label="Lesson steps">
      {prev ? (
        <Link href={`/${lessonId}/${stepIndex}`} className={prevLink} rel="prev">
          <small>←</small> <span>{prev.title}</span>
        </Link>
      ) : (
        <span className={prevDead}>
          <small>←</small> <span>Back</span>
        </span>
      )}

      {next ? (
        <Link href={`/${lessonId}/${stepIndex + 2}`} className={nextLink} rel="next">
          <span>
            <small>Next</small> <span>{next.title}</span>
          </span>
          <small>→</small>
        </Link>
      ) : (
        <span className={nextDead}>
          <span>
            <small>Next</small> <span>End of lesson</span>
          </span>
          <small>→</small>
        </span>
      )}
    </nav>
  );
}
