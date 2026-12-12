'use client';

import { useEffect, useRef, useState } from 'react';
import { createThemeReader, easeInOut } from '@/lib/render/canvas';
/** Below this the labels stop being readable, so the card scrolls instead of shrinking. */
const MIN_W = 640;
export function SimCanvas({ sim, timeRef, draw, logicalW, logicalH, hits, ariaLabel }) {
    const canvasRef = useRef(null);
    const wrapRef = useRef(null);
    const theme = useRef(createThemeReader());
    const [tip, setTip] = useState(null);
    // the renderer reads CSS variables, so drop the cache when the theme flips
    useEffect(() => {
        const obs = new MutationObserver(() => theme.current.invalidate());
        obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
        return () => obs.disconnect();
    }, []);
    useEffect(() => {
        const canvas = canvasRef.current;
        const wrap = wrapRef.current;
        if (!canvas || !wrap)
            return;
        const ctx = canvas.getContext('2d');
        if (!ctx)
            return;
        let raf = 0;
        let cssW = 0;
        const fit = () => {
            const target = Math.max(wrap.clientWidth, MIN_W);
            if (target === cssW)
                return;
            cssW = target;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.round(logicalW * dpr);
            canvas.height = Math.round(logicalH * dpr);
            canvas.style.width = cssW + 'px';
            canvas.style.height = (logicalH * cssW) / logicalW + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const ro = new ResizeObserver(fit);
        ro.observe(wrap);
        fit();
        const loop = () => {
            const last = sim.frames.length - 1;
            const time = timeRef.current;
            const i = Math.max(0, Math.min(Math.floor(time) || 0, last));
            const j = Math.min(i + 1, last);
            draw({
                ctx, a: sim.frames[i], b: sim.frames[j], e: easeInOut(Math.max(0, Math.min(1, time - i))),
                sim, css: theme.current.css, w: logicalW, h: logicalH, time
            });
            raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
        return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    }, [sim, draw, logicalW, logicalH, timeRef]);
    const onMove = (ev) => {
        if (!hits)
            return;
        const r = ev.currentTarget.getBoundingClientRect();
        const sx = r.width / logicalW;
        const sy = r.height / logicalH;
        const x = (ev.clientX - r.left) / sx;
        const y = (ev.clientY - r.top) / sy;
        const hit = hits().find(g => x >= g.x && x <= g.x + g.w && y >= g.y && y <= g.y + g.h);
        setTip(hit ? { x: ev.clientX, y: ev.clientY, text: hit.label } : null);
    };
    return (<div className="pt-1.5 px-1.5 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:bg-[var(--line-strong)] [&::-webkit-scrollbar-thumb]:rounded-[3px] [&_canvas]:block" ref={wrapRef}>
      <canvas ref={canvasRef} role="img" aria-label={ariaLabel} onMouseMove={onMove} onMouseLeave={() => setTip(null)}/>
      {tip && (<div className="fixed z-[60] pointer-events-none bg-[var(--text-primary)] text-[var(--page)] font-mono text-[11px] px-[9px] py-1.5 rounded-[7px] whitespace-pre leading-[1.45]" style={{ left: Math.min(window.innerWidth - 210, tip.x + 14), top: tip.y - 46 }}>
          {tip.text}
        </div>)}
    </div>);
}
