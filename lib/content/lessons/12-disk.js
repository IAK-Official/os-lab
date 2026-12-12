export const diskScheduling = {
    id: 'disk-scheduling',
    engine: 'disk',
    moduleLabel: '04. Storage',
    lessonIndex: 1,
    lessonCount: 3,
    title: 'Disk Scheduling',
    thesis: 'Every request gets served. The only question is how far the arm walks to do it.',
    minutes: 9,
    level: 'Beginner',
    analogy: "a librarian fetching books from one very long shelf. Reading a book is instant; walking to it is not. The entire job is planning the walk.",
    terms: [
        { term: "Cylinder", plain: "A position across the disk. The arm must physically travel between them." },
        { term: "Seek", plain: "Moving the arm to a new cylinder. This is the part that costs time." },
        { term: "Request queue", plain: "The reads and writes waiting to be served." },
        { term: "Elevator algorithm", plain: "Sweeping in one direction serving everything on the way, exactly like a lift." }
    ],
    defaults: { algo: 'fcfs', start: 53, cylinders: 200, up: 1, requests: 'classic' },
    tiles: [
        { key: 'movement', label: 'Cylinders travelled', format: 'int' },
        { key: 'served', label: 'Requests served', format: 'int' },
        { key: 'avgSeek', label: 'Avg seek', unit: 'cyl', format: 'fixed2' },
        { key: 'total', label: 'Total requests', format: 'int' }
    ],
    controls: [
        {
            key: 'algo', label: 'Algorithm', kind: 'select', options: [
                { value: 'fcfs', label: 'FCFS — in arrival order' },
                { value: 'sstf', label: 'SSTF — nearest first' },
                { value: 'scan', label: 'SCAN — sweep to the end' },
                { value: 'cscan', label: 'C-SCAN — sweep one way only' },
                { value: 'look', label: 'LOOK — turn at the last request' },
                { value: 'clook', label: 'C-LOOK — one way, turn early' }
            ]
        },
        {
            key: 'requests', label: 'Request pattern', kind: 'select', options: [
                { value: 'classic', label: 'Classic — scattered' },
                { value: 'clustered', label: 'Clustered — one hot region' },
                { value: 'sweep', label: 'Spread evenly' }
            ]
        },
        { key: 'start', label: 'Head starts at', kind: 'range', min: 0, max: 199, step: 1 },
        { key: 'up', label: 'Sweep upward', kind: 'range', min: 0, max: 1 }
    ],
    steps: [
        {
            label: 'Cost', title: 'Where the time actually goes',
            plain: "On a spinning disk the slow part is moving the arm. Serving in arrival order makes it wander.", cfg: {}, hot: ['movement'],
            text: `<p>A spinning disk reads at a few hundred MB/s once the head is in place. Getting it in place
        takes milliseconds — thousands of times longer. So for a mechanical disk, <b>seek distance is the
        cost</b>, and the scheduler's only job is to keep the arm from wandering.</p>
        <p>Eight requests, head starting at cylinder 53. Served in arrival order, the arm travels
        <b>640</b> cylinders. Watch the path chart: it thrashes from one end to the other and back.</p>`
        },
        {
            label: 'SSTF', title: 'Always go to the nearest',
            plain: "Always go to the nearest request, and the travel drops by about two thirds.", cfg: { algo: 'sstf' }, hot: ['movement'],
            text: `<p>Shortest seek time first picks whichever pending request is closest to where the arm
        already is. It is the obvious greedy answer.</p>
        <p><b>236 cylinders</b> — a 63% reduction, from exactly the same requests. The path chart is now
        a tidy local walk instead of a zigzag.</p>`
        },
        {
            label: 'Starve', title: 'And the obvious greedy answer starves people',
            plain: "But a far-away request may never be the nearest, so it may never be served at all.",
            cfg: { algo: 'sstf', requests: 'clustered' }, hot: ['movement'],
            text: `<p>Switch to a clustered pattern: most requests near cylinder 60, two stragglers far away at
        12 and 190.</p>
        <p>SSTF services the cluster happily. But if new requests keep arriving near the head — which is
        exactly what a busy database does — the distant ones are never nearest, and never run. This is
        the same starvation as SJF in the scheduling module, in different clothing. Greedy on distance
        has the same flaw as greedy on time.</p>`
        },
        {
            label: 'SCAN', title: 'The elevator',
            plain: "Sweep end to end like a lift. Slightly further to travel, but everyone gets reached.", cfg: { algo: 'scan' }, hot: ['movement'],
            text: `<p>SCAN sweeps in one direction serving everything it passes, reaches the end of the disk,
        then reverses — exactly how a lift works, which is why it is called the elevator algorithm.</p>
        <p><b>331 cylinders</b> — worse than SSTF's 236 on this input. The gain is not distance but
        <b>fairness</b>: your request may be behind the sweep, but the sweep is guaranteed to reach you.
        Waiting time has an upper bound, and that matters more than the average.</p>`
        },
        {
            label: 'LOOK', title: 'Do not walk to the end for nothing',
            plain: "Do not walk to the end of the disk if nothing is there. A free improvement.", cfg: { algo: 'look' }, hot: ['movement'],
            text: `<p>SCAN walked all the way to cylinder 199 even though the highest request was at 183. LOOK
        makes the obvious correction: turn around at the last <em>request</em>, not the last cylinder.</p>
        <p><b>299 instead of 331</b>, for free. LOOK and C-LOOK are what real drivers implement; plain
        SCAN mostly survives in textbooks to make LOOK's improvement obvious.</p>`
        },
        {
            label: 'C-SCAN', title: 'Why sweeping one way can be better',
            plain: "Always sweeping the same way makes the wait fair wherever your data happens to sit.",
            cfg: { algo: 'clook' }, hot: ['movement'],
            text: `<p>A bidirectional sweep treats the middle unfairly: the arm passes through the centre twice
        per cycle but the edges only once, so edge requests wait roughly twice as long. C-SCAN and C-LOOK
        fix that by always sweeping the same way and jumping back.</p>
        <p>C-LOOK costs <b>322</b> here, against LOOK's 299 — you pay for the return jump. In exchange,
        waiting time becomes uniform across the whole disk rather than depending on where your data
        happens to sit.</p>`
        },
        {
            label: 'SSD', title: 'And then SSDs happened',
            plain: "None of this applies to a flash drive, which has no arm to move.", cfg: { algo: 'fcfs' },
            text: `<p>Everything above optimizes one quantity: the physical distance an arm moves. An SSD has no
        arm. Access time is effectively uniform regardless of address, so sorting requests by block number
        buys approximately nothing.</p>
        <p>Modern kernels ship schedulers that do almost nothing for flash — Linux's <code>none</code> and
        <code>mq-deadline</code> — because the problem these algorithms solve no longer exists. They
        remain worth knowing: the reasoning is sound, and the hardware assumption behind it is the thing
        that changed.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Run all six against different request patterns and compare the totals.", cfg: { algo: 'look' }, sandbox: true,
            text: `<p>Run all six algorithms against each request pattern and watch the totals. On the
        <b>clustered</b> pattern SSTF wins comfortably; on <b>spread evenly</b> the sweeps catch up.</p>
        <p>Then move the <b>head start</b> position. FCFS barely cares — its order is fixed — while every
        other algorithm shifts noticeably, because they all decide based on where the arm happens to
        be.</p>`
        }
    ]
};
