'use client';

import { card, cardHeader, cardStacked, controlGroup, dataTable, legendRow, swatch } from '@/lib/ui';
import { useEffect, useMemo, useState } from 'react';
import { frameIndex } from '@/lib/types';
import { simulatePaging, POLICY_LABEL, META_LABEL } from '@/lib/engines/paging';
import { REF_STRINGS } from '@/lib/content/refstrings';
import { useSimClock } from '@/lib/hooks/useSimClock';
import { SimCanvas } from './SimCanvas';
import { MetricTiles } from './MetricTiles';
import { Transport } from './Transport';
import { drawPagingStage, PAGING_W, pagingStageHeight } from '@/lib/render/pagingStage';
import { drawFaultChart, FAULT_W, FAULT_H } from '@/lib/render/faultChart';
import { pageToken } from '@/lib/render/palette';
const REF_LABELS = {
    classic: 'Classic — the textbook string',
    belady: "Bélády — the anomaly string",
    loop: 'Loop — 4 pages on repeat',
    locality: 'Locality — one hot page'
};
const POLICIES = ['fifo', 'lru', 'opt', 'clock'];
export function PagingView({ lesson, stepIndex, showTable }) {
    const step = lesson.steps[stepIndex];
    const base = useMemo(() => ({ ...lesson.defaults, ...step.cfg }), [lesson, step]);
    const [cfg, setCfg] = useState(base);
    useEffect(() => setCfg(base), [base]);
    const sim = useMemo(() => simulatePaging({
        policy: cfg.policy, frames: cfg.frames, refs: REF_STRINGS[cfg.refs]
    }), [cfg]);
    const clock = useSimClock(sim.duration);
    const { reset } = clock;
    useEffect(() => { reset(); }, [sim, reset]);
    const frame = sim.frames[frameIndex(clock.tick, sim.frames.length)];
    const atEnd = clock.tick >= sim.duration;
    // a step that is not comparing has no second track, so drop those tiles
    const tiles = lesson.tiles.filter(t => t.key in sim.summary);
    const distinctPages = [...new Set(sim.refs)].sort((a, b) => a - b);
    const sizes = Array.isArray(cfg.frames) ? cfg.frames : [cfg.frames];
    const patch = (p) => setCfg(c => ({ ...c, ...p }));
    const setSize = (idx, v) => {
        const next = [...sizes];
        if (v === 0)
            next.splice(idx, 1);
        else
            next[idx] = v;
        patch({ frames: next.length === 1 ? next[0] : next });
    };
    return (<>
      <MetricTiles tiles={tiles} live={frame.metrics} summary={sim.summary} hot={step.hot} atEnd={atEnd}/>

      <div className={card}>
        <div className={cardHeader}>
          <span>Page table</span>
          <span className="flex-1"/>
          <span>{POLICY_LABEL[cfg.policy]} · {sizes.join(' vs ')} frame{sizes[0] > 1 || sizes.length > 1 ? 's' : ''}</span>
        </div>

        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawPagingStage} logicalW={PAGING_W} logicalH={pagingStageHeight(sizes.length)} ariaLabel="Pages being referenced and loaded into physical frames"/>

        <div className="flex gap-[13px] flex-wrap px-[14px] pt-2 pb-[11px] border-t border-[var(--line)]">
          <span className={legendRow}>each frame shows <b>&nbsp;{META_LABEL[cfg.policy]}</b></span>
          {distinctPages.map(p => (<span className={legendRow} key={p}>
              <span className={swatch} style={{ background: `var(${pageToken(p)})` }}/>page {p}
            </span>))}
        </div>

        <Transport timeRef={clock.timeRef} duration={sim.duration} playing={clock.playing} speed={clock.speed} onToggle={clock.toggle} onReset={clock.reset} onSeek={clock.seek} onSpeed={clock.cycleSpeed} unit="ref"/>

        {step.sandbox && (<div className="flex gap-[14px] flex-wrap px-[13px] py-[11px] border-t border-[var(--line)] bg-[var(--surface-2)]">
            <div className={controlGroup}>
              <label htmlFor="policy">Policy</label>
              <select id="policy" value={cfg.policy} onChange={e => patch({ policy: e.target.value })}>
                {POLICIES.map(p => <option key={p} value={p}>{POLICY_LABEL[p]}</option>)}
              </select>
            </div>
            <div className={controlGroup}>
              <label htmlFor="refs">Reference string</label>
              <select id="refs" value={cfg.refs} onChange={e => patch({ refs: e.target.value })}>
                {Object.keys(REF_STRINGS).map(k => (<option key={k} value={k}>{REF_LABELS[k]}</option>))}
              </select>
            </div>
            <div className={controlGroup}>
              <label htmlFor="f1">Frames <span className="font-mono text-[11px] text-[var(--text-secondary)]">{sizes[0]}</span></label>
              <input id="f1" type="range" min={1} max={8} value={sizes[0]} onChange={e => setSize(0, Number(e.target.value))}/>
            </div>
            <div className={controlGroup}>
              <label htmlFor="f2">Compare with <span className="font-mono text-[11px] text-[var(--text-secondary)]">{sizes[1] ?? 'off'}</span></label>
              <input id="f2" type="range" min={0} max={8} value={sizes[1] ?? 0} onChange={e => {
                const v = Number(e.target.value);
                if (v === 0)
                    patch({ frames: sizes[0] });
                else
                    patch({ frames: [sizes[0], v] });
            }}/>
            </div>
          </div>)}
      </div>

      <div className={cardStacked}>
        <div className={cardHeader}><span>Cumulative page faults</span></div>
        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={drawFaultChart} logicalW={FAULT_W} logicalH={FAULT_H} ariaLabel="Line chart of cumulative page faults against position in the reference string"/>
      </div>

      {showTable && (<div className={cardStacked}>
          <div className={cardHeader}><span>Every reference, step by step</span></div>
          <table className={dataTable}>
            <thead>
              <tr><th>#</th><th>Page</th><th>Result</th><th>Evicted</th><th>Frames after</th><th>Faults so far</th></tr>
            </thead>
            <tbody>
              {sim.frames.slice(1).map(f => {
                const tr = f.tracks[0];
                return (<tr key={f.i}>
                    <td>{f.i}</td>
                    <td><span className="inline-flex items-center gap-1.5"><span className={swatch} style={{ background: `var(${pageToken(f.ref)})` }}/>{f.ref}</span></td>
                    <td style={{ color: tr.hit ? 'var(--good)' : 'var(--bad)' }}>{tr.hit ? 'hit' : 'fault'}</td>
                    <td>{tr.evicted ?? '–'}</td>
                    <td>{tr.slots.map(s => (s === null ? '·' : s)).join(' ')}</td>
                    <td>{tr.faults}</td>
                  </tr>);
            })}
            </tbody>
          </table>
        </div>)}
    </>);
}
