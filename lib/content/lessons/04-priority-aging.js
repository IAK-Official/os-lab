export const priorityAging = {
    id: 'priority-aging',
    engine: 'scheduling',
    moduleLabel: '01. Scheduling',
    lessonIndex: 2,
    lessonCount: 4,
    title: 'Priority & Aging',
    thesis: 'Urgent work should go first. Do that without a safety valve and the unimportant work never runs at all.',
    minutes: 10,
    level: 'Intermediate',
    analogy: "a hospital waiting room. Emergencies jump the queue, which is right \u2014 until someone with a sprained ankle has been sitting there for nine hours.",
    terms: [
        { term: "Priority", plain: "A number saying how urgent a job is. Here, lower means more urgent." },
        { term: "Response time", plain: "How long a job waits before it gets the CPU for the very first time." },
        { term: "Starvation", plain: "When a job never runs, because something more urgent keeps arriving." },
        { term: "Aging", plain: "Slowly raising the priority of a job that has been waiting a long time." }
    ],
    defaults: { algo: 'fifo', cores: 1, quantum: 2, aging: 0, levels: 3, boost: 0, work: 'priorityStarve' },
    tiles: [
        { key: 'avgResp', label: 'Avg response', unit: 'ticks', format: 'fixed2' },
        { key: 'maxWait', label: 'Max wait', unit: 'ticks', format: 'int' },
        { key: 'avgWait', label: 'Avg wait', unit: 'ticks', format: 'fixed2' },
        { key: 'util', label: 'CPU utilization', format: 'pct' },
        { key: 'switches', label: 'Context switches', format: 'int' }
    ],
    steps: [
        {
            label: 'Mix', title: 'A machine with two kinds of work',
            plain: "A long background job and a stream of short urgent ones, all sharing one CPU.", cfg: {},
            text: `<p>Real systems do not run one sort of job. Here a long <code>BATCH</code> job — a backup,
        a compile, a report — needs 10 ticks of CPU. Alongside it, six short <code>UI</code> jobs arrive
        over time: a keystroke, a click, a redraw. Each needs 2 ticks.</p>
        <p>Every job carries a <b>priority</b>, where a lower number means more urgent. The UI work is
        priority 1. <code>BATCH</code> is priority 5. Nothing is using those numbers yet — this is plain
        FIFO, deciding purely by arrival order.</p>`
        },
        {
            label: 'FIFO', title: 'What ignoring priority costs',
            plain: "Ignore urgency and the quick jobs wait five ticks each. A real machine would feel frozen.", cfg: {}, hot: ['avgResp'],
            text: `<p><code>BATCH</code> arrived first, so under FIFO it runs to completion first. It is finished
        by t=10 and never waits at all.</p>
        <p>The UI jobs pay for that. Average <b>response</b> time — the gap between a job arriving and first
        touching the CPU — is <b>5.00</b> ticks. On a real machine that is a window that does not repaint and
        a cursor that does not move, while a backup finishes. Nobody would ship this.</p>`
        },
        {
            label: 'Priority', title: 'Let urgency decide',
            plain: "Let urgent jobs interrupt whatever is running. They now start the instant they arrive.", cfg: { algo: 'prio' }, hot: ['avgResp'],
            text: `<p>Now the scheduler reads those priority numbers, and it <b>preempts</b>: the instant a job
        arrives that outranks whatever is running, it takes the CPU.</p>
        <p>Average response time drops to <b>0.00</b>. Not low — <em>zero</em>. Every UI job starts on the
        exact tick it arrives, because nothing on this machine outranks it. Each chip now carries its
        effective priority in the circle at its corner.</p>`
        },
        {
            label: 'Scraps', title: 'Now look at what BATCH is getting',
            plain: "The background job only gets the CPU in the one-tick gaps between urgent jobs.", cfg: { algo: 'prio' }, hot: ['maxWait'],
            text: `<p>Watch the Gantt chart rather than the average. <code>BATCH</code> holds the CPU from 0–1,
        then 3–4, then 6–7, then 9–10. One tick at a time, in the gaps between UI jobs.</p>
        <p>It needs 10 ticks of CPU and it is collecting them one at a time. It does not finish until
        <b>t=28</b> — having arrived first and waited <b>18</b> ticks. Under FIFO it was done at t=10.</p>`
        },
        {
            label: 'Starve', title: 'This is not slowness, it is structural',
            plain: "Its priority never changes, so waiting longer never helps it. That is the real problem.", cfg: { algo: 'prio' }, hot: ['maxWait'],
            text: `<p>The important part is not that <code>BATCH</code> is slow. It is <em>why</em>. Its priority
        is fixed at 5 and the UI jobs are fixed at 1, so no amount of waiting changes the outcome of the
        comparison. The scheduler will make the same decision at t=1000 that it made at t=1.</p>
        <p>These UI jobs happen to stop arriving. Keep them coming — which is what an interactive machine
        does all day — and <code>BATCH</code> never completes. That is <b>starvation</b>: not a long wait,
        but a wait with no mechanism that can end it.</p>`
        },
        {
            label: 'Aging', title: 'Aging: let waiting earn urgency',
            plain: "Give waiting jobs a slow promotion and the background job eventually earns a proper turn.", cfg: { algo: 'prio', aging: 2 }, hot: ['maxWait', 'avgResp'],
            text: `<p>The fix is to stop treating priority as fixed. <b>Aging</b> promotes a job one level for
        every few ticks it spends waiting — here, one level per 2 ticks.</p>
        <p>Watch the circle on <code>BATCH</code>. It starts at 5 and counts down: 4, 3, 2, and at t=12 it
        reaches 1 and turns green — it now matches the UI jobs and stops losing. It takes a real block of
        CPU at 12–15, another at 17–20, and <b>finishes at t=20 instead of t=28</b>. Max wait falls from
        18 to 10.</p>`
        },
        {
            label: 'Cost', title: 'Nothing is free',
            plain: "The urgent jobs are now slightly slower to start. That is what the fix costs.", cfg: { algo: 'prio', aging: 2 }, hot: ['avgResp', 'switches'],
            text: `<p>Average response time was 0.00 without aging. It is now <b>1.33</b>. Three UI jobs arrived
        while <code>BATCH</code> held the CPU on merit and had to wait their turn.</p>
        <p>That is the whole trade, stated plainly: you bought <code>BATCH</code> eight ticks by making the
        interface slightly less instant. Whether that is correct depends entirely on what the machine is for
        — and a scheduler cannot know that, which is why aging is a tunable number rather than a fixed rule.
        Context switches drop from 19 to 15, incidentally, because <code>BATCH</code> stops being
        interrupted every other tick.</p>`
        },
        {
            label: 'Play', title: 'Find the setting that is actually useless',
            plain: "Find the aging setting that is so slow it does nothing at all.",
            cfg: { algo: 'prio', aging: 2 }, sandbox: true,
            text: `<p>Drag the <b>aging</b> slider and watch max wait against average response. They move in
        opposite directions, and there is no value that improves both.</p>
        <p>One result worth finding yourself: set aging to <b>6</b>. The numbers become identical to aging
        off — finish at t=28, response 0.00. The promotion is slower than the arrival rate of new UI work,
        so <code>BATCH</code>'s effective priority can never catch up. Aging that is too slow is not weak
        aging; it is <em>no</em> aging, while looking in the config file as though the problem is handled.</p>`
        }
    ]
};
