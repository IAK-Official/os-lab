'use client';

/* Layout only — no colour. Every colour lives in exactly one variant below,
   so no element ever carries two utilities for the same property. */
const buttonBase =
  'h-[29px] min-w-[29px] px-2.5 rounded-lg border text-xs font-mono ' +
  'inline-flex items-center gap-1.5 cursor-pointer transition-colors';

const button =
  buttonBase +
  ' border-[var(--line)] bg-[var(--surface-1)] text-[var(--text-primary)]' +
  ' hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)]';

const buttonPrimary =
  buttonBase + ' border-[var(--accent)] bg-[var(--accent)] text-white';

import { useRef } from 'react';
import { useAnimationFrame } from '@/lib/hooks/useAnimationFrame';
export function Transport({ timeRef, duration, playing, speed, onToggle, onReset, onSeek, onSpeed, unit = 't' }) {
    const scrubRef = useRef(null);
    const clockRef = useRef(null);
    const dragging = useRef(false);
    // drive the scrub and clock straight from the ref, so the rest of the tree
    // does not have to re-render sixty times a second
    useAnimationFrame(() => {
        const t = timeRef.current;
        if (scrubRef.current && !dragging.current)
            scrubRef.current.value = String(t);
        if (clockRef.current)
            clockRef.current.textContent = `${unit} = ${Math.floor(t)}`;
    });
    const atEnd = timeRef.current >= duration;
    return (<div className="flex items-center gap-[9px] px-[13px] py-[9px] border-t border-[var(--line)] flex-wrap">
      <button className={buttonPrimary} onClick={onToggle}>
        {atEnd && !playing ? '↻ Replay' : playing ? '❚❚ Pause' : '▶ Play'}
      </button>
      <button className={button} onClick={onReset} aria-label="Restart">↺</button>
      <input ref={scrubRef} className="flex-1 min-w-[120px] accent-[var(--accent)]" type="range" min={0} max={duration} step={0.01} defaultValue={0} aria-label="Scrub timeline" onPointerDown={() => { dragging.current = true; }} onPointerUp={() => { dragging.current = false; }} onChange={e => onSeek(Number(e.target.value))}/>
      <span className="font-mono text-xs text-[var(--text-secondary)] [font-variant-numeric:tabular-nums] whitespace-nowrap" ref={clockRef}>{unit} = 0</span>
      <button className={button} onClick={onSpeed}>{speed}×</button>
    </div>);
}
