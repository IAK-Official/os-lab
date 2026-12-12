'use client';

import { card, cardHeader, cardStacked, controlGroup, dataTable, legendRow, swatch } from '@/lib/ui';
import { useEffect, useMemo, useState } from 'react';
import { frameIndex } from '@/lib/types';
import { simulateScheduling, policyLabel } from '@/lib/engines/scheduling';
import { WORKLOADS } from '@/lib/content/workloads';
import { useSimClock } from '@/lib/hooks/useSimClock';
import { SimCanvas } from './SimCanvas';
import { MetricTiles } from './MetricTiles';
import { Transport } from './Transport';
import { drawSchedulingStage, STAGE_W, STAGE_H } from '@/lib/render/schedulingStage';
import { drawGantt, ganttHits, GANTT_W, ganttHeight } from '@/lib/render/ganttChart';
import { seriesToken } from '@/lib/render/palette';
const WORKLOAD_LABELS = {
    convoy: 'Convoy — 1 long, 3 short',
    starve: 'Starvation — short jobs keep arriving',
    priorityStarve: 'Priority starvation — batch vs UI',
    balanced: 'Balanced — four equal jobs',
    bursty: 'Bursty — mixed arrival',
    mlfqMix: 'Interactive mix — 1 hog, 5 short jobs',
    rtTight: 'Real-time — U=0.96, breaks RMS',
    rtSafe: 'Real-time — U=0.88, RMS copes',
    rtFull: 'Real-time — U=1.00, fully committed'
};
const ALGOS = ['fifo', 'sjf', 'srtf', 'rr', 'prio', 'mlfq', 'edf', 'rms'];
export function SchedulingView({ lesson, stepIndex, showTable }) {
    const step = lesson.steps[stepIndex];
    const base = useMemo(() => ({ ...lesson.defaults, ...step.cfg }), [lesson, step]);
    const [cfg, setCfg] = useState(base);
    useEffect(() => setCfg(base), [base]);
    const sim = useMemo(() => simulateScheduling({
        algo: cfg.algo, cores: cfg.cores, quantum: cfg.quantum, aging: cfg.aging,
        levels: cfg.levels, boost: cfg.boost, procs: WORKLOADS[cfg.work]
    }), [cfg]);
    const clock = useSimClock(sim.duration);
    const { reset } = clock;
    useEffect(() => { reset(); }, [sim, reset]);
    const frame = sim.frames[frameIndex(clock.tick, sim.frames.length)];
    const realTime = cfg.algo === 'edf' || cfg.algo === 'rms' || sim.procs.some(p => p.deadline !== undefined);
    const late = (p) => p.deadline !== undefined && (p.finished === null || p.finished > p.deadline);
    const atEnd = clock.tick >= sim.duration;
    const patch = (p) => setCfg(c => ({ ...c, ...p }));
    return (<>
      <MetricTiles tiles={lesson.tiles} live={frame.metrics} summary={sim.summary} hot={step.hot} atEnd={atEnd}/>

      <div className={card}>
        <div className={cardHeader}>
          <span>Scheduler</span>
          <span className="flex-1"/>
          <span>{policyLabel(cfg.algo)}
            {cfg.algo === 'rr' || cfg.algo === 'mlfq' ? ` q=${cfg.quantum}` : ''}
            {cfg.algo === 'mlfq' ? ` · ${cfg.levels} queues${cfg.boost ? ` · boost ${cfg.boost}` : ''}` : ''}
            {cfg.algo === 'prio' && cfg.aging > 0 ? ` · aging ${cfg.aging}` : ''}
            {` · ${cfg.cores} core${cfg.cores > 1 ? 's' : ''}`}
            {sim.summary.misses > 0 ? ` · ${sim.summary.misses} deadline miss${sim.summary.misses > 1 ? 'es' : ''}` : ''}</span>
        </div>

        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawSchedulingStage} logicalW={STAGE_W} logicalH={STAGE_H} ariaLabel="Processes moving from the incoming bay through the ready queue to the CPU cores"/>

        <div className="flex gap-[13px] flex-wrap px-[14px] pt-2 pb-[11px] border-t border-[var(--line)]">
          {sim.procs.map((p, i) => (<span className={legendRow} key={p.id}>
              <span className={swatch} style={{ background: `var(${seriesToken(sim.colorOf[i] ?? i)})` }}/>
              {p.id} · burst {p.burst} · arrives t={p.arrival}
              {cfg.algo === 'prio' ? ` · prio ${p.prio}` : ''}
              {p.deadline !== undefined ? ` · due t=${p.deadline}` : ''}
            </span>))}
        </div>

        <Transport timeRef={clock.timeRef} duration={sim.duration} playing={clock.playing} speed={clock.speed} onToggle={clock.toggle} onReset={clock.reset} onSeek={clock.seek} onSpeed={clock.cycleSpeed}/>

        {step.sandbox && (<div className="flex gap-[14px] flex-wrap px-[13px] py-[11px] border-t border-[var(--line)] bg-[var(--surface-2)]">
            <div className={controlGroup}>
              <label htmlFor="algo">Algorithm</label>
              <select id="algo" value={cfg.algo} onChange={e => patch({ algo: e.target.value })}>
                {ALGOS.map(a => <option key={a} value={a}>{policyLabel(a)}</option>)}
              </select>
            </div>
            <div className={controlGroup}>
              <label htmlFor="work">Workload</label>
              <select id="work" value={cfg.work} onChange={e => patch({ work: e.target.value })}>
                {Object.keys(WORKLOADS).map(k => (<option key={k} value={k}>{WORKLOAD_LABELS[k]}</option>))}
              </select>
            </div>
            <div className={controlGroup}>
              <label htmlFor="q">Quantum <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.quantum}</span></label>
              <input id="q" type="range" min={1} max={8} value={cfg.quantum} onChange={e => patch({ quantum: Number(e.target.value) })}/>
            </div>
            <div className={controlGroup}>
              <label htmlFor="cores">Cores <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.cores}</span></label>
              <input id="cores" type="range" min={1} max={4} value={cfg.cores} onChange={e => patch({ cores: Number(e.target.value) })}/>
            </div>
            <div className={controlGroup}>
              <label htmlFor="aging">Aging <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.aging || 'off'}</span></label>
              <input id="aging" type="range" min={0} max={6} value={cfg.aging} onChange={e => patch({ aging: Number(e.target.value) })}/>
            </div>
            <div className={controlGroup}>
              <label htmlFor="levels">Queues <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.levels}</span></label>
              <input id="levels" type="range" min={1} max={4} value={cfg.levels} disabled={cfg.algo !== 'mlfq'} onChange={e => patch({ levels: Number(e.target.value) })}/>
            </div>
            <div className={controlGroup}>
              <label htmlFor="boost">Boost <span className="font-mono text-[11px] text-[var(--text-secondary)]">{cfg.boost || 'off'}</span></label>
              <input id="boost" type="range" min={0} max={20} step={2} value={cfg.boost} disabled={cfg.algo !== 'mlfq'} onChange={e => patch({ boost: Number(e.target.value) })}/>
            </div>
          </div>)}
      </div>

      <div className={cardStacked}>
        <div className={cardHeader}><span>Gantt chart — who held the CPU</span></div>
        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawGantt} logicalW={GANTT_W} logicalH={ganttHeight(sim.cores)} hits={() => ganttHits} ariaLabel="Timeline of which process occupied each CPU core"/>
      </div>

      {showTable && (<div className={cardStacked}>
          <div className={cardHeader}><span>Per-process results</span></div>
          <table className={dataTable}>
            <thead>
              <tr><th>Process</th><th>Arrival</th><th>Burst</th>
                <th>{realTime ? 'Deadline' : 'Priority'}</th><th>Start</th>
                <th>Finish</th><th>Response</th><th>Wait</th><th>Turnaround</th></tr>
            </thead>
            <tbody>
              {sim.procs.map((p, i) => (<tr key={p.id}>
                  <td><span className="inline-flex items-center gap-1.5"><span className={swatch} style={{ background: `var(${seriesToken(sim.colorOf[i] ?? i)})` }}/>{p.id}</span></td>
                  <td>{p.arrival}</td><td>{p.burst}</td>
                  <td>{realTime ? p.deadline ?? '–' : p.prio}</td>
                  <td>{p.started ?? '–'}</td>
                  <td style={{ color: late(p) ? 'var(--bad)' : undefined }}>{p.finished ?? '–'}</td>
                  <td>{p.response ?? '–'}</td><td>{p.wait}</td><td>{p.turnaround ?? '–'}</td>
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </>);
}
