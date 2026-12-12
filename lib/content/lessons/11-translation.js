export const translation = {
    id: 'address-translation',
    engine: 'translation',
    moduleLabel: '03. Memory',
    lessonIndex: 1,
    lessonCount: 4,
    title: 'Address Translation',
    thesis: 'Every address your program uses is a lie, rewritten by hardware on the way to memory.',
    minutes: 10,
    level: 'Intermediate',
    analogy: "a hotel. You ask for room 12, third drawer. Reception knows room 12 is physically on the far side of the building \u2014 but the drawer number never changes.",
    terms: [
        { term: "Virtual address", plain: "The address a program uses. It is not where the data really is." },
        { term: "Physical address", plain: "Where the data actually sits in RAM." },
        { term: "Page", plain: "A fixed-size chunk of memory. Here, 64 bytes." },
        { term: "Offset", plain: "How far into a page a byte sits. Translation never changes it." },
        { term: "Page table", plain: "The lookup table mapping each page to its real location." },
        { term: "TLB", plain: "A tiny, very fast cache of recent page lookups." }
    ],
    defaults: { offsetBits: 6, addressBits: 12, tlbEntries: 0, accesses: 'loop', memoryTime: 100, tlbTime: 1 },
    tiles: [
        { key: 'ratio', label: 'TLB hit ratio', format: 'pct' },
        { key: 'tlbHits', label: 'TLB hits', format: 'int' },
        { key: 'tlbMisses', label: 'TLB misses', format: 'int' },
        { key: 'faults', label: 'Page faults', format: 'int' },
        { key: 'eat', label: 'Effective access', unit: 'ns', format: 'fixed2' }
    ],
    controls: [
        {
            key: 'accesses', label: 'Access pattern', kind: 'select', options: [
                { value: 'loop', label: 'Loop — two hot pages' },
                { value: 'locality', label: 'Locality — one hot page' },
                { value: 'stream', label: 'Stream — a new page every time' }
            ]
        },
        { key: 'tlbEntries', label: 'TLB entries', kind: 'range', min: 0, max: 8 },
        { key: 'offsetBits', label: 'Offset bits', kind: 'range', min: 4, max: 8 }
    ],
    steps: [
        {
            label: 'Split', title: 'An address is two numbers',
            plain: "An address is cut in two: the top part names a page, the bottom is the position inside it.", cfg: {},
            text: `<p>The program asks for byte <code>0</code>. The hardware does not look that up anywhere —
        it <b>splits</b> the address. With 64-byte pages, the low <b>6 bits</b> are an offset within a
        page and everything above is a page number.</p>
        <p>Watch the bit strip: blue bits pick the page, amber bits are the offset. The offset is carried
        through untouched. Translation only ever rewrites the top half.</p>`
        },
        {
            label: 'Table', title: 'The page table does the rewriting',
            plain: "A lookup table says where that page really lives. Add the offset and you have the real address.", cfg: {},
            text: `<p>The page number indexes the <b>page table</b>, which hands back a frame number — where
        that page actually lives in physical memory. The physical address is
        <code>frame × 64 + offset</code>.</p>
        <p>Virtual 0 is in page 0, which maps to frame 5, so it becomes physical <b>320</b>. Virtual 8 is
        still page 0, so it becomes 328. Pages that sit next to each other in the program's view need not
        be anywhere near each other in RAM, and the program can never tell.</p>`
        },
        {
            label: 'Cost', title: 'Which doubles the cost of every access',
            plain: "That table is itself in memory, so every read now takes two reads. The machine halves in speed.", cfg: {}, hot: ['eat'],
            text: `<p>The page table lives in memory. So fetching one byte now takes <b>two</b> memory
        references: one to read the table, one to read the data.</p>
        <p>At 100 ns per reference, effective access time is <b>200 ns</b> — the machine runs at half
        speed, permanently, as the price of virtual memory. That is not acceptable, and it is why the
        next step exists.</p>`
        },
        {
            label: 'TLB', title: 'The TLB: a cache for translations',
            plain: "A tiny cache remembers recent lookups, and most of that cost disappears.",
            cfg: { tlbEntries: 4 }, hot: ['ratio', 'eat'],
            text: `<p>The <b>translation lookaside buffer</b> is a tiny fully-associative cache holding recent
        page-to-frame pairs. A hit skips the page table entirely.</p>
        <p>This loop touches two pages over and over: hit ratio <b>83%</b>, effective access time
        <b>117.7 ns</b> against 200. A cache of four entries recovered most of what virtual memory cost —
        and real TLBs have 64 to 1500 entries, reaching hit ratios above 99%.</p>`
        },
        {
            label: 'Stream', title: 'When it stops working',
            plain: "If every access touches a new page, the cache never helps and you pay full price.",
            cfg: { tlbEntries: 4, accesses: 'stream' }, hot: ['ratio', 'eat'],
            text: `<p>Now walk a large array instead: every access lands on a new page. Hit ratio <b>0%</b>,
        effective access time back up to <b>201 ns</b> — fractionally worse than having no TLB at all,
        because every lookup now fails before falling back to the page table.</p>
        <p>A TLB caches <em>reuse</em>, and a linear scan has none. This is why traversing a big array
        column-wise can be several times slower than row-wise on identical data.</p>`
        },
        {
            label: 'Fault', title: 'And when the page is not there at all',
            plain: "If the page is not in memory at all, the program stops while the system fetches it from disk.",
            cfg: { tlbEntries: 4, accesses: 'stream' }, hot: ['faults'],
            text: `<p>Look for the red cell in the strip below. That access lands on <b>page 9</b>, which has no
        entry in the page table — the page is not resident in memory.</p>
        <p>There is nothing to return, so the hardware raises a <b>page fault</b> and traps into the
        kernel, which fetches the page from disk and restarts the instruction. A TLB miss costs about
        100 ns; a page fault costs milliseconds. That gap of five orders of magnitude is the subject of
        the next three lessons.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Change the cache size and the page size, and watch the cost move.", cfg: { tlbEntries: 4 }, sandbox: true,
            text: `<p>Set <b>TLB entries</b> to 0 and back to compare against the 200 ns baseline, and try 1
        entry on the loop pattern — one entry is not enough for two hot pages, and the hit ratio
        collapses.</p>
        <p>Then move <b>offset bits</b> from 4 to 8, changing the page size from 16 bytes to 256. Larger
        pages mean fewer distinct pages for the same data, so the TLB covers more memory — the real
        argument for huge pages in databases and virtual machines.</p>`
        }
    ]
};
