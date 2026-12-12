export const inodes = {
    id: 'inodes',
    engine: 'inode',
    moduleLabel: '04. Storage',
    lessonIndex: 2,
    lessonCount: 3,
    title: 'inodes & Indirect Blocks',
    thesis: 'The same index has to address a 40-byte note and a 40-gigabyte disk image, without wasting space on either.',
    minutes: 9,
    level: 'Intermediate',
    analogy: "a book's contents page. A short book lists every chapter directly. An enormous one needs a contents page that points at other contents pages \u2014 which is exactly what a file system does.",
    terms: [
        { term: "Block", plain: "The fixed-size chunk a file system reads and writes. Here, 4 KB." },
        { term: "inode", plain: "The record describing one file, including where all its blocks are." },
        { term: "Direct pointer", plain: "An entry that names a data block straight away." },
        { term: "Indirect block", plain: "A block holding more pointers instead of holding data." }
    ],
    defaults: { blockSize: 4096, pointerSize: 4, direct: 12, offsets: 'walk' },
    tiles: [
        { key: 'blockIndex', label: 'Block index', format: 'int' },
        { key: 'reads', label: 'Disk reads', format: 'int' },
        { key: 'pointersPerBlock', label: 'Pointers per block', format: 'int' },
        { key: 'maxFileSizeGB', label: 'Max file size', unit: 'GB', format: 'fixed2' }
    ],
    controls: [
        { key: 'blockSize', label: 'Block size', kind: 'range', min: 1024, max: 8192, step: 1024 },
        { key: 'pointerSize', label: 'Pointer bytes', kind: 'range', min: 4, max: 8, step: 4 },
        { key: 'direct', label: 'Direct pointers', kind: 'range', min: 4, max: 16 },
        {
            key: 'offsets', label: 'Offsets to walk', kind: 'select', options: [
                { value: 'walk', label: 'Across all levels' },
                { value: 'small', label: 'A small file' },
                { value: 'deep', label: 'Deep into a huge file' }
            ]
        }
    ],
    steps: [
        {
            label: 'Problem', title: 'One index, every file size',
            plain: "Every file needs an index of where its pieces are. Most files are tiny and a few are enormous.", cfg: {},
            text: `<p>A file's data is scattered across blocks, and something must record where they are. Give
        every file a fixed table big enough for the largest file and you waste kilobytes on every tiny
        one — and most files are tiny.</p>
        <p>The <b>inode</b> solves this with a deliberately lopsided index: 12 pointers straight to data
        blocks, then three that point at <em>blocks of pointers</em>.</p>`
        },
        {
            label: 'Direct', title: 'Small files cost one read',
            plain: "The first twelve entries name data blocks directly, so small files cost a single read.", cfg: {}, hot: ['reads'],
            text: `<p>Byte offset 0 is in block 0, named by direct pointer <code>d0</code>. Offset 40 960 is in
        block 10, named by <code>d10</code>. Both are right there in the inode, which the kernel already
        had to read to open the file.</p>
        <p><b>One disk read</b> to fetch the byte. With 12 direct pointers and 4 KB blocks, every file up
        to 48 KB is this cheap — and that is the overwhelming majority of files on a real disk.</p>`
        },
        {
            label: 'Single', title: 'Past that, one level of indirection',
            plain: "Past that, one entry leads to a whole block of further pointers, covering 4 MB on its own.", cfg: {}, hot: ['reads'],
            text: `<p>Block 25 is past the twelfth direct pointer, so it is reached through the <b>single
        indirect</b> block: the inode points at a block that holds nothing but pointers.</p>
        <p>A 4 KB block divided by 4-byte pointers is <b>1024 pointers</b>, so one indirect block covers
        4 MB of file on its own. The cost is <b>two reads</b> instead of one — the index block, then the
        data.</p>`
        },
        {
            label: 'Deeper', title: 'Then two, then three',
            plain: "Two and three levels of that reach gigabytes and terabytes, each costing one extra read.", cfg: {}, hot: ['reads'],
            text: `<p>The <b>double indirect</b> pointer names a block of pointers to blocks of pointers:
        1024 × 1024 blocks, about 4 GB. The <b>triple indirect</b> adds another factor of 1024 — roughly
        4 TB.</p>
        <p>Offset 5 MB costs <b>three reads</b>; a triple-indirect byte costs four. Each level multiplies
        reach by 1024 while adding exactly one read, which is why the scheme survives at all.</p>`
        },
        {
            label: 'Size', title: 'The number this all adds up to',
            plain: "The block size decides the largest possible file, and it matters enormously.", cfg: {}, hot: ['maxFileSizeGB'],
            text: `<p>Total addressable blocks are 12 + 1024 + 1024² + 1024³, and at 4 KB each the maximum file
        is just over <b>4 TB</b>. Shrink the block to 1 KB and pointers-per-block falls to 256, so the
        maximum collapses to about <b>16 GB</b> — the familiar ext2 limit.</p>
        <p>Block size is the dominant term because it appears cubed. That one parameter sets the maximum
        file size, the internal fragmentation of small files, and the depth needed to reach a given
        offset, all at once.</p>`
        },
        {
            label: 'Trade', title: 'Which makes the choice uncomfortable',
            plain: "Big blocks waste space on small files; small blocks cap the maximum size. Neither setting wins.", cfg: { blockSize: 1024 }, hot: ['maxFileSizeGB'],
            text: `<p>At 1 KB blocks the maximum file is 16 GB and a 10-byte file wastes 1 014 bytes. At 8 KB
        the maximum is enormous and the same file wastes 8 182 bytes. Multiply by a few million small
        files and the waste is measured in gigabytes.</p>
        <p>There is no setting that is right for both, which is why modern file systems abandoned the
        fixed index and use <b>extents</b> — ranges of contiguous blocks — instead. ext4, NTFS and XFS
        all do. The inode remains the clearest illustration of the problem they were solving.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Change the block size and watch the limit move by thousands of times.", cfg: {}, sandbox: true,
            text: `<p>Drag <b>block size</b> and watch the maximum file size move by orders of magnitude, then
        switch <b>pointer bytes</b> to 8 — the 64-bit pointers real file systems use — and watch it drop
        back, because fewer pointers now fit in a block.</p>
        <p>Then set <b>direct pointers</b> from 4 up to 16 and walk the small-file offsets. The direct
        count barely moves the maximum size at all; what it changes is how large a file can stay at
        one read.</p>`
        }
    ]
};
