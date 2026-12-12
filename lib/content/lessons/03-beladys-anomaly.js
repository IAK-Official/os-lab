export const beladysAnomaly = {
    id: 'beladys-anomaly',
    engine: 'paging',
    moduleLabel: '03. Memory',
    lessonIndex: 3,
    lessonCount: 3,
    title: "Bélády's Anomaly",
    thesis: 'More memory should never make things worse. Under FIFO, sometimes it does.',
    minutes: 7,
    level: 'Intermediate',
    analogy: "adding a lane to a motorway and finding the traffic got worse. It is rare, it is real, and it only happens with certain designs.",
    terms: [
        { term: "Frame", plain: "A slot of physical memory holding one page." },
        { term: "FIFO", plain: "A rule that evicts whichever page arrived first, regardless of use." },
        { term: "Stack algorithm", plain: "A policy where more memory always keeps everything less memory kept \u2014 so it can never do worse." }
    ],
    defaults: { policy: 'fifo', frames: [3, 4], refs: 'belady' },
    tiles: [
        { key: 'faults', label: 'Faults · 3 frames', format: 'int' },
        { key: 'faults2', label: 'Faults · 4 frames', format: 'int' },
        { key: 'ratio', label: 'Hit ratio · 3f', format: 'pct' },
        { key: 'ratio2', label: 'Hit ratio · 4f', format: 'pct' },
        { key: 'step', label: 'Reference', format: 'int' }
    ],
    steps: [
        {
            label: 'Claim', title: 'An obvious assumption',
            plain: "More memory should mean fewer trips to disk. With LRU, it reliably does.", cfg: { policy: 'lru' }, hot: ['faults', 'faults2'],
            text: `<p>Buy more RAM, take fewer page faults. It is so obvious that nobody states it. Here is LRU
        running the same twelve references with three frames and with four.</p>
        <p><b>10 faults against 8.</b> The extra frame helps, exactly as expected. Hold on to that feeling
        for one more step.</p>`
        },
        {
            label: 'FIFO 3', title: 'The same string under FIFO',
            plain: "The same sequence under FIFO with three frames takes nine faults.", cfg: { policy: 'fifo', frames: 3 }, hot: ['faults'],
            text: `<p>Switch to FIFO and give it three frames. Twelve references over five distinct pages.</p>
        <p><b>9 faults.</b> Note that number — it is already better than LRU managed on this particular
        string, which is a useful reminder that no policy wins everywhere.</p>`
        },
        {
            label: 'FIFO 4', title: 'Now give it more memory',
            plain: "Add a frame \u2014 33% more memory \u2014 and it gets worse. Ten faults.", cfg: { policy: 'fifo', frames: 4 }, hot: ['faults'],
            text: `<p>Identical string, identical policy, one extra frame. 33% more memory.</p>
        <p><b>10 faults.</b> More memory, <em>more</em> page faults. This is not a bug in the simulator —
        you can check every eviction by hand. It is <b>Bélády's anomaly</b>, published in 1969.</p>`
        },
        {
            label: 'Both', title: 'Watch it happen',
            plain: "Side by side, the larger memory leads most of the way and loses at the very last step.", cfg: { policy: 'fifo', frames: [3, 4] }, hot: ['faults', 'faults2'],
            text: `<p>Both runs together, sharing one reference string. Follow the fault chart below: the 4-frame
        run is <b>ahead for most of the string</b> — by reference 7 it has taken 5 faults to the 3-frame run's 7.</p>
        <p>Then it gives the lead back. They draw level at reference 11, and on the <b>very last reference</b>
        the 4-frame run faults while the 3-frame run hits. Final score 9 to 10.</p>`
        },
        {
            label: 'Why', title: 'Why FIFO can be punished for having more',
            plain: "LRU with more frames always keeps everything it kept with fewer. FIFO does not, so it can throw away a page it was about to need.", cfg: { policy: 'fifo', frames: [3, 4] },
            text: `<p>With three frames, FIFO's eviction order happens to keep pages 1 and 2 resident exactly when
        they are needed again. With four frames the queue is longer, so pages leave in a different order — and
        this string punishes that order.</p>
        <p>The real statement is about <b>stack algorithms</b>. LRU has the property that the pages resident
        with <em>n</em> frames are always a subset of those resident with <em>n+1</em>. Adding a frame can
        therefore only add hits. FIFO has no such property: its contents at <em>n+1</em> frames are not a
        superset, so adding memory can genuinely lose you a page you were about to need.</p>
        <p>LRU, OPT and every other stack algorithm are immune. FIFO and Clock are not.</p>`
        },
        {
            label: 'Play', title: 'Go looking for it yourself',
            plain: "Try to find the anomaly using LRU. You cannot \u2014 it is provably impossible.", cfg: { policy: 'fifo', frames: [3, 4] }, sandbox: true,
            text: `<p>The anomaly is rare but not special to this one string. Try the frame pair <b>4 and 5</b>,
        and swap between policies.</p>
        <p>Then verify the other half of the claim: set the policy to <b>LRU</b> or <b>Optimal</b> and try
        every frame pair you can. More frames will never cost you a fault. That is not luck — it is the
        stack property, and it is provable.</p>`
        }
    ]
};
