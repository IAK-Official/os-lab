export function simulateTranslation(config) {
    const pageSize = Math.pow(2, config.offsetBits);
    let tlb = [];
    let hits = 0, misses = 0, faults = 0;
    const frames = [];
    const metrics = () => {
        const seen = hits + misses;
        const ratio = seen ? hits / seen : 0;
        // effective access time: a hit costs TLB + memory; a miss adds a second
        // memory reference to read the page table. With no TLB at all, every
        // access pays that second reference — which is the baseline to beat.
        const eat = config.tlbEntries === 0
            ? 2 * config.memoryTime
            : ratio * (config.tlbTime + config.memoryTime) +
                (1 - ratio) * (config.tlbTime + 2 * config.memoryTime);
        return {
            tlbHits: hits, tlbMisses: misses, ratio, faults,
            eat: config.tlbEntries === 0 ? eat : seen ? eat : 0,
            pageSize, step: frames.length
        };
    };
    frames.push({
        t: 0, i: -1, vaddr: null, page: null, offset: null, frame: null, paddr: null,
        tlbHit: null, resident: true, tlb: [], evicted: null, metrics: metrics()
    });
    config.accesses.forEach((vaddr, i) => {
        const page = Math.floor(vaddr / pageSize);
        const offset = vaddr % pageSize;
        const idx = tlb.findIndex(e => e.page === page);
        const tlbHit = config.tlbEntries > 0 && idx >= 0;
        let evicted = null;
        if (tlbHit) {
            hits++;
            const entry = tlb.splice(idx, 1)[0];
            tlb.unshift(entry); // most recently used first
        }
        else if (config.tlbEntries > 0) {
            misses++;
        }
        const resident = Object.prototype.hasOwnProperty.call(config.pageTable, page);
        if (!resident)
            faults++;
        const frameNo = resident ? config.pageTable[page] : null;
        if (!tlbHit && resident && config.tlbEntries > 0) {
            tlb.unshift({ page, frame: frameNo });
            if (tlb.length > config.tlbEntries)
                evicted = tlb.pop().page;
        }
        frames.push({
            t: i + 1, i, vaddr, page, offset,
            frame: frameNo,
            paddr: frameNo === null ? null : frameNo * pageSize + offset,
            tlbHit: config.tlbEntries > 0 ? tlbHit : null,
            resident,
            tlb: tlb.map(e => ({ ...e })),
            evicted,
            metrics: metrics()
        });
    });
    return { frames, duration: config.accesses.length, config, summary: { ...metrics() } };
}
