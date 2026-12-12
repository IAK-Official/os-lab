/** Human-readable form of an instruction, used by the renderer and the table. */
export function describeOp(op) {
    switch (op.kind) {
        case 'load': return `${op.reg} = ${op.from}`;
        case 'add': return `${op.reg} = ${op.reg} + ${op.n}`;
        case 'store': return `${op.to} = ${op.reg}`;
        case 'lock': return `lock(${op.name})`;
        case 'unlock': return `unlock(${op.name})`;
    }
}
/** Shorthand for the commonest body in concurrency teaching: counter++ is
 *  three instructions, and that is the entire reason races exist. */
export function increment(shared, guard) {
    const body = [
        { kind: 'load', reg: 'r', from: shared },
        { kind: 'add', reg: 'r', n: 1 },
        { kind: 'store', reg: 'r', to: shared }
    ];
    if (!guard)
        return body;
    return [{ kind: 'lock', name: guard }, ...body, { kind: 'unlock', name: guard }];
}
/** N threads that each run `counter++`, optionally inside a mutex. */
export function counterThreads(count, guard) {
    return Array.from({ length: count }, (_, i) => ({
        id: 'T' + (i + 1),
        ops: increment('counter', guard)
    }));
}
/** Two threads that each need both locks. When they take them in opposite
 *  order, the classic four-condition deadlock appears; in the same order it
 *  cannot, and that single difference is the whole lesson. */
export function twoLockThreads(sameOrder) {
    const body = [
        { kind: 'load', reg: 'r', from: 'counter' },
        { kind: 'add', reg: 'r', n: 1 },
        { kind: 'store', reg: 'r', to: 'counter' }
    ];
    const wrap = (first, second) => [
        { kind: 'lock', name: first },
        { kind: 'lock', name: second },
        ...body,
        { kind: 'unlock', name: second },
        { kind: 'unlock', name: first }
    ];
    return [
        { id: 'T1', ops: wrap('A', 'B') },
        { id: 'T2', ops: sameOrder ? wrap('A', 'B') : wrap('B', 'A') }
    ];
}
const MAX_STEPS = 400;
export function simulateThreads(config) {
    const n = config.threads.length;
    const quantum = Math.max(1, config.quantum);
    const pcs = new Array(n).fill(0);
    const regs = Array.from({ length: n }, () => ({}));
    const shared = { ...config.shared };
    const capacity = {};
    const permits = {};
    const holders = {};
    for (const th of config.threads) {
        for (const op of th.ops) {
            if (op.kind !== 'lock' && op.kind !== 'unlock')
                continue;
            if (capacity[op.name] !== undefined)
                continue;
            const cap = config.semaphores?.[op.name] ?? 1;
            capacity[op.name] = cap;
            permits[op.name] = cap;
            holders[op.name] = [];
        }
    }
    const frames = [];
    const trace = [];
    /** stores executed so far — each one is an increment that should have landed */
    let storesDone = 0;
    const isDone = (i) => pcs[i] >= config.threads[i].ops.length;
    const isBlocked = (i) => {
        if (isDone(i))
            return false;
        const op = config.threads[i].ops[pcs[i]];
        if (op.kind !== 'lock')
            return false;
        return (permits[op.name] ?? 0) <= 0;
    };
    /** The scheduler. Sequential drains a thread before moving on; round robin
     *  gives each `quantum` ops. Either way a thread that cannot run is skipped,
     *  so a held lock costs its waiter a turn rather than stalling everyone. */
    let cursor = 0;
    let usedInQuantum = 0;
    function pick() {
        if (config.schedule === 'sequential') {
            for (let k = 0; k < n; k++) {
                const i = (cursor + k) % n;
                if (!isDone(i) && !isBlocked(i)) {
                    cursor = i;
                    return i;
                }
            }
            return null;
        }
        if (usedInQuantum >= quantum) {
            cursor = (cursor + 1) % n;
            usedInQuantum = 0;
        }
        for (let k = 0; k < n; k++) {
            const i = (cursor + k) % n;
            if (!isDone(i) && !isBlocked(i)) {
                if (i !== cursor) {
                    cursor = i;
                    usedInQuantum = 0;
                }
                return i;
            }
        }
        return null;
    }
    function snapshot(active, ranThread, ranOp) {
        const blocked = Array.from({ length: n }, (_, i) => isBlocked(i));
        const done = Array.from({ length: n }, (_, i) => isDone(i));
        return {
            t: frames.length,
            active,
            pcs: [...pcs],
            regs: regs.map(r => ({ ...r })),
            shared: { ...shared },
            permits: { ...permits },
            holders: Object.fromEntries(Object.entries(holders).map(([k, v]) => [k, [...v]])),
            blocked,
            done,
            ranThread,
            ranOp,
            metrics: metrics()
        };
    }
    const key = Object.keys(config.shared)[0] ?? 'counter';
    const expected = { ...config.shared };
    for (const th of config.threads) {
        for (const op of th.ops) {
            if (op.kind === 'add')
                expected[key] = (expected[key] ?? 0) + op.n;
        }
    }
    function metrics() {
        const value = shared[key] ?? 0;
        // an update is only "lost" once a store has run that failed to move the
        // counter — comparing against the final target would report every
        // not-yet-executed increment as lost, which is just work still to do
        const gained = value - (config.shared[key] ?? 0);
        return {
            value,
            expected: expected[key] ?? 0,
            lost: Math.max(0, storesDone - gained),
            step: frames.length,
            completed: pcs.reduce((s, pc, i) => s + (pc >= config.threads[i].ops.length ? 1 : 0), 0),
            blocked: config.threads.reduce((s, _, i) => s + (isBlocked(i) ? 1 : 0), 0),
            deadlocked: 0,
            total: n
        };
    }
    let deadlocked = false;
    frames.push(snapshot(pick(), null, null));
    for (let step = 0; step < MAX_STEPS; step++) {
        const i = pick();
        if (i === null) {
            // either everything finished, or everyone left is waiting on a lock
            deadlocked = config.threads.some((_, k) => !isDone(k));
            break;
        }
        const op = config.threads[i].ops[pcs[i]];
        switch (op.kind) {
            case 'load':
                regs[i][op.reg] = shared[op.from] ?? 0;
                break;
            case 'add':
                regs[i][op.reg] = (regs[i][op.reg] ?? 0) + op.n;
                break;
            case 'store':
                shared[op.to] = regs[i][op.reg] ?? 0;
                storesDone++;
                break;
            case 'lock':
                permits[op.name]--;
                holders[op.name].push(i);
                break;
            case 'unlock':
                if (holders[op.name].includes(i)) {
                    permits[op.name]++;
                    holders[op.name] = holders[op.name].filter(h => h !== i);
                }
                break;
        }
        pcs[i]++;
        usedInQuantum++;
        trace.push({ t: trace.length, thread: i, op });
        frames.push(snapshot(pick(), i, op));
    }
    // deadlock is only knowable once nothing can run, so stamp the last frame
    if (deadlocked) {
        const last = frames[frames.length - 1];
        last.metrics = { ...last.metrics, deadlocked: 1 };
    }
    return {
        frames,
        duration: frames.length - 1,
        threads: config.threads,
        expected,
        deadlocked,
        capacity,
        trace,
        summary: { ...metrics(), deadlocked: deadlocked ? 1 : 0 }
    };
}
