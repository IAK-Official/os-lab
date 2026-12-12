'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { byId } from '@/lib/content/curriculum';
import { Sidebar } from './Sidebar';
import { Narration } from './Narration';
import { Pager } from './Pager';
import { SchedulingView } from './SchedulingView';
import { PagingView } from './PagingView';
import { ThreadsView } from './ThreadsView';
import { GenericView } from './GenericView';
import { TableIcon, ThemeIcon } from './icons';

/* The theme lives on <html data-theme>, because the canvas renderers read the
   resulting CSS variables with getComputedStyle. layout.js applies the saved
   value before first paint; this hook owns it from then on. */
function useTheme() {
  /* null means "not decided yet". It matters: this component remounts on every
     navigation, and if the writing effect below ran on that first render it
     would save the placeholder value over the real preference before the
     reading effect's state update had committed. Guarding on null is what
     keeps the choice alive across lessons. */
  const [theme, setTheme] = useState(null);

  /* Adopt whatever layout.js already applied before first paint. Reading the
     attribute rather than localStorage keeps one source of truth, so React
     state can never disagree with what is on screen. */
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  }, []);

  useEffect(() => {
    if (theme === null) return;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('oslab-theme', theme);
    } catch {
      /* storage blocked (private mode) — the theme still applies this session */
    }
  }, [theme]);

  return {
    theme: theme ?? 'light',
    toggle: () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))
  };
}

const VIEWS = {
  scheduling: SchedulingView,
  paging: PagingView,
  threads: ThreadsView
};

export function LessonShell({ lessonId, stepIndex }) {
  const router = useRouter();
  const lesson = byId(lessonId);
  const [showTable, setShowTable] = useState(false);
  const { theme, toggle } = useTheme();

  const goStep = useCallback(
    i => router.push(`/${lesson.id}/${i + 1}`),
    [router, lesson.id]
  );

  /* Arrow keys page through the lesson, except while a control has focus —
     otherwise left/right would fight the range sliders in the sandbox. */
  useEffect(() => {
    const onKey = e => {
      if (e.target instanceof Element && e.target.matches('input, select, textarea')) return;
      if (e.key === 'ArrowRight' && stepIndex < lesson.steps.length - 1) goStep(stepIndex + 1);
      if (e.key === 'ArrowLeft' && stepIndex > 0) goStep(stepIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lesson, stepIndex, goStep]);

  const View = VIEWS[lesson.engine] ?? GenericView;

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center gap-[14px] px-[18px] py-2.5 bg-[color-mix(in_srgb,var(--page)_88%,transparent)] backdrop-blur-[12px] border-b border-[var(--line)]">
        <div className="flex items-center gap-[9px] [font-weight:620] tracking-[-0.01em]">
          <span className="w-[22px] h-[22px] rounded-md bg-[var(--accent)] grid place-items-center text-white text-[11px] font-mono font-bold">
            OS
          </span>
          Operating Systems{' '}
          <span className="text-[var(--text-secondary)] [font-weight:450]">Lab</span>
        </div>

        <div className="flex-1" />

        <button
          className="w-8 h-8 rounded-[9px] border border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-secondary)] grid place-items-center cursor-pointer transition-colors hover:border-[var(--line-strong)] hover:text-[var(--text-primary)] aria-pressed:bg-[var(--accent-soft)] aria-pressed:text-[var(--accent)] aria-pressed:border-[var(--accent)]"
          aria-pressed={showTable}
          aria-label="Toggle data table"
          title="Show the data as a table"
          onClick={() => setShowTable(v => !v)}
        >
          <TableIcon />
        </button>

        <button
          className="w-8 h-8 rounded-[9px] border border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-secondary)] grid place-items-center cursor-pointer transition-colors hover:border-[var(--line-strong)] hover:text-[var(--text-primary)]"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title="Toggle theme"
          onClick={toggle}
        >
          <ThemeIcon />
        </button>
      </header>

      <div className="grid grid-cols-1 min-[981px]:grid-cols-[252px_minmax(0,1fr)] items-start">
        <Sidebar activeId={lesson.id} />

        <main className="px-4 pt-[22px] pb-[70px] min-[981px]:px-[34px] min-[981px]:pt-[30px] min-[981px]:pb-[90px] max-w-[1060px] min-w-0">
          <div className="font-mono text-[11px] tracking-[0.07em] uppercase text-[var(--text-faint)]">
            {lesson.moduleLabel} &nbsp;/&nbsp; Lesson {lesson.lessonIndex} of {lesson.lessonCount}
          </div>

          <h1 className="text-[27px] min-[981px]:text-[34px] leading-[1.14] tracking-[-0.025em] mt-[9px] [font-weight:640]">
            {lesson.title}
          </h1>

          <div className="flex gap-[7px] flex-wrap mt-[13px]">
            {[`◷ ${lesson.minutes} min`, `▲ ${lesson.level}`, `≡ ${lesson.steps.length} steps`].map(b => (
              <span
                key={b}
                className="inline-flex items-center gap-[5px] font-mono text-[10.5px] tracking-[0.05em] uppercase text-[var(--text-secondary)] border border-[var(--line)] rounded-full px-[9px] py-[3px] bg-[var(--surface-1)]"
              >
                {b}
              </span>
            ))}
          </div>

          {/* Lesson prose is authored in this repo, not user input. */}
          <p
            className="mt-[14px] text-[var(--text-secondary)] text-base leading-relaxed max-w-[62ch]"
            dangerouslySetInnerHTML={{ __html: lesson.thesis }}
          />

          {lesson.analogy && (
            <div className="flex gap-3 items-baseline flex-wrap mt-[14px] px-[15px] py-3 max-w-[70ch] border border-[var(--line)] border-l-[3px] border-l-[var(--accent)] rounded-[10px] bg-[var(--surface-1)] text-[var(--text-secondary)] text-[14.5px] leading-[1.55] [&_b]:text-[var(--text-primary)] [&_b]:font-semibold">
              <span className="font-mono text-[9.5px] tracking-[0.1em] uppercase text-[var(--accent)] whitespace-nowrap flex-none">
                Think of it like
              </span>
              <span dangerouslySetInnerHTML={{ __html: lesson.analogy }} />
            </div>
          )}

          <View key={lesson.id} lesson={lesson} stepIndex={stepIndex} showTable={showTable} />

          <Narration
            steps={lesson.steps}
            index={stepIndex}
            onGo={goStep}
            terms={lesson.terms}
          />

          <Pager lessonId={lesson.id} stepIndex={stepIndex} steps={lesson.steps} />
        </main>
      </div>
    </>
  );
}
