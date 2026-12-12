'use client';

import { card, cardHeader, cardStacked, controlGroup, dataTable, legendRow, swatch } from '@/lib/ui';
import { useEffect, useMemo, useState } from 'react';
import { frameIndex } from '@/lib/types';
import { simulateThreads, describeOp, counterThreads, twoLockThreads } from '@/lib/engines/threads';
import { useSimClock } from '@/lib/hooks/useSimClock';
import { SimCanvas } from './SimCanvas';
import { MetricTiles } from './MetricTiles';
import { Transport } from './Transport';
import { drawThreadStage, THREAD_W, threadStageHeight } from '@/lib/render/threadStage';
import { drawInterleaveChart, interleaveHits, INTERLEAVE_W, interleaveHeight } from '@/lib/render/interleaveChart';
import { seriesToken } from '@/lib/render/palette';
const SCHEDULES = [
    { value: 'roundRobin', label: 'Round robin — switch every quantum' },
    { value: 'sequential', label: 'Sequential — one thread at a time' }
];
export function ThreadsView({ lesson, stepIndex, showTable }) {
    const step = lesson.steps[stepIndex];
    const base = useMemo(() => ({ ...lesson.defaults, ...step.cfg }), [lesson, step]);
    const [cfg, setCfg] = useState(base);
    useEffect(() => setCfg(base), [base]);
    const twoLocks = cfg.program === 'twoLocks';
    const sim = useMemo(() => simulateThreads({
        threads: twoLocks
            ? twoLockThreads(cfg.sameOrder)
            : counterThreads(cfg.threads, cfg.guard ? 'mutex' : undefined),
        shared: { counter: 0 },
        semaphores: twoLocks ? { A: 1, B: 1 } : { mutex: cfg.permits },
        quantum: cfg.quantum,
        schedule: cfg.schedule
    }), [cfg, twoLocks]);
    const clock = useSimClock(sim.duration);
    const { reset } = clock;
    useEffect(() => { reset(); }, [sim, reset]);
    const frame = sim.frames[frameIndex(clock.tick, sim.frames.length)];
    const atEnd = clock.tick >= sim.duration;
    const maxOps = Math.max(...sim.threads.map(t => t.ops.length));
    const patch = (p) => setCfg(c => ({ ...c, ...p }));
    const verdict = sim.deadlocked && atEnd
        ? 'DEADLOCK — nothing can proceed'
        : atEnd
            ? sim.summary.lost > 0
                ? `counter = ${sim.summary.value}, should be ${sim.summary.expected}`
                : `counter = ${sim.summary.value}, correct`
            : 'running';
    const bad = atEnd && (sim.deadlocked || sim.summary.lost > 0);
    return (<>
      <MetricTiles tiles={lesson.tiles} live={frame.metrics} summary={sim.summary} hot={step.hot} atEnd={atEnd}/>

      <div className={card}>
        <div className={cardHeader}>
          <span>Threads</span>
          <span className="flex-1"/>
          <span style={{ color: bad ? 'var(--bad)' : undefined }}>{verdict}</span>
        </div>

        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawThreadStage} logicalW={THREAD_W} logicalH={threadStageHeight(maxOps, cfg.guard ? 1 : 0)} ariaLabel="Threads stepping through their instructions against shared memory"/>

        <div className="flex gap-[13px] flex-wrap px-[14px] pt-2 pb-[11px] border-t border-[var(--line)]">
          {sim.threads.map((t, i) => (<span className={legendRow} key={t.id}>
              <span className={swatch} style={{ background: `var(${seriesToken(i)})` }}/>
              {t.id} · {t.ops.length} instructions
            </span>))}
          <span className={legendRow}>switches every <b>&nbsp;{cfg.quantum}&nbsp;</b> instruction{cfg.quantum > 1 ? 's' : ''}</span>
          {!twoLocks && cfg.guard && (<span className={legendRow}>semaphore with <b>&nbsp;{cfg.permits}&nbsp;</b> permit{cfg.permits > 1 ? 's' : ''}</span>)}
        </div>

        <Transport timeRef={clock.timeRef} duration={sim.duration} playing={clock.playing} speed={clock.speed} onToggle={clock.toggle} onReset={clock.reset} onSeek={clock.seek} onSpeed={clock.cycleSpeed} unit="step"/>

        {step.sandbox && (<div className="flex gap-[14px] flex-wrap px-[13px] py-[11px] border-t border-[var(--line)] bg-[var(--surface-2)]">
            <div className={controlGroup}>
              <label htmlFor="sched">Schedule</label>
              <select id="sched" value={cfg.schedule} onChange={e => patch({ schedule: e.target.value })}>
                {SCHEDULES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>

            {twoLocks ? (<div className={controlGroup}>
                <label htmlFor="order">Lock order</label>
                <select id="order" value={cfg.sameOrder ? 'same' : 'opposite'} onChange={e => patch({ sameOrder: e.target.value === 'same' })}>
                  <option value="same">Same — both take A then B</option>
                  <option value="opposite">Opposite — T2 takes B then A</option>
                </select>
              </div>) : (<>
                <div className={controlGroup}>
                  <label htmlFor="guard">Critical section</label>
                  <select id="guard" value={cfg.guard ? 'sem' : 'none'} onChange={e => patch({ guard: e.target.value === 'sem' })}>
                    <option value="none">Unguarded</option>
                    <option value="sem">Protected by a semaphore</option>
                  </select>
                </div>
                <div className={controlGroup}>
                  <label htmlFor="permits">Permits <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.guard ? cfg.permits : '–'}</span></label>
                  <input id="permits" type="range" min={1} max={4} value={cfg.permits} disabled={!cfg.guard} onChange={e => patch({ permits: Number(e.target.value) })}/>
                </div>
                <div className={controlGroup}>
                  <label htmlFor="nthreads">Threads <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.threads}</span></label>
                  <input id="nthreads" type="range" min={2} max={4} value={cfg.threads} onChange={e => patch({ threads: Number(e.target.value) })}/>
                </div>
              </>)}

            <div className={controlGroup}>
              <label htmlFor="tq">Quantum <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.quantum}</span></label>
              <input id="tq" type="range" min={1} max={5} value={cfg.quantum} onChange={e => patch({ quantum: Number(e.target.value) })}/>
            </div>
          </div>)}
      </div>

      <div className={cardStacked}>
        <div className={cardHeader}><span>The interleaving — which thread ran each step</span></div>
        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawInterleaveChart} logicalW={INTERLEAVE_W} logicalH={interleaveHeight(sim.threads.length)} hits={() => interleaveHits} ariaLabel="Strip showing which thread executed at each step"/>
      </div>

      {showTable && (<div className={cardStacked}>
          <div className={cardHeader}><span>Every instruction, in the order it ran</span></div>
          <table className={dataTable}>
            <thead>
              <tr><th>Step</th><th>Thread</th><th>Instruction</th><th>counter after</th><th>Registers after</th></tr>
            </thead>
            <tbody>
              {sim.trace.map((entry, i) => {
                const after = sim.frames[i + 1];
                return (<tr key={i}>
                    <td>{i + 1}</td>
                    <td>
                      <span className="inline-flex items-center gap-1.5">
                        <span className={swatch} style={{ background: `var(${seriesToken(entry.thread)})` }}/>
                        {sim.threads[entry.thread].id}
                      </span>
                    </td>
                    <td style={{ textAlign: 'left' }}>{describeOp(entry.op)}</td>
                    <td>{after?.shared.counter ?? '–'}</td>
                    <td>{after?.regs.map(r => (r.r === undefined ? '–' : r.r)).join('  ') ?? '–'}</td>
                  </tr>);
            })}
            </tbody>
          </table>
        </div>)}
    </>);
}
