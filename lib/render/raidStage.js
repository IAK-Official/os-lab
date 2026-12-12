import { RAID_LABEL } from '../engines/raid.js';
import { roundRect, mono } from './canvas.js';
export const RAID_W = 980;
export const raidHeight = (stripes) => 96 + stripes * 38 + 26;
/** The array as a grid: disks across, stripes down. Parity is visibly a
 *  whole disk's worth of space, and a failed column is visibly recoverable
 *  only when there is parity beside it. */
export function drawRaidStage(args) {
    const { ctx, a, css, w, h } = args;
    const sim = args.sim;
    const n = sim.config.disks;
    const left = 110, top = 72, cellH = 32, gap = 6;
    const cellW = Math.min(130, (w - left - 40) / n - gap);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.fillStyle = css('--text-faint');
    ctx.font = mono(css, 10, 600);
    ctx.textAlign = 'left';
    ctx.fillText(RAID_LABEL[sim.config.level].toUpperCase(), 20, 32);
    ctx.textAlign = 'right';
    const phase = a.phase === 'writing' ? 'writing blocks'
        : a.phase === 'failed' ? `disk ${a.failed} has failed`
            : a.phase === 'rebuilding' ? `rebuilding disk ${a.failed}` : 'complete';
    ctx.fillStyle = a.phase === 'failed' ? css('--bad') : css('--text-faint');
    ctx.fillText(phase, w - 24, 32);
    ctx.restore();
    // disk headers
    for (let d = 0; d < n; d++) {
        const x = left + d * (cellW + gap);
        const dead = a.failed === d && a.phase !== 'writing';
        ctx.save();
        ctx.fillStyle = dead ? css('--bad') : css('--text-secondary');
        ctx.font = mono(css, 10, 700);
        ctx.textAlign = 'center';
        ctx.fillText(dead ? `DISK ${d} ✕` : `DISK ${d}`, x + cellW / 2, top - 14);
        ctx.restore();
    }
    a.grid.forEach((row, s) => {
        const y = top + s * (cellH + gap);
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.textAlign = 'left';
        ctx.fillText(`stripe ${s}`, 20, y + cellH / 2 + 3.5);
        ctx.restore();
        row.forEach((cell, d) => {
            const x = left + d * (cellW + gap);
            const dead = a.failed === d && a.phase !== 'writing';
            const restored = a.rebuilt[s]?.[d];
            const active = a.active && a.active.stripe === s && a.active.disk === d;
            let fill = css('--surface-2');
            let text = css('--text-faint');
            let label = '';
            if (cell.kind === 'data') {
                fill = css('--s1');
                text = '#fff';
                label = 'block ' + cell.block;
            }
            if (cell.kind === 'parity') {
                fill = css('--s4');
                text = '#fff';
                label = cell.label + ' parity';
            }
            ctx.save();
            if (dead && !restored) {
                ctx.fillStyle = css('--surface-2');
                ctx.strokeStyle = css('--bad');
                ctx.setLineDash([4, 3]);
                ctx.lineWidth = 1.4;
                roundRect(ctx, x, y, cellW, cellH, 6);
                ctx.fill();
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle = css('--bad');
                ctx.font = mono(css, 9.5, 600);
                ctx.textAlign = 'center';
                ctx.fillText(cell.kind === 'empty' ? '—' : 'lost', x + cellW / 2, y + cellH / 2 + 3.5);
            }
            else {
                ctx.fillStyle = fill;
                roundRect(ctx, x, y, cellW, cellH, 6);
                ctx.fill();
                if (restored) {
                    ctx.strokeStyle = css('--good');
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                if (active) {
                    ctx.strokeStyle = css('--text-primary');
                    ctx.lineWidth = 1.8;
                    ctx.stroke();
                }
                ctx.fillStyle = text;
                ctx.font = mono(css, 9.5, 600);
                ctx.textAlign = 'center';
                ctx.fillText(label, x + cellW / 2, y + cellH / 2 + 3.5);
            }
            ctx.restore();
        });
    });
    // the three numbers that decide which level you pick
    const by = top + a.grid.length * (cellH + gap) + 10;
    ctx.save();
    ctx.font = mono(css, 9.5);
    ctx.textAlign = 'left';
    const stats = [
        [`${sim.usablePct.toFixed(0)}%`, 'usable capacity', '--text-primary'],
        [`${sim.tolerates}`, `disk failure${sim.tolerates === 1 ? '' : 's'} survived`, sim.tolerates ? '--good' : '--bad'],
        [`${sim.writeCost}×`, 'physical writes per write', '--text-primary']
    ];
    stats.forEach(([value, label, tok], i) => {
        const x = 20 + i * 240;
        ctx.fillStyle = css(tok);
        ctx.font = mono(css, 15, 700);
        ctx.fillText(value, x, by + 14);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.fillText(label, x + 44, by + 14);
    });
    if (sim.lost > 0) {
        ctx.fillStyle = css('--bad');
        ctx.font = mono(css, 11, 700);
        ctx.textAlign = 'right';
        ctx.fillText(`${sim.lost} blocks unrecoverable`, w - 24, by + 14);
    }
    ctx.restore();
}
