export const mlfq = {
    id: 'mlfq',
    engine: 'scheduling',
    moduleLabel: '01. Scheduling',
    lessonIndex: 3,
    lessonCount: 4,
    title: 'Multilevel Feedback',
    thesis: 'You cannot ask a job how long it will run. A feedback queue works it out by watching.',
    minutes: 11,
    level: 'Advanced',
    analogy: "a help desk that treats every new ticket as quick, and quietly moves anything that turns into a long project to a slower queue \u2014 without ever asking how long it will take.",
    terms: [
        { term: "Queue", plain: "A line of jobs waiting their turn." },
        { term: "Quantum", plain: "The longest a job may hold the CPU before it is interrupted. Also called a time slice." },
        { term: "Demotion", plain: "Moving a job to a slower queue because it used a whole slice without finishing." },
        { term: "Boost", plain: "Periodically moving every job back to the fastest queue, so nothing is forgotten." }
    ],
    defaults: { algo: 'fifo', cores: 1, quantum: 2, aging: 0, levels: 3, boost: 0, work: 'mlfqMix' },
    tiles: [
        { key: 'avgResp', label: 'Avg response', unit: 'ticks', format: 'fixed2' },
        { key: 'avgWait', label: 'Avg wait', unit: 'ticks', format: 'fixed2' },
        { key: 'maxWait', label: 'Max wait', unit: 'ticks', format: 'int' },
        { key: 'switches', label: 'Context switches', format: 'int' },
        { key: 'util', label: 'CPU utilization', format: 'pct' }
    ],
    steps: [
        {
            label: 'Mix', title: 'The workload every desktop actually runs',
            plain: "One long job and five short ones. Serving them in arrival order makes the short ones wait ages.", cfg: {}, hot: ['avgResp'],
            text: `<p>One <code>HOG</code> — a compile, an export, a backup — needing 20 ticks. Five short
        <code>IA</code> jobs arriving over time, each needing 2: a keystroke, a scroll, a repaint.</p>
        <p>Under FIFO the hog arrived first, so it runs to completion first. Interactive jobs wait an
        average of <b>11</b> ticks to start. The machine is unusable while a compile runs — which is
        roughly what computers felt like before this problem was solved.</p>`
        },
        {
            label: 'Guess', title: 'Shortest job first would fix it, if only you knew',
            plain: "Running the shortest job first works perfectly, but a computer cannot know how long a job will take.",
            cfg: { algo: 'srtf' }, hot: ['avgResp'],
            text: `<p>SRTF handles this perfectly: short jobs preempt the hog, everyone is happy.</p>
        <p>There is one problem, and it is fatal. <b>SRTF needs to know each job's burst before it
        runs</b>, and no operating system does. A process does not declare how long it will compute; it
        just computes. Every number on this screen was produced by an oracle you cannot build.</p>`
        },
        {
            label: 'Round', title: 'Round robin asks nothing and knows nothing',
            plain: "Equal short turns need no prediction, but treat a keystroke exactly like a compile.",
            cfg: { algo: 'rr', quantum: 2 }, hot: ['avgResp', 'switches'],
            text: `<p>Round robin needs no prediction at all. Average response falls to <b>0.60</b> — close to
        SRTF, with no oracle required.</p>
        <p>But it treats all jobs identically. The hog gets exactly the same share as a keystroke, and
        every short job still has to queue behind a slice of it. We want round robin's honesty about not
        knowing, with priority's preference for short work.</p>`
        },
        {
            label: 'MLFQ', title: 'Let the job reveal its own length',
            plain: "Assume every new job is short. If it uses a whole turn without finishing, move it down a queue.",
            cfg: { algo: 'mlfq', quantum: 2, levels: 3 }, hot: ['avgResp', 'avgWait'],
            text: `<p>Multilevel feedback uses several queues. Every job <b>starts in the top queue</b>, treated
        as if it were short. If it uses its entire time slice without finishing, that is evidence it is
        long, so it is <b>demoted</b> one queue. Lower queues get longer slices but run only when the
        queues above them are empty.</p>
        <p>Average response drops to <b>0.00</b> and interactive turnaround to <b>2.00</b> — every short
        job starts instantly and finishes in exactly its own burst. Watch the <code>Q</code> badge on
        <code>HOG</code> sink from Q0 to Q2 while the <code>IA</code> jobs stay at Q0 and never move.</p>`
        },
        {
            label: 'Trick', title: 'Why that works without any prediction',
            plain: "Short jobs finish before they can be demoted; long jobs demote themselves. Nothing was predicted.", cfg: { algo: 'mlfq', quantum: 2, levels: 3 },
            text: `<p>No job was ever asked its length, and none was trusted. The scheduler assumed every
        arrival was short — the optimistic guess — and then <em>measured</em>.</p>
        <p>A short job finishes inside its first slice and is gone before any demotion can happen. A long
        job announces itself by consuming slice after slice, and sinks. The hog is not punished for being
        long; it is simply sorted below work that has not yet proved itself long. This is the central
        trick, and it is why MLFQ is the shape of scheduling in Linux, Windows and macOS.</p>`
        },
        {
            label: 'Starve', title: 'The flaw it inherits',
            plain: "Jobs only ever move down, so one at the bottom can get stuck there.", cfg: { algo: 'mlfq', quantum: 2, levels: 3 }, hot: ['maxWait'],
            text: `<p>Demotion is one-way. A job at the bottom queue runs only when everything above is empty,
        so a steady stream of short jobs starves it — exactly the failure from the Priority lesson,
        arrived at by a different route.</p>
        <p>Worse, a job can be demoted for being long and then <em>become</em> interactive — a compiler
        that finishes building and starts waiting on input. Nothing in the rules so far can ever
        promote it.</p>`
        },
        {
            label: 'Boost', title: 'The periodic boost',
            plain: "Every so often, move everything back to the top. Now nothing can be forgotten for long.", cfg: { algo: 'mlfq', quantum: 2, levels: 3, boost: 10 }, hot: ['maxWait'],
            text: `<p>The fix is blunt and effective: every <code>S</code> ticks, move <b>every</b> job back to
        the top queue. Here <code>S</code> is 10.</p>
        <p>Watch <code>HOG</code>'s badge jump back to Q0 and turn green at t=10 and t=20. Starvation
        becomes impossible — no job can wait more than one boost period for a turn — and a job whose
        behaviour changed gets reassessed from scratch. The cost is that the scheduler periodically
        forgets what it learned, and has to learn it again.</p>`
        },
        {
            label: 'Play', title: 'Tune it',
            plain: "Three settings, all of them real tuning knobs in Windows and Linux.", cfg: { algo: 'mlfq', quantum: 2, levels: 3, boost: 10 }, sandbox: true,
            text: `<p>Three knobs, all of them real tuning parameters in production kernels. <b>Queues</b>
        controls how finely jobs are ranked — set it to 1 and MLFQ collapses into plain round robin.
        <b>Quantum</b> sets the top-queue slice, with each lower queue getting double. <b>Boost</b>
        trades starvation protection against how much the scheduler remembers.</p>
        <p>Set boost to 2 and watch it degenerate: the scheduler forgets so often that the hog never
        stays demoted, and you are back to round robin with extra steps.</p>`
        }
    ]
};
