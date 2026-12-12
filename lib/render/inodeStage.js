import { roundRect, panel, mono, arrow } from './canvas.js';
export const INODE_W = 980;
export const INODE_H = 300;
const LEVEL_COLOUR = {
    direct: '--s3', single: '--s1', double: '--s4', triple: '--s5', beyond: '--bad'
};
/** The inode as it is actually laid out: a dozen pointers straight to data,
 *  then three that lead to more pointers. */
export function drawInodeStage(args) {
    const { ctx, a, css, w, h, time } = args;
    const sim = args.sim;
    const cfg = sim.config;
    ctx.clearRect(0, 0, w, h);
    const boxW = 54, boxH = 22, gap = 5;
    const x0 = 36, y0 = 62;
    panel(ctx, css, 18, 28, 420, h - 48, { label: 'INODE' });
    // direct pointers, laid out in rows of 6
    for (let i = 0; i < cfg.direct; i++) {
        const col = i % 6, row = Math.floor(i / 6);
        const x = x0 + col * (boxW + gap);
        const y = y0 + row * (boxH + gap);
        const active = a.level === 'direct' && a.blockIndex === i;
        ctx.save();
        ctx.fillStyle = active ? css('--s3') : css('--surface-1');
        ctx.strokeStyle = active ? css('--s3') : css('--line');
        roundRect(ctx, x, y, boxW, boxH, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? '#fff' : css('--text-faint');
        ctx.font = mono(css, 8.5, active ? 700 : 500);
        ctx.textAlign = 'center';
        ctx.fillText('d' + i, x + boxW / 2, y + 14.5);
        ctx.restore();
    }
    // the three indirect pointers
    const indirects = [
        ['single', '1×', sim.reach.single],
        ['double', '2×', sim.reach.double],
        ['triple', '3×', sim.reach.triple]
    ];
    const iy = y0 + 2 * (boxH + gap) + 16;
    indirects.forEach(([level, label, blocks], i) => {
        const x = x0 + i * (120 + gap);
        const active = a.level === level;
        ctx.save();
        ctx.fillStyle = active ? css(LEVEL_COLOUR[level]) : css('--surface-1');
        ctx.strokeStyle = active ? css(LEVEL_COLOUR[level]) : css('--line');
        ctx.lineWidth = active ? 1.6 : 1;
        roundRect(ctx, x, iy, 120, 34, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? '#fff' : css('--text-primary');
        ctx.font = mono(css, 10, 700);
        ctx.textAlign = 'left';
        ctx.fillText(`${label} indirect`, x + 10, iy + 14);
        ctx.fillStyle = active ? 'rgba(255,255,255,.8)' : css('--text-faint');
        ctx.font = mono(css, 8.5);
        ctx.fillText(`${blocks.toLocaleString()} blocks`, x + 10, iy + 27);
        ctx.restore();
    });
    /* ---------- the walk for the current offset ---------- */
    panel(ctx, css, 458, 28, w - 476, h - 48, { label: 'LOOKUP' });
    ctx.save();
    ctx.textAlign = 'left';
    if (a.offset === null) {
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 11);
        ctx.fillText('press play to walk through byte offsets', 478, 70);
    }
    else {
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.fillText(`byte offset ${a.offset.toLocaleString()}`, 478, 62);
        ctx.fillText(`÷ ${cfg.blockSize} bytes per block`, 478, 78);
        ctx.fillStyle = css('--text-primary');
        ctx.font = mono(css, 20, 700);
        ctx.fillText(`block ${a.blockIndex?.toLocaleString()}`, 478, 106);
        // the chain of blocks read to reach the data
        a.hops.forEach((hop, i) => {
            const x = 478 + i * 118;
            ctx.save();
            ctx.fillStyle = css(LEVEL_COLOUR[a.level]);
            roundRect(ctx, x, 128, 104, 30, 5);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = mono(css, 9, 600);
            ctx.textAlign = 'center';
            ctx.fillText(hop, x + 52, 147);
            ctx.restore();
            if (i < a.hops.length - 1)
                arrow(ctx, css, x + 106, 143, x + 116, true, time);
        });
        const dx = 478 + a.hops.length * 118;
        ctx.save();
        ctx.strokeStyle = css('--text-primary');
        ctx.lineWidth = 1.4;
        roundRect(ctx, dx, 128, 104, 30, 5);
        ctx.stroke();
        ctx.fillStyle = css('--text-primary');
        ctx.font = mono(css, 9, 600);
        ctx.textAlign = 'center';
        ctx.fillText('data block', dx + 52, 147);
        ctx.restore();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.textAlign = 'left';
        ctx.fillText(`${a.reads} disk read${a.reads > 1 ? 's' : ''} to fetch one byte`, 478, 186);
        ctx.fillStyle = css('--text-primary');
        ctx.font = mono(css, 11, 700);
        ctx.fillText(`max file size ${(sim.maxFileSize / (1024 ** 3)).toFixed(2)} GB`, 478, 214);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5);
        ctx.fillText(`${sim.pointersPerBlock} pointers per block`, 478, 230);
    }
    ctx.restore();
}
