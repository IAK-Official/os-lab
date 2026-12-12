import { roundRect, panel, mono } from './canvas.js';
export const DISK_W = 980;
export const DISK_H = 190;
/** The platter as a number line: every cylinder the arm can reach, the
 *  requests waiting on it, and where the arm is now. */
export function drawDiskStage(args) {
    const { ctx, a, b, e, css, w, h } = args;
    const sim = args.sim;
    const max = sim.config.cylinders - 1;
    const left = 46, right = 46, axisY = 112;
    const plotW = w - left - right;
    const xAt = (c) => left + (plotW * c) / max;
    ctx.clearRect(0, 0, w, h);
    panel(ctx, css, 18, 28, w - 36, h - 48, { label: 'PLATTER — CYLINDER 0 TO ' + max });
    // axis
    ctx.save();
    ctx.strokeStyle = css('--line-strong');
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(left, axisY);
    ctx.lineTo(left + plotW, axisY);
    ctx.stroke();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9);
    ctx.textAlign = 'center';
    for (let c = 0; c <= max; c += Math.ceil(max / 8 / 10) * 10) {
        ctx.beginPath();
        ctx.moveTo(xAt(c), axisY);
        ctx.lineTo(xAt(c), axisY + 5);
        ctx.stroke();
        ctx.fillText(String(c), xAt(c), axisY + 17);
    }
    ctx.restore();
    // requests: pending above the axis, served below and faded
    sim.config.requests.forEach(c => {
        const pending = a.pending.includes(c);
        const justServed = b.served === c && !pending;
        ctx.save();
        ctx.globalAlpha = pending ? 1 : 0.3;
        ctx.fillStyle = pending ? css('--s1') : css('--text-faint');
        const y = pending ? axisY - 34 : axisY + 24;
        roundRect(ctx, xAt(c) - 11, y, 22, 18, 4);
        ctx.fill();
        ctx.fillStyle = pending ? '#fff' : css('--surface-1');
        ctx.font = mono(css, 9, 600);
        ctx.textAlign = 'center';
        ctx.fillText(String(c), xAt(c), y + 12.5);
        if (justServed) {
            ctx.strokeStyle = css('--good');
            ctx.lineWidth = 2;
            ctx.globalAlpha = 1 - e;
            roundRect(ctx, xAt(c) - 13, y - 2, 26, 22, 5);
            ctx.stroke();
        }
        ctx.restore();
    });
    // the arm, interpolated between the two frames
    const hx = xAt(a.head + (b.head - a.head) * e);
    ctx.save();
    ctx.strokeStyle = css('--accent');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, axisY - 46);
    ctx.lineTo(hx, axisY + 10);
    ctx.stroke();
    ctx.fillStyle = css('--accent');
    ctx.beginPath();
    ctx.arc(hx, axisY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = mono(css, 10, 700);
    ctx.textAlign = 'center';
    ctx.fillText('HEAD', hx, axisY - 52);
    ctx.restore();
    // running total
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9.5);
    ctx.textAlign = 'right';
    ctx.fillText(`${a.metrics.served}/${a.metrics.total} served · ${a.metrics.movement} cylinders travelled`, w - 30, 45);
    ctx.restore();
}
