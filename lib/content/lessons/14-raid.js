export const raid = {
    id: 'raid',
    engine: 'raid',
    moduleLabel: '04. Storage',
    lessonIndex: 3,
    lessonCount: 3,
    title: 'RAID',
    thesis: 'Capacity, speed and survival. Every level is a different answer to which two you want.',
    minutes: 10,
    level: 'Intermediate',
    analogy: "copying your house keys. One set is cheapest to carry, a spare set survives losing one, and photographing the keys is cheaper than cutting a full copy but slower when you actually need them.",
    terms: [
        { term: "Striping", plain: "Splitting data across several disks so they can all be read at once." },
        { term: "Mirroring", plain: "Keeping a complete copy of everything on another disk." },
        { term: "Parity", plain: "A summary of several blocks that can rebuild any one of them if it is lost." },
        { term: "Rebuild", plain: "Reconstructing a dead disk's contents from the surviving ones." }
    ],
    defaults: { level: '0', disks: 4, blocks: 8, failDisk: -1 },
    tiles: [
        { key: 'usablePct', label: 'Usable capacity', unit: '%', format: 'int' },
        { key: 'tolerates', label: 'Disks may fail', format: 'int' },
        { key: 'writeCost', label: 'Writes per write', format: 'int' },
        { key: 'lost', label: 'Blocks lost', format: 'int' },
        { key: 'disks', label: 'Disks', format: 'int' }
    ],
    controls: [
        {
            key: 'level', label: 'RAID level', kind: 'select', options: [
                { value: '0', label: 'RAID 0 — striping' },
                { value: '1', label: 'RAID 1 — mirroring' },
                { value: '5', label: 'RAID 5 — single parity' },
                { value: '6', label: 'RAID 6 — double parity' }
            ]
        },
        { key: 'disks', label: 'Disks', kind: 'range', min: 3, max: 6 },
        { key: 'blocks', label: 'Blocks written', kind: 'range', min: 4, max: 12 },
        { key: 'failDisk', label: 'Fail disk (-1 = none)', kind: 'range', min: -1, max: 5 }
    ],
    steps: [
        {
            label: 'Stripe', title: 'RAID 0: all capacity, no safety net',
            plain: "Spread the data across four disks for speed. You keep all the space and get no protection.", cfg: {}, hot: ['usablePct', 'tolerates'],
            text: `<p>Spread consecutive blocks across four disks. Every disk holds real data, so you get
        <b>100%</b> of the capacity you paid for, and four disks can be read in parallel — roughly four
        times the throughput.</p>
        <p>It tolerates <b>zero</b> failures. The "R" stands for redundant and there is none here;
        RAID 0 is a performance trick that makes your data <em>less</em> safe, because now any of four
        disks can destroy the whole array.</p>`
        },
        {
            label: 'Lose', title: 'Watch it happen',
            plain: "One disk dies and the data is gone \u2014 not a quarter of it, but effectively all of it.", cfg: { failDisk: 1 }, hot: ['lost'],
            text: `<p>Kill disk 1. Its blocks are marked lost and there is nothing anywhere to reconstruct them
        from.</p>
        <p>Worse, the surviving blocks are nearly useless: a file striped across four disks now has every
        fourth block missing. With four disks you have not lost a quarter of your data — in practice you
        have lost the array.</p>`
        },
        {
            label: 'Mirror', title: 'RAID 1: copy everything',
            plain: "Keep a full copy on every disk. Very safe, and very expensive.", cfg: { level: '1', failDisk: 1 }, hot: ['usablePct', 'tolerates'],
            text: `<p>The blunt solution: every disk holds the same blocks. Disk 1 dies and the data is sitting
        on the other three, so the rebuild is a straight copy.</p>
        <p>With four disks you survive <b>three</b> failures and keep <b>25%</b> of the capacity. Reads
        are fast — any mirror can answer — but every write goes to all four disks. Correct, simple, and
        expensive enough that it is usually reserved for small critical volumes.</p>`
        },
        {
            label: 'Parity', title: 'RAID 5: one disk of insurance',
            plain: "Store a summary instead of a copy. One disk of overhead protects the whole set.", cfg: { level: '5' }, hot: ['usablePct', 'tolerates'],
            text: `<p>Instead of copying the data, store its <b>XOR</b>. Three data blocks plus one parity block
        per stripe, and any missing block can be recomputed from the other three. One disk's worth of
        redundancy, no matter how many disks you have.</p>
        <p><b>75%</b> usable, survives <b>one</b> failure. Notice the parity block moves to a different
        disk on each stripe — if parity lived on a single disk it would be written on every operation
        and become the bottleneck for the whole array.</p>`
        },
        {
            label: 'Rebuild', title: 'Losing a disk and getting it back',
            plain: "A dead disk is recalculated from the others, which takes hours and is itself risky.", cfg: { level: '5', failDisk: 2 }, hot: ['tolerates', 'lost'],
            text: `<p>Disk 2 dies. Nothing is lost: for each stripe, XOR the surviving blocks and the missing one
        falls out. Watch the cells on the failed disk turn green as they are reconstructed.</p>
        <p>The catch is the arithmetic of the rebuild. Every surviving disk must be read end to end — hours
        for large drives — and during that window a second failure loses everything. Drives bought together
        tend to fail together, which is the entire argument for the next level.</p>`
        },
        {
            label: 'Six', title: 'RAID 6: survive the rebuild',
            plain: "Two summaries mean you survive a second disk dying during that rebuild.", cfg: { level: '6', failDisk: 2 }, hot: ['usablePct', 'tolerates', 'writeCost'],
            text: `<p>Two independent parity blocks per stripe, P and Q, so <b>two</b> disks may fail. With four
        disks that leaves <b>50%</b> usable — the same as mirroring, here — but the ratio improves as you
        add disks, while mirroring's never does.</p>
        <p>The price is the write cost: <b>6</b> physical operations per logical write, against RAID 5's 4
        and RAID 0's 1. This is the <b>write penalty</b>, and it is why parity RAID is poor for
        write-heavy databases and excellent for archives.</p>`
        },
        {
            label: 'Choose', title: 'Nothing here is a backup',
            plain: "Capacity, speed, safety \u2014 pick which ones you want. And none of this is a backup.", cfg: { level: '5' },
            text: `<p>The four numbers in the tiles are the entire decision. RAID 0 buys speed with safety.
        RAID 1 buys safety with capacity. RAID 5 buys most of both and risks the rebuild window.
        RAID 6 buys the rebuild window with write throughput.</p>
        <p>And none of them is a backup. RAID protects against a <em>disk</em> failing. It replicates
        deleted files, corrupted writes, ransomware and <code>rm -rf</code> faithfully and instantly to
        every disk in the array.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Fail a disk under each level and see which ones actually lose data.", cfg: { level: '5', failDisk: -1 }, sandbox: true,
            text: `<p>Add disks to RAID 5 and RAID 6 and watch usable capacity climb — parity overhead is fixed
        at one or two disks, so wider arrays are more efficient. Mirroring stays at 1/N forever.</p>
        <p>Then fail a disk under each level in turn. Only RAID 0 reports lost blocks; the others
        reconstruct. Set RAID 6 and note that it is the only level where failing a disk mid-rebuild still
        has somewhere to go.</p>`
        }
    ]
};
