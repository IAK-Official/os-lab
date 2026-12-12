'use client';

import { cx, sidebarHeading } from '@/lib/ui';

const chipBase =
  'w-7 h-7 rounded-lg border font-mono text-[11.5px] grid place-items-center ' +
  'cursor-pointer transition-colors';

const chipDone = 'bg-[var(--surface-1)] border-[var(--line-strong)] text-[var(--text-primary)]';
const chipTodo =
  'bg-[var(--surface-1)] border-[var(--line)] text-[var(--text-secondary)] ' +
  'hover:border-[var(--line-strong)]';
const chipHere = 'bg-[var(--accent)] border-[var(--accent)] text-white font-semibold';
export function Narration({ steps, index, onGo, terms }) {
    const step = steps[index];
    return (<div className="grid grid-cols-1 min-[981px]:grid-cols-[minmax(0,1fr)_230px] mt-[14px] bg-[var(--surface-1)] border border-[var(--line)] rounded-[14px] shadow-[var(--shadow)]">
      <div className="prose-lesson px-[21px] pt-[19px] pb-[21px] [&_h2]:text-[19px] [&_h2]:mt-1 [&_h2]:mb-2 [&_h2]:tracking-[-0.015em] [&_h2]:[font-weight:620]">
        <div className="font-mono text-[10px] tracking-[0.1em] uppercase text-[var(--text-faint)]">Step {index + 1} of {steps.length}</div>
        <h2>{step.title}</h2>
        {step.plain && (<p className="mb-3 px-[13px] py-[9px] bg-[var(--surface-2)] rounded-[9px] text-[var(--text-secondary)] text-[14.5px] max-w-[58ch] [&_b]:text-[var(--text-primary)]"><b>In plain words:</b> {step.plain}</p>)}
        {/* authored content, not user input */}
        <div dangerouslySetInnerHTML={{ __html: step.text }}/>
      </div>
      <div className="border-t min-[981px]:border-t-0 min-[981px]:border-l border-[var(--line)] px-[17px] py-[19px]">
        <div className={sidebarHeading}>In this lesson</div>
        <div className="flex flex-wrap gap-[5px]">
          {steps.map((s, i) => (<button key={i} title={s.label} aria-current={i === index} className={cx(chipBase, i === index ? chipHere : i < index ? chipDone : chipTodo)} onClick={() => onGo(i)}>
              {i + 1}
            </button>))}
        </div>

        {terms && terms.length > 0 && (<>
            <div className={sidebarHeading} style={{ marginTop: 18 }}>Words used here</div>
            <dl className="m-0 text-[12.5px] [&>div]:mb-[9px] [&_dt]:font-mono [&_dt]:text-[11px] [&_dt]:text-[var(--text-primary)] [&_dt]:font-semibold [&_dd]:mt-px [&_dd]:ml-0 [&_dd]:text-[var(--text-secondary)] [&_dd]:leading-[1.45]">
              {terms.map(t => (<div key={t.term}>
                  <dt>{t.term}</dt>
                  <dd>{t.plain}</dd>
                </div>))}
            </dl>
          </>)}
      </div>
    </div>);
}
