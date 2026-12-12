import { roundRect, panel, arrow, mono } from './canvas.js';
import { seriesToken } from './palette.js';
export const STAGE_W = 980;
export const STAGE_H = 300;
const ZONES = {
    arrivals: { x: 18, y: 36, w: 132, h: 238, label: 'INCOMING' },
    ready: { x: 172, y: 113, w: 430, h: 84, label: 'READY QUEUE' },
    cpu: { x: 634, y: 36, w: 200, h: 238, label: 'CPU CORES' },
    done: { x: 858, y: 36, w: 104, h: 238, label: 'COMPLETED' }
};
const LANE_Y = 155;
const QUEUE_SLOTS = 7;
/** incoming chips beyond this are summarised rather than drawn */
const INCOMING_SHOWN = 6;
function slotPos(zone, idx, nCores) {
    if (zone === 'future')
        return { x: ZONES.arrivals.x + 60, y: ZONES.arrivals.y + 48 + idx * 28 };
    if (zone === 'ready')
        return { x: ZONES.ready.x + 42 + idx * 52, y: ZONES.ready.y + 42 };
    if (zone === 'core') {
        const z = ZONES.cpu;
        return { x: z.x + z.w / 2, y: z.y + (z.h * (idx + 0.5)) / Math.max(1, nCores) };
    }
    return { x: ZONES.done.x + 52, y: ZONES.done.y + 48 + idx * 28 };
}
export function drawSchedulingStage(args) {
    const { ctx, a, b, e, css, w, h, time } = args;
    const sim = args.sim;
    const n = sim.cores;
    ctx.clearRect(0, 0, w, h);
    for (const z of Object.values(ZONES))
        panel(ctx, css, z.x, z.y, z.w, z.h, { label: z.label });
    arrow(ctx, css, ZONES.arrivals.x + ZONES.arrivals.w + 4, LANE_Y, ZONES.ready.x - 4, true, time);
    arrow(ctx, css, ZONES.ready.x + ZONES.ready.w + 4, LANE_Y, ZONES.cpu.x - 4, true, time);
    arrow(ctx, css, ZONES.cpu.x + ZONES.cpu.w + 4, LANE_Y, ZONES.done.x - 4, true, time);
    // core sockets — solid outline while occupied, dashed while idle
    for (let k = 0; k < n; k++) {
        const p = slotPos('core', k, n);
        const busy = Object.values(a.slots).some(s => s.zone === 'core' && s.idx === k);
        ctx.save();
        ctx.strokeStyle = busy ? css('--accent') : css('--line-strong');
        ctx.setLineDash(busy ? [] : [3, 4]);
        ctx.lineWidth = busy ? 1.6 : 1.2;
        roundRect(ctx, p.x - 34, p.y - 23, 68, 46, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 8.5);
        ctx.textAlign = 'left';
        ctx.fillText('CPU' + k, p.x - 32, p.y - 28);
        ctx.restore();
    }
    // empty queue sockets
    for (let i = 0; i < QUEUE_SLOTS; i++) {
        const p = slotPos('ready', i, n);
        ctx.save();
        ctx.strokeStyle = css('--line');
        ctx.setLineDash([2, 4]);
        ctx.lineWidth = 1;
        roundRect(ctx, p.x - 23, p.y - 17, 46, 34, 8);
        ctx.stroke();
        ctx.restore();
    }
    sim.procs.forEach((p, i) => {
        const sa = a.slots[p.id];
        if (!sa)
            return;
        const sb = b.slots[p.id] ?? sa;
        const pa = slotPos(sa.zone, sa.idx, n);
        const pb = slotPos(sb.zone, sb.idx, n);
        const x = pa.x + (pb.x - pa.x) * e;
        const y = pa.y + (pb.y - pa.y) * e;
        const futureA = sa.zone === 'future';
        const futureB = sb.zone === 'future';
        // 0 while the job has not arrived, 1 once it is in the system; a job
        // arriving this tick grows and fades in as it crosses
        const arrive = futureA ? (futureB ? 0 : e) : 1;
        const done = sa.zone === 'done';
        const frac = p.burst ? a.remaining[i] / p.burst : 0;
        const bw = 40 + 6 * arrive;
        const bh = 26 + 8 * arrive;
        const colour = css(seriesToken(sim.colorOf[i] ?? i));
        if (futureA && sa.idx >= INCOMING_SHOWN)
            return; // summarised below instead
        ctx.save();
        ctx.globalAlpha = 0.34 + 0.66 * arrive;
        if (arrive > 0.5) {
            ctx.shadowColor = 'rgba(0,0,0,.18)';
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = 2;
        }
        ctx.fillStyle = done ? css('--surface-1') : colour;
        roundRect(ctx, x - bw / 2, y - bh / 2, bw, bh, 7 + arrive);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        if (done) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        if (!done && arrive > 0.85) {
            ctx.fillStyle = 'rgba(255,255,255,.34)';
            roundRect(ctx, x - 16, y + 7, 32, 4, 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.95)';
            roundRect(ctx, x - 16, y + 7, Math.max(2, 32 * frac), 4, 2);
            ctx.fill();
        }
        ctx.fillStyle = done ? colour : '#fff';
        ctx.font = mono(css, 11 + arrive, 600);
        ctx.textAlign = 'center';
        ctx.fillText(p.id, x, done ? y + 4 : y + (arrive > 0.85 ? 1 : 4));
        if (done) {
            ctx.fillStyle = css('--text-faint');
            ctx.font = mono(css, 8);
            ctx.fillText('✓', x + 17, y - 6);
        }
        // show whichever number the policy is actually deciding by: the effective
        // priority under aging, or the queue level under MLFQ
        if ((sim.algo === 'prio' || sim.algo === 'mlfq') && !done && arrive > 0.85) {
            const mlfq = sim.algo === 'mlfq';
            const eff = mlfq ? a.levels[i] : a.effPrio[i];
            const boosted = mlfq ? eff === 0 : eff < p.prio;
            const bx = x + bw / 2 - 2;
            const by = y - bh / 2 + 1;
            ctx.beginPath();
            ctx.arc(bx, by, 8, 0, Math.PI * 2);
            ctx.fillStyle = css('--surface-1');
            ctx.fill();
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = boosted ? css('--good') : css('--line-strong');
            ctx.stroke();
            ctx.fillStyle = boosted ? css('--good') : css('--text-secondary');
            ctx.font = mono(css, 9, 700);
            ctx.textAlign = 'center';
            ctx.fillText(mlfq ? 'Q' + eff : String(eff), bx, by + 3);
        }
        if (futureA) {
            ctx.globalAlpha = 1 - arrive;
            ctx.fillStyle = css('--text-faint');
            ctx.font = mono(css, 8.5);
            ctx.textAlign = 'left';
            ctx.fillText('t=' + p.arrival, x + 25, y + 3);
        }
        ctx.restore();
    });
    // how many jobs have not arrived yet but are not drawn
    const hidden = Object.values(a.slots).filter(s => s.zone === 'future' && s.idx >= INCOMING_SHOWN).length;
    if (hidden > 0) {
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.textAlign = 'center';
        ctx.fillText(`+${hidden} more`, ZONES.arrivals.x + ZONES.arrivals.w / 2, ZONES.arrivals.y + ZONES.arrivals.h - 14);
        ctx.restore();
    }
    const waiting = Object.values(a.slots).filter(s => s.zone === 'ready').length;
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9.5);
    ctx.textAlign = 'right';
    ctx.fillText(`${waiting} waiting`, ZONES.ready.x + ZONES.ready.w - 11, ZONES.ready.y + 17);
    ctx.fillText(`${a.metrics.completed}/${a.metrics.total}`, ZONES.done.x + ZONES.done.w - 11, ZONES.done.y + 17);
    ctx.restore();
}
