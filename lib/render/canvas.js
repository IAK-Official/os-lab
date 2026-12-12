/** Reads CSS custom properties, cached until the theme changes.
 *  getComputedStyle is slow enough to matter inside a 60fps draw loop. */
export function createThemeReader() {
    let cache = new Map();
    const css = token => {
        const hit = cache.get(token);
        if (hit !== undefined)
            return hit;
        const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
        cache.set(token, v);
        return v;
    };
    return { css, invalidate: () => { cache = new Map(); } };
}
export function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}
export function panel(ctx, css, x, y, w, h, opts = {}) {
    ctx.save();
    ctx.strokeStyle = css('--line');
    ctx.lineWidth = 1;
    if (opts.dashed)
        ctx.setLineDash([3, 4]);
    if (opts.fill !== false) {
        ctx.fillStyle = css('--surface-2');
        roundRect(ctx, x, y, w, h, 12);
        ctx.fill();
    }
    roundRect(ctx, x, y, w, h, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    if (opts.label) {
        ctx.fillStyle = css('--text-faint');
        ctx.font = mono(css, 9.5, 600);
        ctx.textAlign = 'left';
        ctx.fillText(opts.label, x + 11, y + 17);
    }
    ctx.restore();
}
export function mono(css, size, weight = 500) {
    return `${weight} ${size}px ${css('--mono')}`;
}
/** Horizontal arrow with an optional marching-ants dash to suggest flow. */
export function arrow(ctx, css, x1, y, x2, animate = false, time = 0) {
    ctx.save();
    ctx.strokeStyle = css('--line-strong');
    ctx.lineWidth = 1.4;
    if (animate) {
        ctx.setLineDash([4, 5]);
        ctx.lineDashOffset = -(time * 14) % 9;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2 - 6, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y);
    ctx.lineTo(x2 - 7, y - 4);
    ctx.lineTo(x2 - 7, y + 4);
    ctx.closePath();
    ctx.fillStyle = css('--line-strong');
    ctx.fill();
    ctx.restore();
}
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
