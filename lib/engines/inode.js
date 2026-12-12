export function simulateInode(config) {
    const ppb = Math.floor(config.blockSize / config.pointerSize);
    const reach = {
        direct: config.direct,
        single: ppb,
        double: ppb * ppb,
        triple: ppb * ppb * ppb
    };
    const maxBlocks = reach.direct + reach.single + reach.double + reach.triple;
    const maxFileSize = maxBlocks * config.blockSize;
    /** Which index level covers this block, and how many reads it costs. */
    function classify(block) {
        if (block < reach.direct) {
            return { level: 'direct', hops: ['inode'], reads: 1 };
        }
        let b = block - reach.direct;
        if (b < reach.single) {
            return { level: 'single', hops: ['inode', 'single indirect'], reads: 2 };
        }
        b -= reach.single;
        if (b < reach.double) {
            return { level: 'double', hops: ['inode', 'double indirect', 'single indirect'], reads: 3 };
        }
        b -= reach.double;
        if (b < reach.triple) {
            return {
                level: 'triple',
                hops: ['inode', 'triple indirect', 'double indirect', 'single indirect'],
                reads: 4
            };
        }
        return { level: 'beyond', hops: [], reads: 0 };
    }
    const frames = [];
    const metrics = (reads, blockIndex) => ({
        reads,
        blockIndex: blockIndex ?? 0,
        pointersPerBlock: ppb,
        maxFileSizeGB: maxFileSize / (1024 ** 3),
        maxBlocks,
        step: frames.length
    });
    frames.push({
        t: 0, i: -1, offset: null, blockIndex: null, level: 'direct', hops: [], reads: 0,
        metrics: metrics(0, null)
    });
    config.offsets.forEach((offset, i) => {
        const blockIndex = Math.floor(offset / config.blockSize);
        const { level, hops, reads } = classify(blockIndex);
        frames.push({
            t: i + 1, i, offset, blockIndex, level, hops, reads,
            metrics: metrics(reads, blockIndex)
        });
    });
    return {
        frames,
        duration: config.offsets.length,
        config,
        pointersPerBlock: ppb,
        reach,
        maxFileSize,
        summary: { ...frames[frames.length - 1].metrics, maxFileSize }
    };
}
