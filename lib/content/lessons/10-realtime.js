export const realTime = {
    id: 'real-time',
    engine: 'scheduling',
    moduleLabel: '01. Scheduling',
    lessonIndex: 4,
    lessonCount: 4,
    title: 'Real-Time Deadlines',
    thesis: 'Average wait stops being the question. A job that is correct but late is simply wrong.',
    minutes: 11,
    level: 'Advanced',
    analogy: "an airbag. Inflating correctly forty milliseconds late is not a slow airbag. It is a failed one.",
    terms: [
        { term: "Period", plain: "How often a task releases a new job. Period 4 means a new job every 4 ticks." },
        { term: "Deadline", plain: "The moment a job must be finished by \u2014 here, before its next one arrives." },
        { term: "Utilization", plain: "The share of the CPU all the tasks together demand. 0.5 means half of it." },
        { term: "Hyperperiod", plain: "The span after which the whole pattern of releases repeats itself." }
    ],
    defaults: { algo: 'rms', cores: 1, quantum: 1, aging: 0, levels: 3, boost: 0, work: 'rtTight' },
    tiles: [
        { key: 'misses', label: 'Deadline misses', format: 'int' },
        { key: 'completed', label: 'Jobs done', format: 'int' },
        { key: 'util', label: 'CPU utilization', format: 'pct' },
        { key: 'avgResp', label: 'Avg response', unit: 'ticks', format: 'fixed2' },
        { key: 'switches', label: 'Context switches', format: 'int' }
    ],
    steps: [
        {
            label: 'Tasks', title: 'Work that arrives on a schedule',
            plain: "Some work arrives on a timetable, and each piece must finish before the next one arrives.", cfg: {},
            text: `<p>An airbag controller, a motor loop, an audio buffer. Work is <b>periodic</b>: task
        <code>T1</code> releases a job every 4 ticks needing 1 tick of CPU; <code>T2</code> every 6 ticks
        needing 2; <code>T3</code> every 8 ticks needing 3. Each job must finish before its next release
        — that is its <b>deadline</b>.</p>
        <p>Jobs are named <code>T2.3</code> for the third job of task 2, and share their task's colour.
        Total demand is 1/4 + 2/6 + 3/8 = <b>0.958</b>, so the CPU is 96% committed but not oversubscribed.
        Every deadline is, in principle, reachable.</p>`
        },
        {
            label: 'RMS', title: 'Rate monotonic: shorter period wins, always',
            plain: "Give the most frequent task the highest priority, decided once and never changed.", cfg: { algo: 'rms' }, hot: ['misses'],
            text: `<p>The classic answer is a fixed priority assigned by rate: the more often a task runs, the
        higher its priority, decided once at design time and never revisited. <code>T1</code> beats
        <code>T2</code> beats <code>T3</code>, forever.</p>
        <p>It is simple, provable, and cheap — no sorting at runtime, just a static comparison.
        And it misses a deadline. <b>1 miss.</b></p>`
        },
        {
            label: 'Miss', title: 'Which one, and why',
            plain: "One job keeps getting interrupted and finishes two ticks after its deadline.", cfg: { algo: 'rms' }, hot: ['misses'],
            text: `<p>The casualty is <code>T3.1</code>: released at 0, due at <b>8</b>, finished at <b>10</b>.
        Find it in the Gantt chart and you will see it running in three separate fragments —
        3–4, 5–6, then 9–10 — chopped apart every time a <code>T1</code> or <code>T2</code> job arrives.</p>
        <p>Here is the flaw in one sentence. At t=4 a new <code>T1</code> job arrives, also due at 8.
        It is no more urgent than <code>T3.1</code> — <em>the same deadline</em> — but rate monotonic
        cannot see deadlines. It sees period 4 against period 8 and preempts, every time.</p>`
        },
        {
            label: 'EDF', title: 'Earliest deadline first',
            plain: "Instead, always run whichever job is due soonest. Now nothing is late.", cfg: { algo: 'edf' }, hot: ['misses'],
            text: `<p>EDF throws out static priority. At every instant it runs whichever released job has the
        <b>nearest deadline</b> — a ranking that changes continuously as jobs are released and retired.</p>
        <p><b>Zero misses.</b> Look at <code>T3.1</code> now: it runs 3–6 in one unbroken block and
        finishes two ticks early. At t=4, with its deadline tied against the new <code>T1</code> job,
        nothing forces a preemption, so none happens. Same work, same CPU, same 96% load.</p>`
        },
        {
            label: 'Bounds', title: 'What each one can promise',
            plain: "Earliest-deadline-first works up to 100% load. The fixed rule only promises about 78%.", cfg: { algo: 'edf' },
            text: `<p>Both have schedulability tests you can apply before shipping.</p>
        <p><b>EDF</b>: if total utilization ≤ 1, every deadline is met. That is exact and optimal — no
        algorithm schedules anything EDF cannot. <b>RMS</b>: guaranteed only up to
        <code>n(2<sup>1/n</sup> − 1)</code>, which for three tasks is <b>0.780</b> and tends to 0.693
        as <em>n</em> grows. Our 0.958 sits comfortably between the two, which is precisely why RMS
        failed and EDF did not.</p>`
        },
        {
            label: 'Nuance', title: 'But the bound is sufficient, not necessary',
            plain: "That 78% is a guarantee, not a limit \u2014 plenty of task sets above it still work fine.",
            cfg: { algo: 'rms', work: 'rtSafe' }, hot: ['misses'],
            text: `<p>A different task set: periods 5, 8, 10 with runtimes 1, 3, 3. Utilization <b>0.875</b> —
        still well above the 0.780 bound, so RMS carries no guarantee.</p>
        <p>And RMS schedules it perfectly. <b>Zero misses.</b> The bound is a one-way promise: below it you
        are safe, above it you are merely <em>unproven</em>. Plenty of real systems run RMS above the bound
        and verify by exhaustive simulation over the hyperperiod — which is exactly what this page is
        doing.</p>`
        },
        {
            label: 'Full', title: 'EDF at one hundred percent',
            plain: "Even with the CPU fully committed, earliest-deadline-first still meets every deadline.", cfg: { algo: 'edf', work: 'rtFull' }, hot: ['misses', 'util'],
            text: `<p>Periods 4, 6, 12 with runtimes 2, 2, 2. Utilization is exactly <b>1.000</b>: the CPU is
        busy every single tick with no slack whatsoever.</p>
        <p>EDF still misses nothing. That is the optimality result made concrete — if a schedule exists,
        EDF finds it. The catch is what happens at 1.001: with no slack, an overrun cascades, and EDF's
        failure mode is notoriously poor, with jobs missing deadlines in an order no one designed. RMS
        under overload degrades predictably, with low-rate tasks failing first. Predictable failure is
        often worth more than a higher bound.</p>`
        },
        {
            label: 'Play', title: 'Try to break them',
            plain: "Compare the two rules across three different task sets.", cfg: { algo: 'edf', work: 'rtTight' }, sandbox: true,
            text: `<p>Switch between the three task sets under <b>EDF</b> and <b>RMS</b> and compare the miss
        counts. Turn on the data table and sort your eye down the Finish column — late finishes are
        marked in red against their deadline.</p>
        <p>Then give <code>rtTight</code> <b>2 cores</b>. The misses vanish under both policies, which is
        the honest engineering answer to most real-time problems and the reason your car has more than
        one microcontroller.</p>`
        }
    ]
};
