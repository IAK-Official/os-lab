export const RAID_LABEL = {
    '0': 'RAID 0 — striping',
    '1': 'RAID 1 — mirroring',
    '5': 'RAID 5 — striping + parity',
    '6': 'RAID 6 — striping + double parity'
};
export function simulateRaid(config) {
    const n = Math.max(2, config.disks);
    const level = config.level;
    const parityCount = level === '5' ? 1 : level === '6' ? 2 : 0;
    const dataPerStripe = level === '1' ? 1 : n - parityCount;
    const tolerates = level === '0' ? 0 : level === '1' ? n - 1 : parityCount;
    const usablePct = (dataPerStripe / n) * 100;
    // RAID 5 reads old data + old parity and writes both back; RAID 6 does two
    const writeCost = level === '0' ? 1 : level === '1' ? n : level === '5' ? 4 : 6;
    const stripes = Math.ceil(config.blocks / dataPerStripe);
    const grid = Array.from({ length: stripes }, () => Array.from({ length: n }, () => ({ kind: 'empty' })));
    /** Where the parity for a stripe lives; RAID 5 rotates it so no single
     *  disk becomes the write bottleneck. */
    const parityDisks = (stripe) => {
        if (level === '5')
            return [(n - 1 - (stripe % n) + n) % n];
        if (level === '6')
            return [(n - 1 - (stripe % n) + n) % n, (n - 2 - (stripe % n) + n) % n];
        return [];
    };
    const frames = [];
    const rebuilt = Array.from({ length: stripes }, () => Array.from({ length: n }, () => false));
    let lost = 0;
    const metrics = (phase) => ({
        usablePct,
        tolerates,
        writeCost,
        disks: n,
        lost,
        stripes,
        phase: phase === 'writing' ? 0 : phase === 'failed' ? 1 : phase === 'rebuilding' ? 2 : 3,
        step: frames.length
    });
    const snap = (phase, active) => ({
        t: frames.length, phase,
        grid: grid.map(row => row.map(c => ({ ...c }))),
        rebuilt: rebuilt.map(r => [...r]),
        failed: config.failDisk,
        active,
        metrics: metrics(phase)
    });
    frames.push(snap('writing', null));
    // ---- lay the blocks out
    let block = 0;
    for (let s = 0; s < stripes; s++) {
        const parity = parityDisks(s);
        for (let d = 0; d < n; d++) {
            if (parity.includes(d))
                continue;
            if (level === '1') {
                // every disk holds the same block
                if (d === 0) {
                    if (block >= config.blocks)
                        break;
                    for (let m = 0; m < n; m++)
                        grid[s][m] = { kind: 'data', block };
                    frames.push(snap('writing', { stripe: s, disk: 0 }));
                    block++;
                }
                continue;
            }
            if (block >= config.blocks)
                continue;
            grid[s][d] = { kind: 'data', block };
            frames.push(snap('writing', { stripe: s, disk: d }));
            block++;
        }
        for (const p of parity) {
            grid[s][p] = { kind: 'parity', label: level === '6' ? (p === parity[0] ? 'P' : 'Q') : 'P' };
            frames.push(snap('writing', { stripe: s, disk: p }));
        }
    }
    // ---- kill a disk
    if (config.failDisk >= 0 && config.failDisk < n) {
        if (tolerates < 1) {
            // nothing to reconstruct from: every block on that disk is gone
            for (let s = 0; s < stripes; s++) {
                if (grid[s][config.failDisk].kind === 'data')
                    lost++;
            }
        }
        frames.push(snap('failed', null));
        if (tolerates >= 1) {
            for (let s = 0; s < stripes; s++) {
                if (grid[s][config.failDisk].kind === 'empty')
                    continue;
                rebuilt[s][config.failDisk] = true;
                frames.push(snap('rebuilding', { stripe: s, disk: config.failDisk }));
            }
        }
    }
    frames.push(snap('done', null));
    return {
        frames,
        duration: frames.length - 1,
        config,
        dataPerStripe,
        tolerates,
        writeCost,
        usablePct,
        lost,
        summary: { ...metrics('done'), lost }
    };
}
