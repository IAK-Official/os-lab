/** What the per-slot number means, so the renderer can label the column. */
export const META_LABEL = {
    fifo: 'loaded',
    lru: 'last used',
    opt: 'next use',
    clock: 'ref bit'
};
export const POLICY_LABEL = {
    fifo: 'FIFO',
    lru: 'LRU',
    opt: 'Optimal',
    clock: 'Clock'
};
/** Next index at or after `from` where page `page` is referenced; Infinity if never. */
function nextUse(refs, page, from) {
    for (let j = from; j < refs.length; j++)
        if (refs[j] === page)
            return j;
    return Infinity;
}
function chooseVictim(st, policy, refs, i) {
    switch (policy) {
        case 'fifo': {
            let best = 0;
            for (let s = 1; s < st.size; s++)
                if (st.loadedAt[s] < st.loadedAt[best])
                    best = s;
            return best;
        }
        case 'lru': {
            let best = 0;
            for (let s = 1; s < st.size; s++)
                if (st.usedAt[s] < st.usedAt[best])
                    best = s;
            return best;
        }
        case 'opt': {
            // evict the page whose next use is furthest away; ties break to the lowest slot
            let best = 0, bestNext = -1;
            for (let s = 0; s < st.size; s++) {
                const n = nextUse(refs, st.slots[s], i + 1);
                if (n > bestNext) {
                    bestNext = n;
                    best = s;
                }
            }
            return best;
        }
        case 'clock': {
            // second chance: sweep, clearing reference bits, until an unreferenced slot turns up
            for (let guard = 0; guard < st.size * 2 + 1; guard++) {
                const s = st.hand;
                st.hand = (st.hand + 1) % st.size;
                if (!st.refBits[s])
                    return s;
                st.refBits[s] = false;
            }
            return st.hand;
        }
    }
}
function metaFor(st, policy, refs, i) {
    return st.slots.map((p, s) => {
        if (p === null)
            return null;
        switch (policy) {
            case 'fifo': return st.loadedAt[s];
            case 'lru': return st.usedAt[s];
            case 'opt': {
                const n = nextUse(refs, p, i + 1);
                return n === Infinity ? -1 : n;
            }
            case 'clock': return st.refBits[s] ? 1 : 0;
        }
    });
}
function freeze(st, policy, refs, i, hit, evicted, targetSlot) {
    return {
        size: st.size,
        slots: [...st.slots],
        hit, evicted, targetSlot,
        meta: metaFor(st, policy, refs, i),
        refBits: [...st.refBits],
        hand: st.hand,
        hits: st.hits,
        faults: st.faults
    };
}
export function simulatePaging(config) {
    const sizes = (Array.isArray(config.frames) ? config.frames : [config.frames])
        .map(n => Math.max(1, Math.floor(n)));
    const refs = config.refs;
    const policy = config.policy;
    const states = sizes.map(size => ({
        size,
        slots: Array(size).fill(null),
        loadedAt: Array(size).fill(-1),
        usedAt: Array(size).fill(-1),
        refBits: Array(size).fill(false),
        hand: 0,
        hits: 0,
        faults: 0
    }));
    const frames = [];
    const faultCurves = sizes.map(() => []);
    const metrics = () => {
        const m = {};
        states.forEach((st, k) => {
            const suffix = k === 0 ? '' : String(k + 1);
            const seen = st.hits + st.faults;
            m['faults' + suffix] = st.faults;
            m['hits' + suffix] = st.hits;
            m['ratio' + suffix] = seen ? st.hits / seen : 0;
            m['frames' + suffix] = st.size;
        });
        m.step = frames.length;
        return m;
    };
    // priming frame: empty table, nothing referenced yet
    frames.push({
        t: 0, i: -1, ref: null,
        tracks: states.map(st => freeze(st, policy, refs, -1, null, null, null)),
        metrics: metrics()
    });
    for (let i = 0; i < refs.length; i++) {
        const ref = refs[i];
        const tracks = [];
        for (const st of states) {
            const found = st.slots.indexOf(ref);
            if (found >= 0) {
                st.hits++;
                st.usedAt[found] = i;
                st.refBits[found] = true;
                tracks.push(freeze(st, policy, refs, i, true, null, found));
            }
            else {
                st.faults++;
                let target = st.slots.indexOf(null);
                let evicted = null;
                if (target < 0) {
                    target = chooseVictim(st, policy, refs, i);
                    evicted = st.slots[target];
                }
                st.slots[target] = ref;
                st.loadedAt[target] = i;
                st.usedAt[target] = i;
                st.refBits[target] = true;
                tracks.push(freeze(st, policy, refs, i, false, evicted, target));
            }
        }
        states.forEach((st, k) => faultCurves[k].push(st.faults));
        frames.push({ t: i + 1, i, ref, tracks, metrics: metrics() });
    }
    const summary = { ...metrics() };
    summary.length = refs.length;
    return {
        frames,
        duration: refs.length,
        refs,
        policy,
        sizes,
        faultCurves,
        summary
    };
}
