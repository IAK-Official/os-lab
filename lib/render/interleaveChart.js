import { describeOp } from '../engines/threads.js';
import { roundRect, mono } from './canvas.js';
import { seriesToken } from './palette.js';
export const INTERLEAVE_W = 980;
const ROW_H = 26;
const GAP = 6;
export const interleaveHeight = (threads) => 22 + threads * (ROW_H + GAP) + 16;
export let interleaveHits = [];
const SHORT = {
    load: 'load', add: 'add', store: 'store', lock: 'lock', unlock: 'unlock'
};
export function drawInterleaveChart(args) {
    const { ctx, css, w, h, time } = args;
    const sim = args.sim;
    const n = sim.threads.length;
    const steps = Math.max(1, sim.trace.length);
    const left = 44, right = 14, top = 22;
    const plotW = w - left - right;
    const cell = plotW / steps;
    ctx.clearRect(0, 0, w, h);
    interleaveHits = [];
    // step numbers along the top
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9);
    ctx.textAlign = 'center';
    const every = steps > 24 ? 4 : steps > 12 ? 2 : 1;
    for (let s = 0; s < steps; s += every)
        ctx.fillText(String(s + 1), left + cell * (s + 0.5), top - 8);
    ctx.restore();
    sim.threads.forEach((thread, i) => {
        const y = top + i * (ROW_H + GAP);
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.textAlign = 'left';
        ctx.fillText(thread.id, 6, y + ROW_H / 2 + 3);
        ctx.fillStyle = css('--surface-2');
        roundRect(ctx, left, y, plotW, ROW_H, 5);
        ctx.fill();
        ctx.restore();
    });
    sim.trace.forEach((entry, s) => {
        const y = top + entry.thread * (ROW_H + GAP);
        const x = left + cell * s;
        const cw = Math.max(2, cell - 2);
        const reached = s < Math.floor(time);
        ctx.save();
        ctx.globalAlpha = reached ? 1 : 0.28;
        ctx.fillStyle = css(seriesToken(entry.thread));
        roundRect(ctx, x, y, cw, ROW_H, 4);
        ctx.fill();
        if (cw > 30) {
            ctx.fillStyle = '#fff';
            ctx.font = mono(css, 9, 600);
            ctx.textAlign = 'center';
            ctx.fillText(SHORT[entry.op.kind] ?? entry.op.kind, x + cw / 2, y + ROW_H / 2 + 3);
        }
        ctx.restore();
        interleaveHits.push({
            x, y, w: cw, h: ROW_H,
            label: `step ${s + 1} · ${sim.threads[entry.thread].id}\n${describeOp(entry.op)}`
        });
    });
    // playhead
    const ph = left + cell * Math.min(Math.max(time, 0), steps);
    ctx.save();
    ctx.strokeStyle = css('--text-primary');
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(ph, top - 5);
    ctx.lineTo(ph, top + n * (ROW_H + GAP) - GAP + 3);
    ctx.stroke();
    ctx.restore();
}
