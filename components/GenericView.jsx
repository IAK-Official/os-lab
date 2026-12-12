'use client';

import { card, cardHeader, cardStacked, controlGroup, dataTable } from '@/lib/ui';
import { useEffect, useMemo, useState } from 'react';
import { frameIndex } from '@/lib/types';
import { ENGINES, mergeCfg } from '@/lib/engines/registry';
import { useSimClock } from '@/lib/hooks/useSimClock';
import { SimCanvas } from './SimCanvas';
import { MetricTiles } from './MetricTiles';
import { Transport } from './Transport';
/** One view for every engine whose lesson declares its own controls. Adding an
 *  engine is a registry entry plus a lesson file — no component changes. */
export function GenericView({ lesson, stepIndex, showTable }) {
    const step = lesson.steps[stepIndex];
    const engine = ENGINES[lesson.engine];
    const base = useMemo(() => mergeCfg(lesson.defaults, step.cfg), [lesson, step]);
    const [cfg, setCfg] = useState(base);
    useEffect(() => setCfg(base), [base]);
    const sim = useMemo(() => engine.run(cfg), [engine, cfg]);
    const clock = useSimClock(sim.duration);
    const { reset } = clock;
    useEffect(() => { reset(); }, [sim, reset]);
    const frame = sim.frames[frameIndex(clock.tick, sim.frames.length)];
    const atEnd = clock.tick >= sim.duration;
    const tiles = lesson.tiles.filter(t => t.key in sim.summary);
    const patch = (p) => setCfg(c => mergeCfg(c, p));
    return (<>
      <MetricTiles tiles={tiles} live={frame.metrics} summary={sim.summary} hot={step.hot} atEnd={atEnd}/>

      <div className={card}>
        <div className={cardHeader}>
          <span>{engine.stage.label}</span>
          <span className="flex-1"/>
          <span>{engine.headline(sim, cfg)}</span>
        </div>

        <SimCanvas sim={sim} timeRef={clock.timeRef} draw={engine.stage.draw} logicalW={engine.stage.w} logicalH={engine.stage.h(sim)} ariaLabel={engine.stage.aria}/>

        <Transport timeRef={clock.timeRef} duration={sim.duration} playing={clock.playing} speed={clock.speed} onToggle={clock.toggle} onReset={clock.reset} onSeek={clock.seek} onSpeed={clock.cycleSpeed} unit={engine.unit}/>

        {step.sandbox && lesson.controls && (<div className="flex gap-[14px] flex-wrap px-[13px] py-[11px] border-t border-[var(--line)] bg-[var(--surface-2)]">
            {lesson.controls.map(control => (<div className={controlGroup} key={control.key}>
                <label htmlFor={control.key}>
                  {control.label}
                  {control.kind === 'range' && <span className="font-mono text-[11px] text-[var(--text-secondary)]"> {String(cfg[control.key])}</span>}
                </label>
                {control.kind === 'select' ? (<select id={control.key} value={String(cfg[control.key])} onChange={e => patch({ [control.key]: e.target.value })}>
                    {control.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>) : (<input id={control.key} type="range" min={control.min} max={control.max} step={control.step ?? 1} value={Number(cfg[control.key])} onChange={e => patch({ [control.key]: Number(e.target.value) })}/>)}
              </div>))}
          </div>)}
      </div>

      {engine.chart && (<div className={cardStacked}>
          <div className={cardHeader}><span>{engine.chart.label}</span></div>
          <SimCanvas sim={sim} timeRef={clock.timeRef} draw={engine.chart.draw} logicalW={engine.chart.w} logicalH={engine.chart.h(sim)} ariaLabel={engine.chart.aria}/>
        </div>)}

      {showTable && (<div className={cardStacked}>
          <div className={cardHeader}><span>Every step</span></div>
          <table className={dataTable}>
            <thead>
              <tr>{Object.keys(sim.summary).map(k => <th key={k}>{k}</th>)}</tr>
            </thead>
            <tbody>
              {sim.frames.slice(1).map((f, i) => (<tr key={i}>
                  {Object.keys(sim.summary).map(k => (<td key={k}>
                      {typeof f.metrics[k] === 'number'
                        ? Math.round(f.metrics[k] * 100) / 100
                        : '–'}
                    </td>))}
                </tr>))}
            </tbody>
          </table>
        </div>)}
    </>);
}
