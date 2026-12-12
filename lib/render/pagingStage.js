import { roundRect, panel, mono, clamp } from './canvas.js';
import { pageToken, seriesToken } from './palette.js';
export const PAGING_W = 980;
const TAPE_Y = 38;
const TAPE_H = 30;
const TRACK_TOP = 104;
const TRACK_H = 118;
const BOX_W = 76;
const BOX_H = 58;
const BOX_GAP = 12;
export const pagingStageHeight = (tracks) => TRACK_TOP + tracks * TRACK_H + 6;
function tapeGeom(n, w) {
    const span = w - 80;
    const pitch = Math.min(36, span / Math.max(1, n));
    return { x0: 40, pitch, bw: Math.max(14, pitch - 6) };
}
function slotX(s) { return 48 + s * (BOX_W + BOX_GAP); }
export function drawPagingStage(args) {
    const { ctx, a, b, e, css, w, h } = args;
    const sim = args.sim;
    const refs = sim.refs;
    const { x0, pitch, bw } = tapeGeom(refs.length, w);
    ctx.clearRect(0, 0, w, h);
    /* ---------- reference tape ---------- */
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 9.5, 600);
    ctx.textAlign = 'left';
    ctx.fillText('REFERENCE STRING', 40, TAPE_Y - 10);
    ctx.restore();
    // past the halfway point of the flight, the next reference is the one being acted on
    const cursor = e > 0.5 && b.i >= 0 ? b.i : a.i;
    const headTrack = (e > 0.5 ? b.tracks[0] : a.tracks[0]) ?? a.tracks[0];
    refs.forEach((page, i) => {
        const x = x0 + i * pitch;
        const isPast = i <= cursor;
        const isCurrent = i === cursor;
        ctx.save();
        ctx.globalAlpha = isPast ? 1 : 0.4;
        ctx.fillStyle = isCurrent ? css(pageToken(page)) : css('--surface-2');
        roundRect(ctx, x, TAPE_Y, bw, TAPE_H, 6);
        ctx.fill();
        if (!isCurrent) {
            ctx.strokeStyle = css('--line');
            ctx.lineWidth = 1;
            ctx.stroke();
        }
        ctx.fillStyle = isCurrent ? '#fff' : css(isPast ? '--text-primary' : '--text-faint');
        ctx.font = mono(css, 11, isCurrent ? 700 : 500);
        ctx.textAlign = 'center';
        ctx.fillText(String(page), x + bw / 2, TAPE_Y + TAPE_H / 2 + 4);
        ctx.restore();
    });
    // hit / fault ticks under every reference already processed
    for (let i = 0; i <= cursor && i < refs.length; i++) {
        const wasHit = sim.frames[i + 1]?.tracks[0]?.hit;
        if (wasHit == null)
            continue;
        ctx.save();
        ctx.fillStyle = wasHit ? css('--good') : css('--bad');
        roundRect(ctx, x0 + i * pitch, TAPE_Y + TAPE_H + 4, bw, 3, 1.5);
        ctx.fill();
        ctx.restore();
    }
    // verdict for the reference that has already been applied
    if (headTrack?.hit != null) {
        const hit = headTrack.hit;
        const label = hit ? 'HIT' : 'PAGE FAULT';
        ctx.save();
        ctx.font = mono(css, 10, 700);
        const tw = ctx.measureText(label).width + 18;
        ctx.fillStyle = hit ? css('--good') : css('--bad');
        roundRect(ctx, w - tw - 28, TAPE_Y + 3, tw, 23, 999);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.fillText(label, w - tw / 2 - 28, TAPE_Y + 18);
        ctx.restore();
    }
    /* ---------- one row of physical frames per track ---------- */
    a.tracks.forEach((track, k) => {
        const top = TRACK_TOP + k * TRACK_H;
        const next = b.tracks[k];
        const panelW = w - 64;
        panel(ctx, css, 32, top, panelW, TRACK_H - 14, {
            label: `${track.size} PHYSICAL FRAME${track.size > 1 ? 'S' : ''}`
        });
        // running tally, right-aligned on the panel's header line
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.textAlign = 'right';
        ctx.fillText(`${track.faults} faults · ${track.hits} hits`, 32 + panelW - 12, top + 17);
        ctx.restore();
        for (let s = 0; s < track.size; s++) {
            const x = slotX(s);
            const y = top + 34;
            const page = track.slots[s];
            const incoming = next && !next.hit && next.targetSlot === s;
            const flashing = next && next.hit && next.targetSlot === s;
            // socket
            ctx.save();
            ctx.strokeStyle = css('--line-strong');
            ctx.setLineDash(page === null ? [3, 4] : []);
            ctx.lineWidth = 1.1;
            roundRect(ctx, x, y, BOX_W, BOX_H, 9);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = css('--text-faint');
            ctx.font = mono(css, 8);
            ctx.textAlign = 'left';
            ctx.fillText('f' + s, x + 4, y - 6);
            ctx.restore();
            // resident page — the victim slides down and fades as its replacement lands
            if (page !== null) {
                const leaving = incoming ? e : 0;
                ctx.save();
                ctx.globalAlpha = 1 - leaving;
                ctx.translate(0, leaving * 22);
                drawPageChip(ctx, css, x + 5, y + 5, BOX_W - 10, BOX_H - 10, page, track.meta[s], sim.policy);
                ctx.restore();
            }
            // hit pulse
            if (flashing) {
                ctx.save();
                ctx.globalAlpha = 0.25 + 0.55 * Math.sin(e * Math.PI);
                ctx.strokeStyle = css('--good');
                ctx.lineWidth = 2.5;
                roundRect(ctx, x - 2, y - 2, BOX_W + 4, BOX_H + 4, 11);
                ctx.stroke();
                ctx.restore();
            }
        }
        // the incoming page flying from the tape into its frame
        if (next && !next.hit && next.targetSlot !== null && b.ref !== null && b.i >= 0) {
            const from = { x: x0 + b.i * pitch + bw / 2, y: TAPE_Y + TAPE_H / 2 };
            const tx = slotX(next.targetSlot);
            const to = { x: tx + BOX_W / 2, y: top + 34 + BOX_H / 2 };
            const t = clamp(e, 0, 1);
            // when two tracks are compared both pages launch from the same tape box,
            // so bow them apart mid-flight and let them converge on their own frame
            const bow = (k - (a.tracks.length - 1) / 2) * 46 * Math.sin(Math.PI * t);
            const cx = from.x + (to.x - from.x) * t + bow;
            const cy = from.y + (to.y - from.y) * t;
            ctx.save();
            ctx.globalAlpha = Math.min(1, t * 1.6);
            ctx.shadowColor = 'rgba(0,0,0,.22)';
            ctx.shadowBlur = 10;
            drawPageChip(ctx, css, cx - 30, cy - 20, 60, 40, b.ref, null, sim.policy);
            ctx.restore();
        }
    });
    /* ---------- which track is which, when comparing ---------- */
    if (a.tracks.length > 1) {
        a.tracks.forEach((_, k) => {
            ctx.save();
            ctx.fillStyle = css(seriesToken(k));
            roundRect(ctx, 20, TRACK_TOP + k * TRACK_H, 4, TRACK_H - 14, 2);
            ctx.fill();
            ctx.restore();
        });
    }
}
function drawPageChip(ctx, css, x, y, w, h, page, meta, policy) {
    ctx.save();
    ctx.fillStyle = css(pageToken(page));
    roundRect(ctx, x, y, w, h, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = mono(css, h > 34 ? 17 : 14, 700);
    ctx.textAlign = 'center';
    ctx.fillText(String(page), x + w / 2, y + (meta == null ? h / 2 + 6 : h / 2 + 1));
    if (meta != null) {
        ctx.font = mono(css, 8.5, 500);
        ctx.fillStyle = 'rgba(255,255,255,.82)';
        const text = policy === 'opt'
            ? (meta < 0 ? 'never again' : '#' + meta)
            : policy === 'clock'
                ? (meta ? 'bit 1' : 'bit 0')
                : '#' + meta;
        ctx.fillText(text, x + w / 2, y + h - 7);
    }
    ctx.restore();
}
