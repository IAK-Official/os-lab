'use client';

import Link from 'next/link';
import { CURRICULUM } from '@/lib/content/curriculum';
import { cx, sidebarHeading } from '@/lib/ui';

const item =
  'group flex items-center gap-[9px] px-2 py-1.5 rounded-[7px] text-[13.5px] mb-px w-full ' +
  'text-left transition-colors';

const number =
  'font-mono text-[10.5px] w-[17px] flex-none text-right text-[var(--text-faint)] ' +
  'group-aria-[current=true]:text-[var(--accent)]';

export function Sidebar({ activeId }) {
  return (
    <aside className="hidden min-[981px]:block sticky top-[53px] h-[calc(100vh-53px)] overflow-y-auto px-[14px] pt-[22px] pb-10 border-r border-[var(--line)]">
      {CURRICULUM.map(mod => (
        <div key={mod.label}>
          <div className={cx(sidebarHeading, 'mt-4 mb-[7px] first:mt-0')}>{mod.label}</div>

          {mod.entries.map((entry, i) =>
            entry.id ? (
              /* A real link, so the lesson can be opened in a new tab,
                 bookmarked, and prefetched by Next. */
              <Link
                key={entry.title}
                href={`/${entry.id}/1`}
                aria-current={entry.id === activeId}
                className={cx(
                  item,
                  entry.id === activeId
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] [font-weight:560]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-2)]'
                )}
              >
                <span className={number}>{i + 1}</span>
                {entry.title}
              </Link>
            ) : (
              <span
                key={entry.title}
                className={cx(item, 'opacity-45 text-[var(--text-secondary)] cursor-default')}
              >
                <span className={number}>{i + 1}</span>
                {entry.title}
                <span className="ml-auto font-mono text-[9px] tracking-[0.06em] text-[var(--text-faint)] border border-[var(--line)] rounded px-1">
                  soon
                </span>
              </span>
            )
          )}
        </div>
      ))}
    </aside>
  );
}
