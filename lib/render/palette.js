/** Categorical slots, assigned in fixed order and never cycled by rank.
 *  Values live in tokens.css so light and dark each get their own validated step.
 *  Every chip also carries a text label, so identity is never colour-alone. */
export const SERIES = ['--s1', '--s2', '--s3', '--s4', '--s5', '--s6', '--s7', '--s8'];
export function seriesToken(i) {
    return SERIES[i % SERIES.length];
}
/** Stable colour per page number, so a page keeps its colour across tracks. */
export function pageToken(page) {
    return SERIES[page % SERIES.length];
}
