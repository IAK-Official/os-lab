import { roundRect, panel, mono, arrow } from './canvas.js';
export const TRANS_W = 980;
export const TRANS_H = 330;
const bin = (n, bits) => n.toString(2).padStart(bits, '0');
/** An address is two numbers in a trench coat: the high bits pick a page,
 *  the low bits are an offset that translation never touches. */
export function drawTranslationStage(args) {
    const { ctx, a, css, w, h, time } = args;
    const sim = args.sim;
    const cfg = sim.config;
    const pageBits = cfg.addressBits - cfg.offsetBits;
    ctx.clearRect(0, 0, w, h);
    /* ---------- the address, split ---------- */
    panel(ctx, css, 18, 28, w - 36, 104, { label: 'VIRTUAL ADDRESS' });
    if (a.vaddr !== null) {
        const bits = bin(a.vaddr, cfg.addressBits);
        const cell = Math.min(26, (w - 120) / cfg.addressBits);
        const x0 = 40;
        const y = 66;
        bits.split('').forEach((bit, i) => {
            const isPage = i < pageBits;
            ctx.save();
            ctx.fillStyle = isPage ? css('--s1') : css('--s4');
            roundRect(ctx, x0 + i * cell, y, cell - 3, 30, 4);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.font = mono(css, 12, 700);
            ctx.textAlign = 'center';
            ctx.fillText(bit, x0 + i * cell + (cell - 3) / 2, y + 20);
            ctx.restore();
        });
        ctx.save();
        ctx.font = mono(css, 9.5, 600);
        ctx.textAlign = 'left';
        ctx.fillStyle = css('--s1');
        ctx.fillText(`PAGE ${a.page}  (${pageBits} bits)`, x0, y - 8);
        ctx.fillStyle = css('--s4');
        ctx.fillText(`OFFSET ${a.offset}  (${cfg.offsetBits} bits)`, x0 + pageBits * cell, y - 8);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.fillText(`virtual 0x${a.vaddr.toString(16)} = ${a.vaddr}`, x0, y + 50);
        ctx.restore();
    }
    /* ---------- TLB ---------- */
    const tlbX = 18, tlbY = 148, tlbW = 300;
    panel(ctx, css, tlbX, tlbY, tlbW, h - tlbY - 16, {
        label: cfg.tlbEntries ? `TLB — ${cfg.tlbEntries} ENTRIES` : 'TLB — DISABLED'
    });
    a.tlb.forEach((entry, i) => {
        const y = tlbY + 36 + i * 28;
        const isCurrent = entry.page === a.page;
        ctx.save();
        ctx.fillStyle = isCurrent && a.tlbHit ? css('--good') : css('--surface-1');
        ctx.strokeStyle = isCurrent ? css('--good') : css('--line');
        ctx.lineWidth = isCurrent ? 1.6 : 1;
        roundRect(ctx, tlbX + 14, y, tlbW - 28, 23, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isCurrent && a.tlbHit ? '#fff' : css('--text-primary');
        ctx.font = mono(css, 10.5);
        ctx.textAlign = 'left';
        ctx.fillText(`page ${entry.page}  →  frame ${entry.frame}`, tlbX + 24, y + 15.5);
        ctx.restore();
    });
    if (a.tlbHit !== null) {
        ctx.save();
        ctx.font = mono(css, 10, 700);
        const label = a.tlbHit ? 'TLB HIT' : 'TLB MISS';
        ctx.fillStyle = a.tlbHit ? css('--good') : css('--warn');
        ctx.textAlign = 'right';
        ctx.fillText(label, tlbX + tlbW - 14, tlbY + 17);
        ctx.restore();
    }
    /* ---------- page table ---------- */
    const ptX = 346, ptW = 270;
    panel(ctx, css, ptX, tlbY, ptW, h - tlbY - 16, { label: 'PAGE TABLE' });
    const pages = Object.keys(cfg.pageTable).map(Number).sort((x, y2) => x - y2);
    pages.slice(0, 5).forEach((page, i) => {
        const y = tlbY + 36 + i * 28;
        const isCurrent = page === a.page;
        ctx.save();
        ctx.fillStyle = isCurrent ? css('--s1') : css('--surface-1');
        ctx.strokeStyle = isCurrent ? css('--s1') : css('--line');
        roundRect(ctx, ptX + 14, y, ptW - 28, 23, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isCurrent ? '#fff' : css('--text-primary');
        ctx.font = mono(css, 10.5);
        ctx.textAlign = 'left';
        ctx.fillText(`${page}  →  frame ${cfg.pageTable[page]}`, ptX + 24, y + 15.5);
        ctx.restore();
    });
    if (pages.length > 5) {
        ctx.save();
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9);
        ctx.textAlign = 'left';
        ctx.fillText(`+${pages.length - 5} more`, ptX + 24, tlbY + 36 + 5 * 28 + 12);
        ctx.restore();
    }
    arrow(ctx, css, tlbX + tlbW + 4, tlbY + 60, ptX - 4, a.tlbHit === false, time);
    /* ---------- physical address ---------- */
    const phX = 644;
    panel(ctx, css, phX, tlbY, w - phX - 18, h - tlbY - 16, { label: 'PHYSICAL ADDRESS' });
    ctx.save();
    ctx.textAlign = 'left';
    if (!a.resident) {
        ctx.fillStyle = css('--bad');
        ctx.font = mono(css, 13, 700);
        ctx.fillText('PAGE FAULT', phX + 20, tlbY + 56);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.fillText('not in the page table —', phX + 20, tlbY + 78);
        ctx.fillText('trap to the kernel', phX + 20, tlbY + 92);
    }
    else if (a.paddr !== null) {
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.fillText(`frame ${a.frame} × ${a.metrics.pageSize}`, phX + 20, tlbY + 42);
        ctx.fillText(`+ offset ${a.offset}`, phX + 20, tlbY + 56);
        ctx.fillStyle = css('--text-primary');
        ctx.font = mono(css, 24, 700);
        ctx.fillText(String(a.paddr), phX + 20, tlbY + 92);
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 10);
        ctx.fillText(`0x${a.paddr.toString(16)}`, phX + 20, tlbY + 110);
    }
    ctx.restore();
}
