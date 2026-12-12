import { describeOp } from '../engines/threads.js';
import { roundRect, panel, mono } from './canvas.js';
import { seriesToken } from './palette.js';
export const THREAD_W = 980;
const TOP = 36;
const COL_X = 250;
const COL_W = 160;
const COL_GAP = 16;
const ROW_H = 26;
const SHARED_H = 140;
const locksPanelH = (lockCount) => (lockCount ? 40 + lockCount * 26 + 10 : 0);
const leftColumnH = (lockCount) => SHARED_H + (lockCount ? 12 + locksPanelH(lockCount) : 0);
const threadColumnH = (maxOps) => 52 + maxOps * ROW_H + 14;
/** The stage is as tall as whichever column needs more room — the thread
 *  instruction lists, or shared memory stacked above the locks. */
export const threadStageHeight = (maxOps, lockCount) => TOP + Math.max(threadColumnH(maxOps), leftColumnH(lockCount)) + 26;
export function drawThreadStage(args) {
    const { ctx, a, b, e, css, w, h } = args;
    const sim = args.sim;
    const maxOps = Math.max(...sim.threads.map(t => t.ops.length));
    const bodyH = threadColumnH(maxOps);
    ctx.clearRect(0, 0, w, h);
    const sharedKey = Object.keys(a.shared)[0] ?? 'counter';
    const value = a.shared[sharedKey] ?? 0;
    const expected = a.metrics.expected;
    const lost = a.metrics.lost;
    const locks = Object.keys(a.permits);
    /* ---------- shared memory ---------- */
    const panelH = SHARED_H;
    panel(ctx, css, 18, TOP, 210, panelH, { label: 'SHARED MEMORY' });
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 10);
    ctx.fillText(sharedKey, 34, TOP + 46);
    // the value flashes when a store lands on it
    const justStored = b.ranOp?.kind === 'store';
    ctx.fillStyle = justStored ? css('--accent') : css('--text-primary');
    ctx.font = mono(css, 42, 700);
    ctx.fillText(String(value), 34, TOP + 92);
    ctx.font = mono(css, 10);
    ctx.fillStyle = css('--text-faint');
    ctx.fillText(`expected ${expected}`, 34, TOP + 114);
    if (lost > 0) {
        ctx.fillStyle = css('--bad');
        ctx.fillText(`${lost} update${lost > 1 ? 's' : ''} lost`, 34, TOP + 130);
    }
    ctx.restore();
    /* ---------- locks ---------- */
    if (locks.length) {
        const ly = TOP + panelH + 12;
        panel(ctx, css, 18, ly, 210, locksPanelH(locks.length), { label: 'LOCKS' });
        locks.forEach((name, i) => {
            const free = a.permits[name] ?? 0;
            const cap = sim.capacity[name] ?? 1;
            const held = a.holders[name] ?? [];
            const y = ly + 42 + i * 26;
            ctx.save();
            ctx.beginPath();
            ctx.arc(36, y - 4, 6, 0, Math.PI * 2);
            ctx.fillStyle = free > 0 ? css('--good') : css('--bad');
            ctx.fill();
            ctx.fillStyle = css('--text-primary');
            ctx.font = mono(css, 11);
            ctx.textAlign = 'left';
            ctx.fillText(cap > 1 ? `${name} (${cap})` : name, 50, y);
            ctx.fillStyle = css('--text-faint');
            ctx.font = mono(css, 10);
            // a mutex reads as held/free; a counting semaphore reads as permits left
            const detail = cap === 1
                ? (held.length ? `held by ${sim.threads[held[0]].id}` : 'free')
                : `${free}/${cap} free${held.length ? ' · ' + held.map(hi => sim.threads[hi].id).join(' ') : ''}`;
            ctx.fillText(detail, 50, y + 14);
            ctx.restore();
        });
    }
    /* ---------- one column per thread ---------- */
    sim.threads.forEach((thread, i) => {
        const x = COL_X + i * (COL_W + COL_GAP);
        const colour = css(seriesToken(i));
        const running = a.active === i;
        const blocked = a.blocked[i];
        const done = a.done[i];
        ctx.save();
        ctx.strokeStyle = running ? colour : css('--line');
        ctx.lineWidth = running ? 1.8 : 1;
        ctx.fillStyle = css('--surface-2');
        roundRect(ctx, x, TOP, COL_W, bodyH, 12);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        // header: thread name, state, register
        ctx.save();
        ctx.textAlign = 'left';
        ctx.fillStyle = colour;
        ctx.font = mono(css, 12, 700);
        ctx.fillText(thread.id, x + 12, TOP + 22);
        ctx.font = mono(css, 9);
        ctx.textAlign = 'right';
        ctx.fillStyle = done ? css('--text-faint') : blocked ? css('--bad') : running ? css('--good') : css('--text-faint');
        ctx.fillText(done ? 'done' : blocked ? 'BLOCKED' : running ? 'running' : 'ready', x + COL_W - 12, TOP + 22);
        // private register
        const reg = a.regs[i];
        const regKeys = Object.keys(reg);
        ctx.textAlign = 'left';
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.fillText(regKeys.length ? `r = ${reg[regKeys[0]]}` : 'r = –', x + 12, TOP + 40);
        ctx.restore();
        // instruction list
        thread.ops.forEach((op, k) => {
            const y = TOP + 52 + k * ROW_H;
            const isCurrent = k === a.pcs[i];
            const isPast = k < a.pcs[i];
            ctx.save();
            if (isCurrent) {
                ctx.fillStyle = running ? colour : css('--surface-1');
                ctx.globalAlpha = running ? 0.18 + 0.12 * Math.sin(e * Math.PI) : 1;
                roundRect(ctx, x + 7, y, COL_W - 14, ROW_H - 3, 6);
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.strokeStyle = blocked ? css('--bad') : colour;
                ctx.lineWidth = 1.2;
                roundRect(ctx, x + 7, y, COL_W - 14, ROW_H - 3, 6);
                ctx.stroke();
            }
            ctx.globalAlpha = isPast ? 0.42 : 1;
            ctx.fillStyle = isPast ? css('--text-faint') : css('--text-primary');
            ctx.font = mono(css, 10.5, isCurrent ? 700 : 500);
            ctx.textAlign = 'left';
            ctx.fillText(describeOp(op), x + 15, y + 16);
            ctx.restore();
        });
    });
    /* ---------- deadlock banner ---------- */
    if (sim.deadlocked && a.active === null && a.t === sim.duration) {
        ctx.save();
        ctx.fillStyle = css('--bad');
        ctx.font = mono(css, 12, 700);
        ctx.textAlign = 'center';
        ctx.fillText('DEADLOCK — every remaining thread is waiting on a lock', w / 2, TOP + bodyH + 22);
        ctx.restore();
    }
}
