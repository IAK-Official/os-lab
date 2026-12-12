export const thrashing = {
    id: 'thrashing',
    engine: 'paging',
    moduleLabel: '03. Memory',
    lessonIndex: 4,
    lessonCount: 4,
    title: 'Thrashing',
    thesis: 'One frame short of what a program needs, and the hit ratio does not degrade. It collapses to zero.',
    minutes: 8,
    level: 'Intermediate',
    analogy: "a chef with space for three ingredients on the counter but four in the recipe. Every step means putting one away and fetching another, and no cooking ever happens.",
    terms: [
        { term: "Working set", plain: "The pages a program is actively using right now." },
        { term: "Thrashing", plain: "Spending nearly all the time shuffling pages instead of doing work." },
        { term: "Degree of multiprogramming", plain: "How many programs the system is trying to run at once." }
    ],
    defaults: { policy: 'lru', frames: 4, refs: 'loop' },
    // the run-B tiles disappear automatically on steps that are not comparing,
    // because PagingView drops tile keys the summary does not carry
    tiles: [
        { key: 'faults', label: 'Page faults', format: 'int' },
        { key: 'faults2', label: 'Faults · run B', format: 'int' },
        { key: 'ratio', label: 'Hit ratio', format: 'pct' },
        { key: 'ratio2', label: 'Hit ratio · run B', format: 'pct' },
        { key: 'frames', label: 'Frames', format: 'int' }
    ],
    steps: [
        {
            label: 'Fits', title: 'A program with a working set of four',
            plain: "The program needs four pages and has four frames. After loading each once, it never touches the disk again.", cfg: {}, hot: ['ratio'],
            text: `<p>This program walks over four pages in a loop — an array scan, a render pass, a hash join.
        Its <b>working set</b>, the pages it actively needs, is exactly 4. Give it four frames and
        everything it touches is already resident.</p>
        <p><b>4 faults out of 12</b>, a 67% hit ratio — and those four are compulsory misses, the
        unavoidable cost of loading each page once. After that the program never touches the disk again.
        This is a healthy process.</p>`
        },
        {
            label: 'Short', title: 'Now take one frame away',
            plain: "Take one frame away and the hit rate does not dip. It goes to zero.", cfg: { frames: 3 }, hot: ['faults', 'ratio'],
            text: `<p>Three frames instead of four. Memory is down 25%. You would expect perhaps 25% more faults.</p>
        <p><b>12 faults out of 12.</b> A hit ratio of <b>zero</b>. Every single reference goes to disk.
        The program has not slowed by a quarter — it has stopped doing useful work and become a device
        that copies pages from disk and throws them away.</p>`
        },
        {
            label: 'Why', title: 'Why it is total rather than partial',
            plain: "The program loops, so the least recently used page is always the very next one it needs.", cfg: { frames: 3 }, hot: ['faults'],
            text: `<p>Watch the frames. The program needs 1, 2, 3, 4, 1, 2, 3, 4… With three frames holding
        1, 2, 3, page 4 arrives and LRU evicts the least recently used page — which is page 1. The very
        next reference is page 1.</p>
        <p>In a cyclic access pattern, <b>the least recently used page is always the one you are about to
        need</b>. LRU's core assumption — that the past predicts the future — is exactly inverted here.
        Every eviction is maximally wrong.</p>`
        },
        {
            label: 'Policy', title: 'How little the policy can help',
            plain: "Changing the eviction rule barely helps. This is a shortage of memory, not a bad decision.", cfg: { frames: 3, policy: 'fifo' }, hot: ['faults'],
            text: `<p>Swap LRU for FIFO: <b>12 faults</b>. Identical. Clock: 12 as well. Every policy you could
        actually build fails in precisely the same way, because they all evict by history and history is
        misleading here.</p>
        <p>Optimal does better — <b>6 faults</b> — by evicting the page needed furthest ahead rather than
        the one needed next. But weigh what that buys: still a fault on every second reference, against
        4 in total once the working set fits. And OPT requires knowing the future, so it is the best any
        policy could <em>possibly</em> do, real or imagined.</p>
        <p>That is the distinction worth taking away. Lesson 2 was about choosing well among available
        decisions. Thrashing is barely a decision problem; it is a <b>capacity</b> problem, and the real
        fixes are more frames or a smaller working set.</p>`
        },
        {
            label: 'Cliff', title: 'The cliff, drawn',
            plain: "Three frames or four is the difference between useless and perfect. There is no middle ground.", cfg: { frames: [3, 4] }, hot: ['faults', 'faults2'],
            text: `<p>Three frames and four frames on the same reference string. The fault chart below says it
        plainly: the 3-frame line climbs on every single reference and never flattens, while the 4-frame
        line rises four times and then goes flat forever.</p>
        <p><b>12 against 4.</b> There is no middle ground — no setting where the program runs at half
        speed. One frame is the difference between fine and useless, which is why thrashing arrives
        suddenly in production rather than gradually.</p>`
        },
        {
            label: 'Beyond', title: 'And extra memory buys nothing',
            plain: "Extra memory beyond the working set does nothing whatsoever.", cfg: { frames: [4, 6] }, hot: ['faults', 'faults2'],
            text: `<p>Four frames against six. Both take <b>4 faults</b>. Once the working set fits, further
        memory is inert for this process — the pages are already there and nothing can be hit twice.</p>
        <p>So the curve is a step, not a slope: useless below the working set, perfect at it, and
        unchanged above it. Finding that number for a real program is what the <b>working-set model</b>
        is for, and it is why operating systems measure page-fault frequency per process rather than
        handing out frames evenly.</p>`
        },
        {
            label: 'System', title: 'What this does to the whole machine',
            plain: "The system sees an idle CPU, admits more programs, and makes it worse. The fix is to suspend some.", cfg: { frames: 3 }, hot: ['ratio'],
            text: `<p>One starved process is bad. The system-level failure is worse and nearly self-inflicted.</p>
        <p>The OS sees low CPU utilization — everything is blocked on disk — and concludes it should admit
        <em>more</em> processes to keep the CPU busy. More processes means fewer frames each, so more of
        them drop below their working set, so utilization falls further, so it admits more still. CPU
        utilization collapses toward zero while the disk runs flat out. The fix is counter-intuitive:
        <b>suspend processes</b> until the survivors have their working sets.</p>`
        },
        {
            label: 'Play', title: 'Find the edge',
            plain: "Find the exact edge, then try a program that has no hard edge.", cfg: { frames: 3 }, sandbox: true,
            text: `<p>Drag <b>frames</b> from 2 up to 6 on the loop string and watch the hit ratio: 0%, 0%, 67%,
        67%, 67%. A step function with the edge at exactly 4.</p>
        <p>Then switch to the <b>locality</b> string, where one hot page is revisited constantly. That
        program degrades gracefully as you remove frames, because its working set has a shape rather than
        a hard edge. Real programs sit somewhere between the two, which is why this is measured rather
        than calculated.</p>`
        }
    ]
};
