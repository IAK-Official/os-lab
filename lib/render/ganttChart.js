import { roundRect, mono } from './canvas.js';
import { seriesToken } from './palette.js';
export const GANTT_W = 980;
export const ROW_H = 26;
export const ROW_GAP = 8;
export const ganttHeight = (cores) => 16 + cores * (ROW_H + ROW_GAP) + 14;
/** Filled by the last draw so the shell can map pointer position to a segment. */
export let ganttHits = [];
export function drawGantt(args) {
    const { ctx, css, w, h, time } = args;
    const sim = args.sim;
    const left = 42, right = 16, top = 16;
    const span = Math.max(1, sim.summary.makespan);
    const plotW = w - left - right;
    ctx.clearRect(0, 0, w, h);
    ganttHits = [];
    // time axis — recessive
    ctx.save();
    ctx.strokeStyle = css('--line');
    ctx.lineWidth = 1;
    ctx.font = mono(css, 9);
    ctx.fillStyle = css('--text-faint');
    ctx.textAlign = 'center';
    const stepT = span > 30 ? 5 : span > 14 ? 2 : 1;
    for (let t = 0; t <= span; t += stepT) {
        const x = left + (plotW * t) / span;
        ctx.beginPath();
        ctx.moveTo(x, top - 4);
        ctx.lineTo(x, top + sim.cores * (ROW_H + ROW_GAP) - ROW_GAP);
        ctx.stroke();
        ctx.fillText(String(t), x, top - 8);
    }
    ctx.restore();
    sim.gantt.forEach((row, k) => {
        const y = top + k * (ROW_H + ROW_GAP);
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.textAlign = 'left';
        ctx.fillText('CPU' + k, 4, y + ROW_H / 2 + 3);
        ctx.fillStyle = css('--surface-2');
        roundRect(ctx, left, y, plotW, ROW_H, 5);
        ctx.fill();
        ctx.restore();
        for (const seg of row) {
            const p = sim.procs[seg.pi];
            const x = left + (plotW * seg.start) / span;
            // 2px gap between adjacent fills so neighbouring slices stay distinct
            const segW = Math.max(2, (plotW * (seg.end - seg.start)) / span - 2);
            ctx.save();
            ctx.fillStyle = css(seriesToken(sim.colorOf[seg.pi] ?? seg.pi));
            roundRect(ctx, x, y, segW, ROW_H, 4);
            ctx.fill();
            if (segW > 22) {
                ctx.fillStyle = '#fff';
                ctx.font = mono(css, 10.5, 600);
                ctx.textAlign = 'center';
                ctx.fillText(p.id, x + segW / 2, y + ROW_H / 2 + 3.5);
            }
            ctx.restore();
            ganttHits.push({
                x, y, w: segW, h: ROW_H,
                label: `${p.id} on CPU${k}\nt ${seg.start} → ${seg.end}  (${seg.end - seg.start} ticks)\nburst ${p.burst} · arrived t=${p.arrival}`
            });
        }
    });
    // playhead
    const ph = left + (plotW * Math.min(time, span)) / span;
    ctx.save();
    ctx.strokeStyle = css('--text-primary');
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(ph, top - 6);
    ctx.lineTo(ph, top + sim.cores * (ROW_H + ROW_GAP) - ROW_GAP + 3);
    ctx.stroke();
    ctx.fillStyle = css('--text-primary');
    ctx.beginPath();
    ctx.moveTo(ph, top - 6);
    ctx.lineTo(ph - 4, top - 11);
    ctx.lineTo(ph + 4, top - 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}
