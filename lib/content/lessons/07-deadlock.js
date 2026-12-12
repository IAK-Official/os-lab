export const deadlock = {
    id: 'deadlock',
    engine: 'threads',
    moduleLabel: '02. Concurrency',
    lessonIndex: 3,
    lessonCount: 3,
    title: 'Deadlock',
    thesis: 'Two threads, two locks, and a disagreement about which to take first. Nothing else is required.',
    minutes: 9,
    level: 'Intermediate',
    analogy: "two people in a narrow corridor, each politely stepping aside to let the other pass, at exactly the same time, forever. Neither is broken. Neither can move.",
    terms: [
        { term: "Lock", plain: "Something only one thread can hold at a time." },
        { term: "Blocked", plain: "Waiting for a lock somebody else holds, doing nothing at all." },
        { term: "Deadlock", plain: "Threads each waiting for something another holds, so none of them can ever continue." },
        { term: "Lock ordering", plain: "A rule that everybody takes locks in the same agreed sequence." }
    ],
    defaults: { program: 'twoLocks', threads: 2, guard: true, permits: 1, sameOrder: true, quantum: 2, schedule: 'roundRobin' },
    tiles: [
        { key: 'value', label: 'Counter', format: 'int' },
        { key: 'completed', label: 'Threads done', format: 'int' },
        { key: 'step', label: 'Instructions run', format: 'int' },
        { key: 'blocked', label: 'Threads blocked', format: 'int' },
        { key: 'lost', label: 'Lost updates', format: 'int' }
    ],
    steps: [
        {
            label: 'Two locks', title: 'Two threads that each need two locks',
            plain: "Both threads need two locks, and both take them in the same order. That works fine.", cfg: {},
            text: `<p>Both threads update a record that is protected by <b>two</b> locks — say a row lock and an
        index lock. Each thread takes <code>A</code>, then <code>B</code>, does its work, and releases them
        in reverse.</p>
        <p>Both finish. Counter reaches <b>2</b> in 14 instructions. Two locks are not a problem in
        themselves.</p>`
        },
        {
            label: 'Flip', title: 'Now one thread takes them the other way round',
            plain: "One thread takes them the other way round. It still works \u2014 most of the time.",
            cfg: { sameOrder: false, quantum: 2 },
            text: `<p><code>T2</code> now takes <code>B</code> first, then <code>A</code>. In real code this is
        not a decision anyone makes — it is two functions written by two people in different months, each
        perfectly reasonable alone.</p>
        <p>And it still works. Counter <b>2</b>, both threads done, 14 instructions. Nothing in this run
        hints at a problem, which is exactly how this bug reaches production.</p>`
        },
        {
            label: 'Hang', title: 'Switch one instruction earlier',
            plain: "Each thread grabs one lock and waits for the other. Both stop forever, after two instructions.",
            cfg: { sameOrder: false, quantum: 1 }, hot: ['blocked', 'completed'],
            text: `<p>Same code. The scheduler now switches after every instruction.</p>
        <p>Step 1: <code>T1</code> takes <code>A</code>. Step 2: <code>T2</code> takes <code>B</code>.
        And that is the entire run — <b>2 instructions</b>, then nothing. <code>T1</code> wants
        <code>B</code>, which <code>T2</code> holds. <code>T2</code> wants <code>A</code>, which
        <code>T1</code> holds. Neither will release what it has before getting what it wants.</p>
        <p>Both columns read <code>BLOCKED</code>, both locks are red, and the counter never moves off 0.
        No crash, no error, no CPU burn. The program simply stops.</p>`
        },
        {
            label: 'Four', title: 'The four conditions',
            plain: "Deadlock needs four things true at once. Remove any single one and it cannot happen.", cfg: { sameOrder: false, quantum: 1 }, hot: ['blocked'],
            text: `<p>Coffman showed in 1971 that deadlock needs <b>all four</b> of these at once, and you can
        point at each one on screen:</p>
        <p><b>Mutual exclusion</b> — a lock is held by one thread at a time; the panel says
        <code>held by T1</code>. <b>Hold and wait</b> — <code>T1</code> is holding <code>A</code> while
        waiting for <code>B</code>. <b>No preemption</b> — nothing can take <code>A</code> away from
        <code>T1</code>. <b>Circular wait</b> — T1 → B → T2 → A → T1, a closed loop.</p>
        <p>Break any one and deadlock becomes impossible. Three of the four are expensive or impossible to
        give up. The fourth is nearly free.</p>`
        },
        {
            label: 'Order', title: 'Break the circle with an ordering rule',
            plain: "Make everyone take locks in the same order. The circle cannot form, so there is nothing to detect.",
            cfg: { sameOrder: true, quantum: 1 }, hot: ['completed', 'blocked'],
            text: `<p>Impose one rule: <b>every thread takes locks in the same global order</b>. Here, always
        <code>A</code> before <code>B</code>.</p>
        <p>Same aggressive scheduler, quantum still 1. Both threads finish, counter reaches <b>2</b>.
        A cycle now requires a thread holding a later lock while waiting for an earlier one, and the rule
        forbids that — so the circular wait cannot form. No detection, no timeouts, no recovery:
        the condition is simply absent.</p>`
        },
        {
            label: 'Play', title: 'Confirm it yourself',
            plain: "Only one setting in five reveals the bug. Those are the odds your tests are working with.", cfg: { sameOrder: false, quantum: 1 }, sandbox: true,
            text: `<p>With <b>opposite</b> order, step the quantum from 1 to 5. Only quantum 1 deadlocks — every
        other value completes cleanly. One setting out of five exposes it, which is roughly the odds your
        test suite is working with.</p>
        <p>Then switch to <b>same</b> order and try every quantum. None of them deadlock, because you have
        removed a precondition rather than gotten lucky. That is the difference between a fix and a
        reduction in frequency.</p>`
        }
    ]
};
