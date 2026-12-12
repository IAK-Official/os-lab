import { mono } from './canvas.js';
import { seriesToken } from './palette.js';
export const FAULT_W = 980;
export const FAULT_H = 170;
/** Cumulative page faults against position in the reference string.
 *  One line per frame-count track; lines are named at their ends rather than
 *  in a legend, so the two can be told apart without colour. */
export function drawFaultChart(args) {
    const { ctx, css, w, h, time } = args;
    const sim = args.sim;
    const left = 38, right = 104, top = 16, bottom = 38;
    const plotW = w - left - right;
    const plotH = h - top - bottom;
    const n = sim.refs.length;
    const maxFaults = Math.max(1, ...sim.faultCurves.map(c => c[c.length - 1] ?? 0));
    ctx.clearRect(0, 0, w, h);
    const xAt = (i) => left + (plotW * i) / n;
    const yAt = (f) => top + plotH - (plotH * f) / maxFaults;
    // recessive grid + axes
    ctx.save();
    ctx.strokeStyle = css('--line');
    ctx.lineWidth = 1;
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9);
    const yStep = maxFaults > 12 ? 5 : maxFaults > 6 ? 2 : 1;
    ctx.textAlign = 'right';
    for (let f = 0; f <= maxFaults; f += yStep) {
        const y = yAt(f);
        ctx.beginPath();
        ctx.moveTo(left, y);
        ctx.lineTo(left + plotW, y);
        ctx.stroke();
        ctx.fillText(String(f), left - 6, y + 3);
    }
    ctx.textAlign = 'center';
    const xStep = n > 16 ? 5 : 2;
    for (let i = 0; i <= n; i += xStep)
        ctx.fillText(String(i), xAt(i), top + plotH + 14);
    ctx.fillText('reference #', left + plotW / 2, top + plotH + 29);
    ctx.restore();
    // end labels are nudged apart when two lines finish close together
    const endTotals = sim.faultCurves.map(c => c[c.length - 1] ?? 0);
    const order = endTotals.map((v, k) => ({ k, y: yAt(v) })).sort((p1, p2) => p1.y - p2.y);
    const labelY = [];
    order.forEach((o, idx) => {
        const prev = idx > 0 ? labelY[order[idx - 1].k] : -Infinity;
        labelY[o.k] = Math.max(o.y, prev + 30);
    });
    // one step-line per track
    sim.faultCurves.forEach((curve, k) => {
        const colour = css(seriesToken(k));
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(xAt(0), yAt(0));
        let prev = 0;
        for (let i = 0; i < curve.length; i++) {
            ctx.lineTo(xAt(i), yAt(prev));
            ctx.lineTo(xAt(i), yAt(curve[i]));
            ctx.lineTo(xAt(i + 1), yAt(curve[i]));
            prev = curve[i];
        }
        ctx.stroke();
        // direct label at the end of the line — no legend needed
        const endY = yAt(curve[curve.length - 1] ?? 0);
        const ly = labelY[k];
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(xAt(n), endY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (Math.abs(ly - endY) > 2) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xAt(n) + 4, endY);
            ctx.lineTo(xAt(n) + 8, ly - 4);
            ctx.stroke();
        }
        ctx.fillStyle = css('--text-secondary');
        ctx.font = mono(css, 10);
        ctx.textAlign = 'left';
        ctx.fillText(`${sim.sizes[k]} frames`, xAt(n) + 10, ly - 3);
        ctx.fillStyle = css('--text-primary');
        ctx.font = mono(css, 11, 600);
        ctx.fillText(`${curve[curve.length - 1] ?? 0} faults`, xAt(n) + 10, ly + 10);
        ctx.restore();
    });
    // playhead
    const ph = xAt(Math.min(time, n));
    ctx.save();
    ctx.strokeStyle = css('--text-primary');
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(ph, top - 6);
    ctx.lineTo(ph, top + plotH);
    ctx.stroke();
    ctx.restore();
}
