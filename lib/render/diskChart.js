import { mono } from './canvas.js';
export const DISKCHART_W = 980;
export const DISKCHART_H = 240;
/** The head's journey: cylinder across, time downward. The shape of this
 *  line is the whole comparison between the algorithms. */
export function drawDiskChart(args) {
    const { ctx, css, w, h, time } = args;
    const sim = args.sim;
    const max = sim.config.cylinders - 1;
    const left = 46, right = 24, top = 26, bottom = 22;
    const plotW = w - left - right;
    const plotH = h - top - bottom;
    const steps = Math.max(1, sim.path.length - 1);
    const xAt = (c) => left + (plotW * c) / max;
    const yAt = (s) => top + (plotH * s) / steps;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.strokeStyle = css('--line');
    ctx.lineWidth = 1;
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9);
    ctx.textAlign = 'center';
    for (let c = 0; c <= max; c += Math.ceil(max / 8 / 10) * 10) {
        ctx.beginPath();
        ctx.moveTo(xAt(c), top);
        ctx.lineTo(xAt(c), top + plotH);
        ctx.stroke();
        ctx.fillText(String(c), xAt(c), top - 10);
    }
    ctx.textAlign = 'left';
    ctx.fillText('time', 8, top + 10);
    ctx.restore();
    // the path so far, then the remainder ghosted
    const drawn = Math.min(sim.path.length - 1, Math.floor(time));
    ctx.save();
    ctx.strokeStyle = css('--line-strong');
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    sim.path.forEach((c, s) => (s === 0 ? ctx.moveTo(xAt(c), yAt(s)) : ctx.lineTo(xAt(c), yAt(s))));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = css('--accent');
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let s = 0; s <= drawn; s++) {
        const c = sim.path[s];
        if (s === 0)
            ctx.moveTo(xAt(c), yAt(s));
        else
            ctx.lineTo(xAt(c), yAt(s));
    }
    ctx.stroke();
    for (let s = 0; s <= drawn; s++) {
        ctx.fillStyle = css('--accent');
        ctx.beginPath();
        ctx.arc(xAt(sim.path[s]), yAt(s), 3.2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}
