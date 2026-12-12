export const pageReplacement = {
    id: 'page-replacement',
    engine: 'paging',
    moduleLabel: '03. Memory',
    lessonIndex: 2,
    lessonCount: 3,
    title: 'Page Replacement',
    thesis: 'Memory is full and a new page has to come in. Everything depends on which one you throw out.',
    minutes: 11,
    level: 'Intermediate',
    analogy: "a small desk and a large bookshelf. The desk holds three books. Reaching for a fourth means putting one back, and you will regret it if you need that one again immediately.",
    terms: [
        { term: "Page", plain: "A fixed-size chunk of a program's memory." },
        { term: "Frame", plain: "A slot in physical memory that can hold one page." },
        { term: "Page fault", plain: "The page you asked for is not in memory, so it must be fetched from disk." },
        { term: "Eviction", plain: "Removing a page from a frame to make room for another." },
        { term: "Hit ratio", plain: "The share of accesses that found the page already in memory." }
    ],
    defaults: { policy: 'fifo', frames: 3, refs: 'classic' },
    tiles: [
        { key: 'faults', label: 'Page faults', format: 'int' },
        { key: 'hits', label: 'Hits', format: 'int' },
        { key: 'ratio', label: 'Hit ratio', format: 'pct' },
        { key: 'frames', label: 'Frames', format: 'int' },
        { key: 'step', label: 'Reference', format: 'int' }
    ],
    steps: [
        {
            label: 'Setup', title: 'Twenty references, three frames',
            plain: "A program touches pages in a known order, but only three of them fit in memory at once.", cfg: {},
            text: `<p>The tape along the top is a <b>reference string</b>: the sequence of pages a process touches,
        in order. Below it are the <b>physical frames</b> — all the memory this process gets. Three frames,
        and the program wants eight distinct pages.</p>
        <p>This particular string is the one every textbook uses, so the numbers you are about to see are
        the numbers you will meet in an exam.</p>`
        },
        {
            label: 'Fault', title: 'What a page fault actually costs',
            plain: "If the page is not there it must come from disk. The first three are unavoidable.", cfg: {}, hot: ['faults'],
            text: `<p>A reference lands on a page already in a frame: a <b>hit</b>, and the CPU carries on.
        A reference lands on a page that is not resident: a <b>page fault</b>, the hardware traps into the
        kernel, and the page is fetched from disk.</p>
        <p>The first three references always fault — the frames start empty, so there is nothing to hit.
        Those are <b>compulsory misses</b> and no policy can avoid them. Everything after that is a choice.</p>`
        },
        {
            label: 'FIFO', title: 'FIFO: evict the oldest arrival',
            plain: "Throw out whichever page has been there longest. Simple, and frequently wrong.", cfg: { policy: 'fifo' }, hot: ['faults', 'ratio'],
            text: `<p>The cheapest possible rule: throw out whichever page has been resident longest. Each frame
        shows the reference number it was loaded at, and the smallest one loses.</p>
        <p><b>15 faults out of 20</b> — a 25% hit ratio. FIFO's flaw is that age has nothing to do with
        usefulness. Page 0 gets evicted repeatedly here despite being one of the most-used pages in the string.</p>`
        },
        {
            label: 'LRU', title: 'LRU: evict the one nobody wants',
            plain: "Throw out whichever page has gone untouched longest. Three fewer trips to disk.", cfg: { policy: 'lru' }, hot: ['faults', 'ratio'],
            text: `<p>Least Recently Used bets that the past predicts the future: whatever has gone untouched
        longest is the safest thing to drop. Each frame now shows when it was last <em>used</em>, not loaded.</p>
        <p><b>12 faults instead of 15</b>, hit ratio up from 25% to 40%. Same string, same three frames, same
        hardware — three fewer trips to disk purely from a better guess.</p>`
        },
        {
            label: 'OPT', title: 'The policy you cannot have',
            plain: "Evicting the page needed furthest in the future is the best possible \u2014 but needs to see the future.", cfg: { policy: 'opt' }, hot: ['faults', 'ratio'],
            text: `<p>Bélády's optimal algorithm evicts the page that will not be needed for the longest time.
        Each frame shows where its page next appears in the string — the largest number loses, and
        <code>never again</code> loses immediately.</p>
        <p><b>9 faults.</b> That is the floor: no policy can do better on this input. OPT requires knowing
        the future, so it is unimplementable — but it is the benchmark everything else is measured against.
        LRU's 12 is only three off the theoretical best.</p>`
        },
        {
            label: 'Clock', title: 'Clock: LRU on a budget',
            plain: "A cheap imitation of that idea, using a single bit per frame instead of timestamps.", cfg: { policy: 'clock' }, hot: ['faults'],
            text: `<p>True LRU means updating a timestamp on <em>every single memory access</em>. In hardware that
        is unaffordable. Clock keeps one <b>reference bit</b> per frame instead: set on access, and a rotating
        hand clears bits until it finds one already at zero.</p>
        <p>On this string Clock gets <b>14</b> — it recovers only one of FIFO's three extra faults. That is an
        honest result, not a broken implementation: second chance approximates LRU, and approximations cost
        something. On workloads with real locality the gap narrows sharply; try the <b>locality</b> reference
        string in the sandbox, where FIFO takes 11, Clock 10 and LRU 9.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "More frames, different patterns. Find the point where the choice stops mattering.", cfg: { policy: 'lru' }, sandbox: true,
            text: `<p>Swap the policy, change the reference string, and drag the frame count.</p>
        <p>Worth trying: push the frames up to <b>8</b> and watch every policy converge, because with enough
        memory the replacement decision stops mattering. Then run the <b>loop</b> string with 3 frames —
        a program cycling through 4 pages with room for 3 faults on <em>every single reference</em>. That is
        thrashing, and it is the subject of the next lesson.</p>`
        }
    ]
};
