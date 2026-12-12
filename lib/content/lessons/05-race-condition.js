export const raceCondition = {
    id: 'race-condition',
    engine: 'threads',
    moduleLabel: '02. Concurrency',
    lessonIndex: 1,
    lessonCount: 3,
    title: 'The Race Condition',
    thesis: '<code>counter++</code> is three instructions. Everything that follows is a consequence of that.',
    minutes: 10,
    level: 'Intermediate',
    analogy: "two people updating the same shared spreadsheet from memory. Both read 10, both add one, both save 11. One of the two additions has silently vanished.",
    terms: [
        { term: "Thread", plain: "An independent line of execution. Several threads share the same memory." },
        { term: "Shared memory", plain: "Data that more than one thread can read and write." },
        { term: "Register", plain: "A thread's private scratch space. No other thread can see it." },
        { term: "Interleaving", plain: "The particular order in which the threads' instructions happened to run." },
        { term: "Race condition", plain: "A bug where the answer depends on that order." }
    ],
    defaults: { program: 'counter', threads: 2, guard: false, permits: 1, sameOrder: true, quantum: 3, schedule: 'sequential' },
    tiles: [
        { key: 'value', label: 'Counter', format: 'int' },
        { key: 'expected', label: 'Should be', format: 'int' },
        { key: 'lost', label: 'Lost updates', format: 'int' },
        { key: 'completed', label: 'Threads done', format: 'int' },
        { key: 'step', label: 'Instructions run', format: 'int' }
    ],
    steps: [
        {
            label: 'Three', title: 'One statement, three instructions',
            plain: "Adding one to a shared number is three separate machine steps, not one.", cfg: {},
            text: `<p>Two threads, each adding 1 to a shared counter. In source that is one line.
        The CPU cannot do it in one step — it has to <b>read</b> the value into a register,
        <b>add</b> to the register, then <b>write</b> it back.</p>
        <p>Run sequentially — <code>T1</code> finishes all three before <code>T2</code> starts — and the
        answer is <b>2</b>. Correct, and unremarkable. Hold on to the three-step shape; it is the only
        thing that matters here.</p>`
        },
        {
            label: 'Switch', title: 'The scheduler is allowed to interrupt',
            plain: "The computer may interrupt a thread between any two steps. Sometimes that is harmless.", cfg: { schedule: 'roundRobin', quantum: 3 },
            text: `<p>Nothing says a thread gets to finish. The OS switches whenever it likes — a timer, a higher
        priority job, another core. Here the scheduler switches every 3 instructions, which happens to
        land exactly on the boundary between the two threads.</p>
        <p>The answer is still <b>2</b>. Look at the interleaving strip: <code>T1</code> takes steps 1–3,
        <code>T2</code> takes 4–6. No overlap, no problem. This is the run you get on your machine, on
        a good day, for months.</p>`
        },
        {
            label: 'Race', title: 'Now switch one instruction earlier',
            plain: "Interrupt at the wrong moment and one of the two additions simply disappears.",
            cfg: { schedule: 'roundRobin', quantum: 1 }, hot: ['value', 'lost'],
            text: `<p>Same program. Same two threads. Same total work. The only change is that the scheduler now
        switches after <b>every single instruction</b>.</p>
        <p>The counter ends at <b>1</b>. One increment has vanished — not delayed, not reordered.
        <b>Gone.</b> No error was raised and no instruction failed.</p>`
        },
        {
            label: 'Why', title: 'Where the update went',
            plain: "Both threads read the old value before either saved, so the second save wipes out the first.", cfg: { schedule: 'roundRobin', quantum: 1 }, hot: ['lost'],
            text: `<p>Step the timeline and watch the two <code>r</code> registers in the thread columns.</p>
        <p>Step 1: <code>T1</code> reads counter, which is 0, into its register. Step 2: <code>T2</code>
        reads counter — <em>still 0</em>, because <code>T1</code> has not written anything yet. Both
        registers now hold 0. Both add 1. Both store <b>1</b>. The second store does not add to the first,
        it <b>overwrites</b> it.</p>
        <p>This is the <b>lost update</b>, and the window it needs is the handful of nanoseconds between
        a load and its store.</p>`
        },
        {
            label: 'Worse', title: 'It does not degrade gracefully',
            plain: "With four threads the same thing happens three times over.",
            cfg: { schedule: 'roundRobin', quantum: 1, threads: 4 }, hot: ['value', 'lost'],
            text: `<p>Four threads now, each incrementing once. Expected: 4.</p>
        <p>Result: <b>1</b>. Three updates lost. All four threads read 0 before any of them wrote, so all
        four stored 1. The damage is not proportional to the number of threads — with this interleaving,
        <em>every</em> thread beyond the first is wasted, no matter how many you add.</p>`
        },
        {
            label: 'Mutex', title: 'Make the three steps indivisible',
            plain: "A lock lets only one thread into the risky section at a time, and the count comes out right.",
            cfg: { schedule: 'roundRobin', quantum: 1, threads: 4, guard: true }, hot: ['value', 'lost'],
            text: `<p>The three instructions are a <b>critical section</b>: a stretch that must not be entered by
        two threads at once. A <b>mutex</b> enforces that. <code>lock(mutex)</code> succeeds only if the
        lock is free; otherwise the thread blocks and the scheduler passes it over.</p>
        <p>The scheduler still switches every instruction — nothing about the OS changed. But the counter
        now reaches <b>4</b>, every time. Watch the lock panel go red while a thread is inside, and the
        other three columns sit at <code>BLOCKED</code>.</p>`
        },
        {
            label: 'Cost', title: 'What the lock actually cost you',
            plain: "The lock works by making threads take turns, so you give up running them at once.",
            cfg: { schedule: 'roundRobin', quantum: 1, threads: 4, guard: true }, hot: ['step'],
            text: `<p>Look at the interleaving strip and notice what is <em>missing</em>: the threads no longer
        interleave at all. <code>T1</code> runs five steps, then <code>T2</code> runs five. The mutex did
        not make the interleaving safe — it <b>removed</b> it.</p>
        <p>That is the real price. Instruction count rises from 12 to <b>20</b>, because lock and unlock
        are work too. But the deeper cost is that inside the critical section your four-core machine is a
        one-core machine. Every lock is a small sequential region, and
        <b>Amdahl's law</b> is about exactly those regions. Make critical sections short.</p>`
        },
        {
            label: 'Play', title: 'Find the bug yourself',
            plain: "The bug shows up at some settings and not others. That is why it survives testing.",
            cfg: { schedule: 'roundRobin', quantum: 1, threads: 2, guard: false }, sandbox: true,
            text: `<p>Leave the mutex off and drag the <b>quantum</b> from 1 up to 5. At 3 and above the answer is
        correct; at 1 and 2 it is wrong. The program never changed — only when the scheduler happened to
        interrupt it.</p>
        <p>That is why concurrency bugs are so unpleasant. There is no faulty line to find. The code is
        correct under most schedules and wrong under some, so it passes your tests, passes review, and
        fails in production on a busier machine. Then switch the mutex on and confirm that no quantum,
        and no thread count, can break it.</p>`
        }
    ]
};
