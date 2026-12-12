export const fcfs = {
    id: 'fcfs',
    engine: 'scheduling',
    moduleLabel: '01. Scheduling',
    lessonIndex: 1,
    lessonCount: 4,
    title: 'First Come, First Served',
    thesis: 'Same jobs, same CPU, same total work. The <em>order</em> alone decides how long everybody waits.',
    minutes: 9,
    level: 'Beginner',
    analogy: "a single supermarket checkout. Everyone gets served eventually, and the only thing anyone argues about is whether the person with one item should have gone ahead of the full trolley.",
    terms: [
        { term: "CPU", plain: "The part of the computer that does the actual work. Only one job can use it at a time." },
        { term: "Burst", plain: "How many ticks of CPU a job needs before it is finished." },
        { term: "Scheduler", plain: "The part of the operating system that picks which waiting job runs next." },
        { term: "Wait time", plain: "How long a job sat doing nothing while other jobs used the CPU." },
        { term: "Preemption", plain: "Taking the CPU away from a job mid-run to give it to another one." }
    ],
    defaults: { algo: 'fifo', cores: 1, quantum: 2, aging: 0, levels: 3, boost: 0, work: 'convoy' },
    tiles: [
        { key: 'avgWait', label: 'Avg wait', unit: 'ticks', format: 'fixed2' },
        { key: 'avgResp', label: 'Avg response', unit: 'ticks', format: 'fixed2' },
        { key: 'maxWait', label: 'Max wait', unit: 'ticks', format: 'int' },
        { key: 'util', label: 'CPU utilization', format: 'pct' },
        { key: 'switches', label: 'Context switches', format: 'int' }
    ],
    steps: [
        {
            label: 'Jobs', title: 'Four jobs walk into a CPU',
            plain: "Four programs want the CPU, and each one needs it for a set amount of time.", cfg: {},
            text: `<p>Four processes show up at different moments, and each needs the CPU for a fixed
        number of ticks — its <b>burst</b>. <code>P1</code> arrives first and needs 10 ticks.
        <code>P2</code>, <code>P3</code> and <code>P4</code> trail in behind it needing 3, 2 and 4.</p>
        <p>One CPU. Everything else in this lesson follows from those numbers.</p>`
        },
        {
            label: 'FIFO', title: 'First come, first served',
            plain: "The simplest possible rule: serve jobs in the order they arrived, and never interrupt one.", cfg: {}, hot: ['avgWait'],
            text: `<p>The simplest possible rule: a job that reaches the ready queue joins the back of the
        line, and the CPU always takes the front. No preemption — once a job starts, it runs to completion.</p>
        <p>Watch the queue. <code>P2</code>, <code>P3</code> and <code>P4</code> pile up behind
        <code>P1</code> and sit there.</p>`
        },
        {
            label: 'Timeline', title: 'Reading the Gantt chart',
            plain: "The coloured bar below shows who had the CPU at each moment.", cfg: {},
            text: `<p>The strip below the scheduler is the <b>Gantt chart</b> — one row per core, a coloured
        block for every stretch a process held the CPU. Hover any block for its exact start and end.</p>
        <p>FIFO produces the simplest chart there is: four blocks, in arrival order, no gaps. The CPU is
        busy <b>100%</b> of the time. That turns out not to be the thing that matters.</p>`
        },
        {
            label: 'Convoy', title: 'The convoy effect',
            plain: "One slow job at the front makes everyone behind it wait, even though they are quick.", cfg: {}, hot: ['avgWait', 'maxWait'],
            text: `<p><code>P1</code> occupies the CPU for 10 straight ticks. <code>P2</code> needs 3 ticks of
        work but doesn't finish until t=13. <code>P4</code> needs 4 and waits <b>12</b> ticks to even start.</p>
        <p>Average wait: <b>8.00</b> ticks. Three short jobs are stuck behind one long one like cars behind
        a truck — the <b>convoy effect</b>. Utilization says the system is perfectly healthy. The people
        waiting disagree.</p>`
        },
        {
            label: 'SRTF', title: 'Let the short jobs cut',
            plain: "Let the quick jobs jump the queue and the average wait drops by more than half.", cfg: { algo: 'srtf' }, hot: ['avgWait', 'avgResp'],
            text: `<p>Same four jobs. Same single CPU. Same 19 ticks of total work. One change: whenever a job
        arrives with less work left than the one running, it <b>preempts</b> it — shortest remaining time first.</p>
        <p>Average wait falls from 8.00 to <b>3.50</b>. Nothing got faster and nothing was skipped; the CPU
        was busy 100% of the time in both runs. Only the <b>order</b> changed.</p>`
        },
        {
            label: 'Starve', title: '…and someone pays for it',
            plain: "But always favouring quick jobs means a slow one can be pushed back forever.",
            cfg: { algo: 'srtf', work: 'starve' }, hot: ['maxWait'],
            text: `<p>Now short jobs keep arriving — one every two ticks — while <code>P1</code> needs 14.
        SRTF hands the CPU to each newcomer, because each one is shorter than what is left of <code>P1</code>.</p>
        <p><code>P1</code> arrived <b>first</b> and finishes <b>last</b>, at t=26. Under plain FIFO it was done
        at t=14. Keep the short jobs coming and it never runs at all. That is <b>starvation</b>, and it is the
        price of always optimizing the average.</p>`
        },
        {
            label: 'RR', title: 'Round robin: slice the time instead',
            plain: "Giving everyone a short turn makes the machine feel fast, though switching costs time.",
            cfg: { algo: 'rr', quantum: 2 }, hot: ['avgResp', 'switches'],
            text: `<p>Give every job a fixed <b>quantum</b> — here 2 ticks — then send it to the back of the queue
        whether it is done or not. Nobody is favoured, so nobody starves.</p>
        <p>Average <b>response</b> time — how long until a job first gets the CPU — drops from 8.00 under FIFO
        to <b>2.00</b>. That is what makes a machine feel responsive. The bill arrives as <b>context switches</b>:
        9 instead of 4. Each one is real work the CPU does on behalf of nobody. Drag the quantum slider in the
        sandbox and watch the two trade off.</p>`
        },
        {
            label: 'Cores', title: 'Just add another core',
            plain: "A second CPU finishes the same work in half the time, but now one of them sometimes idles.",
            cfg: { algo: 'fifo', cores: 2 }, hot: ['util', 'avgWait'],
            text: `<p>Back to plain FIFO, but with two cores. The whole batch finishes at t=10 instead of t=19, and
        average wait collapses to <b>1.25</b>.</p>
        <p>Notice utilization drops to <b>95%</b> — core 2 goes idle once the short jobs run out. A scheduler's
        job is not to keep every core busy; it is to keep the <em>right</em> work moving.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Change the settings yourself and watch the numbers move.",
            cfg: { algo: 'rr', cores: 2, quantum: 2, work: 'bursty' }, sandbox: true,
            text: `<p>Every control is unlocked. Swap the algorithm, change the workload, drag the quantum and core
        count, scrub the timeline.</p>
        <p>Three worth trying: run <b>SJF</b> against the starvation workload and watch max wait climb; set the
        <b>quantum to 1</b> and count the context switches; give the balanced workload <b>4 cores</b> and see how
        fast utilization falls apart.</p>`
        }
    ]
};
