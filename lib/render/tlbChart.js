import { frameIndex } from '../types.js';
import { roundRect, mono } from './canvas.js';
export const TLBCHART_W = 980;
export const TLBCHART_H = 120;
/** One cell per access: green for a TLB hit, amber for a miss, red for a
 *  page fault. The pattern makes locality visible at a glance. */
export function drawTlbChart(args) {
    const { ctx, css, w, h, time } = args;
    const sim = args.sim;
    const n = Math.max(1, sim.config.accesses.length);
    const left = 46, right = 120, top = 34;
    const plotW = w - left - right;
    const cell = plotW / n;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9.5);
    ctx.textAlign = 'left';
    ctx.fillText('ACCESS', 8, top + 18);
    ctx.restore();
    sim.frames.slice(1).forEach((f, i) => {
        const reached = i < Math.floor(time);
        const colour = !f.resident ? css('--bad') : f.tlbHit ? css('--good') : css('--warn');
        ctx.save();
        ctx.globalAlpha = reached ? 1 : 0.25;
        ctx.fillStyle = colour;
        roundRect(ctx, left + i * cell, top, Math.max(2, cell - 2), 26, 3);
        ctx.fill();
        if (cell > 22) {
            ctx.fillStyle = '#fff';
            ctx.font = mono(css, 9, 600);
            ctx.textAlign = 'center';
            ctx.fillText(String(f.page), left + i * cell + (cell - 2) / 2, top + 17);
        }
        ctx.restore();
    });
    // legend and the headline number
    // clamp like every other frame lookup: a playhead can briefly outrun its sim
    const m = sim.frames[frameIndex(time, sim.frames.length)].metrics;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = mono(css, 9.5);
    [['--good', 'TLB hit'], ['--warn', 'TLB miss'], ['--bad', 'page fault']].forEach(([tok, label], i) => {
        ctx.fillStyle = css(tok);
        roundRect(ctx, left + i * 100, top + 38, 9, 9, 2);
        ctx.fill();
        ctx.fillStyle = css('--text-secondary');
        ctx.fillText(label, left + i * 100 + 14, top + 47);
    });
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9.5);
    ctx.textAlign = 'right';
    ctx.fillText('effective access time', w - 18, top + 14);
    ctx.fillStyle = css('--text-primary');
    ctx.font = mono(css, 17, 700);
    ctx.fillText(`${m.eat.toFixed(1)} ns`, w - 18, top + 38);
    ctx.restore();
}
