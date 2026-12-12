export const semaphores = {
    id: 'semaphores',
    engine: 'threads',
    moduleLabel: '02. Concurrency',
    lessonIndex: 2,
    lessonCount: 3,
    title: 'Locks & Semaphores',
    thesis: 'A semaphore is a counter with a waiting room. Choose the count wrongly and it protects nothing, at full price.',
    minutes: 9,
    level: 'Intermediate',
    analogy: "a car park with a barrier and a fixed number of spaces. One space means one car at a time. Four spaces means the barrier might as well not be there.",
    terms: [
        { term: "Semaphore", plain: "A count of available permits, plus a queue of threads waiting for one." },
        { term: "Permit", plain: "One unit of permission to enter. Taking the last one makes everyone else wait." },
        { term: "Mutex", plain: "A semaphore with exactly one permit, so only one thread is ever inside." },
        { term: "Critical section", plain: "The stretch of code only one thread may be inside at a time." }
    ],
    defaults: { program: 'counter', threads: 4, guard: false, permits: 1, sameOrder: true, quantum: 1, schedule: 'roundRobin' },
    tiles: [
        { key: 'value', label: 'Counter', format: 'int' },
        { key: 'expected', label: 'Should be', format: 'int' },
        { key: 'lost', label: 'Lost updates', format: 'int' },
        { key: 'completed', label: 'Threads done', format: 'int' },
        { key: 'step', label: 'Instructions run', format: 'int' }
    ],
    steps: [
        {
            label: 'Broken', title: 'Where we left off',
            plain: "Four threads updating one number with no protection, and three updates are lost.", cfg: {}, hot: ['value', 'lost'],
            text: `<p>Four threads, one shared counter, no protection, and a scheduler that switches after every
        instruction. The counter reaches <b>1</b> instead of 4 — all four threads read 0 before any of them
        wrote.</p>
        <p>Twelve instructions ran and three increments evaporated. We need something that stops a second
        thread entering while the first is mid-update.</p>`
        },
        {
            label: 'Mutex', title: 'A mutex is a semaphore with one permit',
            plain: "Allow one thread in at a time and the count comes out right.",
            cfg: { guard: true, permits: 1 }, hot: ['value', 'lost'],
            text: `<p>A <b>semaphore</b> holds a count of permits. <code>lock</code> takes one if any remain and
        blocks otherwise; <code>unlock</code> gives one back. Set the count to 1 and you have a
        <b>mutex</b> — at most one thread inside at a time.</p>
        <p>Counter reaches <b>4</b>. Watch the locks panel: it shows <code>held by T1</code> while T1 is
        inside, and the other three columns read <code>BLOCKED</code>. Same scheduler, same switching, no
        lost updates.</p>`
        },
        {
            label: 'Counting', title: 'What the count is actually for',
            plain: "The same tool can guard a pool of things \u2014 ten database connections, say.",
            cfg: { guard: true, permits: 1 },
            text: `<p>Mutual exclusion is only one use. The general form is a <b>resource pool</b>: a database
        handle limited to 10 connections, a buffer with 8 slots, a download queue allowing 3 at a time.
        Set the permits to the size of the pool and the semaphore becomes an admission gate — threads
        beyond that number wait.</p>
        <p>So the count is a real design decision, not boilerplate. The next two steps show what happens
        when you get it wrong.</p>`
        },
        {
            label: 'Two', title: 'Two permits on a critical section',
            plain: "Allow two in and those two race each other. The lock is working and protecting nothing.",
            cfg: { guard: true, permits: 2 }, hot: ['value', 'lost'],
            text: `<p>Same four threads, same code, but the semaphore now allows <b>two</b> holders. Perhaps
        somebody reasoned that two is faster than one.</p>
        <p>Counter: <b>2</b>. Two updates lost. The semaphore is behaving exactly as specified — it is
        admitting two threads — and those two threads are racing each other precisely as before. The
        locks panel reads <code>0/2 free · T1 T2</code>: two threads inside, both mid-update.</p>`
        },
        {
            label: 'Four', title: 'Four permits: all cost, no protection',
            plain: "Allow four and you have the original bug back, having paid for the lock anyway.",
            cfg: { guard: true, permits: 4 }, hot: ['value', 'lost', 'step'],
            text: `<p>Raise it to four and every thread gets in immediately. The counter reaches <b>1</b> —
        identical to having no semaphore at all.</p>
        <p>But look at the instruction count: <b>20</b>, against 12 unguarded. You are paying eight extra
        instructions, plus the waiting-room machinery, to reproduce the original bug exactly. This is worse
        than no lock, because the code now <em>looks</em> synchronised to the next person who reads it.</p>`
        },
        {
            label: 'Rule', title: 'The count is the invariant',
            plain: "The permit count must match how many threads are genuinely safe inside at once.", cfg: { guard: true, permits: 1 }, hot: ['value'],
            text: `<p>The rule is simple to state: <b>the permit count must equal the number of threads that may
        safely be inside at once.</b> For a critical section that number is 1, always, and no amount of
        tuning changes it.</p>
        <p>For a pool it is the size of the pool. Getting it too low costs throughput; getting it too high
        costs correctness, silently, under some interleavings and not others.</p>`
        },
        {
            label: 'Play', title: 'Your turn',
            plain: "Watch the count break as you raise the permits.", cfg: { guard: true, permits: 1 }, sandbox: true,
            text: `<p>Drag <b>permits</b> from 1 to 4 and watch the counter fall away from 4 while the instruction
        count stays at 20. Then try permits 1 with the quantum at 5 — still correct, because a mutex does
        not care how often the scheduler switches. That is the property you are actually buying.</p>`
        }
    ]
};
