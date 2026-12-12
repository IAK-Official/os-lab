'use client';

import { cx } from '@/lib/ui';

function fmt(def, v) {
  if (v === undefined) return '–';
  if (def.format === 'pct') return String(Math.round(v * 100));
  if (def.format === 'fixed2') return v.toFixed(2);
  return String(Math.round(v));
}

const tile =
  "relative overflow-hidden bg-[var(--surface-1)] border rounded-[11px] px-3 pt-2.5 pb-[11px] " +
  "transition-colors before:content-[''] before:absolute before:left-0 before:inset-y-0 before:w-0.5";

export function MetricTiles({ tiles, live, summary, hot = [], atEnd }) {
  return (
    <div className="grid grid-cols-2 min-[981px]:grid-cols-5 gap-[9px] mt-6 mb-4">
      {tiles.map(t => {
        /* "hot" marks the metric this step is actually about, so the eye lands
           on it before reading any of the others. */
        const isHot = hot.includes(t.key);
        return (
          <div
            key={t.key}
            className={cx(
              tile,
              isHot
                ? 'border-[color-mix(in_srgb,var(--accent)_45%,var(--line))] before:bg-[var(--accent)]'
                : 'border-[var(--line)] before:bg-transparent'
            )}
          >
            <div className="font-mono text-[9.5px] tracking-[0.09em] uppercase text-[var(--text-faint)] whitespace-nowrap overflow-hidden text-ellipsis">
              {t.label}
            </div>

            <div
              className={cx(
                'font-mono text-[23px] font-semibold tracking-[-0.02em] mt-[3px] [font-variant-numeric:tabular-nums]',
                isHot && 'text-[var(--accent)]'
              )}
            >
              {fmt(t, live[t.key])}
              <span className="text-[11px] text-[var(--text-faint)] font-normal ml-[3px]">
                {t.format === 'pct' ? '%' : t.unit ?? ''}
              </span>
            </div>

            {/* Where this metric will land once the run finishes — so a number
                that is still moving can be read against its destination. */}
            <div className="font-mono text-[9.5px] text-[var(--text-faint)] mt-0.5 h-3">
              {atEnd ? '' : `ends at ${fmt(t, summary[t.key])}`}
            </div>
          </div>
        );
      })}
    </div>
  );
}
