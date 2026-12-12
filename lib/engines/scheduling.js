const POLICIES = {
    fifo: { label: 'FIFO', preemptive: false, positional: true },
    rr: { label: 'Round robin', preemptive: false, positional: true, sliced: true },
    mlfq: {
        label: 'Multilevel feedback', preemptive: true, positional: false, sliced: true,
        // lower queue number wins; within a queue it is first come first served
        key: p => [p.level, p.enqueued]
    },
    edf: {
        label: 'EDF', preemptive: true, positional: false,
        key: p => [p.deadline ?? Infinity, p.arrival]
    },
    rms: {
        label: 'Rate monotonic', preemptive: true, positional: false,
        // static priority: the shorter the period, the more urgent, forever
        key: p => [p.period ?? Infinity, p.arrival]
    },
    sjf: { label: 'SJF', preemptive: false, positional: false, key: p => [p.burst, p.arrival] },
    srtf: { label: 'SRTF', preemptive: true, positional: false, key: p => [p.remaining, p.arrival] },
    prio: {
        label: 'Priority', preemptive: true, positional: false,
        key: (p, cfg) => [effectivePriority(p, cfg), p.arrival]
    }
};
/** Aging: every `aging` ticks a job spends waiting lifts it one priority level. */
function effectivePriority(p, cfg) {
    if (!cfg.aging || cfg.aging <= 0)
        return p.prio;
    return p.prio - Math.floor(p.wait / cfg.aging);
}
export function policyLabel(algo) {
    return POLICIES[algo].label;
}
function cmp(a, b) {
    for (let i = 0; i < a.length; i++)
        if (a[i] !== b[i])
            return a[i] < b[i] ? -1 : 1;
    return 0;
}
const MAX_TICKS = 600;
/* ---------- the simulation ---------------------------------------------- */
export function simulateScheduling(config) {
    const policy = POLICIES[config.algo];
    const nCores = Math.max(1, config.cores);
    const quantum = Math.max(1, config.quantum);
    const levels = Math.max(1, config.levels ?? 3);
    const procs = config.procs.map((p, i) => ({
        ...p, i, remaining: p.burst, wait: 0,
        started: null, finished: null, doneIdx: null, slice: 0,
        level: 0, enqueued: p.arrival
    }));
    /** MLFQ gives lower queues longer slices, so long jobs are interrupted less often. */
    const sliceFor = (p) => config.algo === 'mlfq' ? quantum * Math.pow(2, p.level) : quantum;
    let ready = [];
    const cores = Array.from({ length: nCores }, () => ({ pi: null, last: null }));
    const gantt = Array.from({ length: nCores }, () => []);
    let t = 0, busyTicks = 0, switches = 0, doneCount = 0;
    const frames = [];
    const onCore = (i) => cores.some(c => c.pi === i);
    while (doneCount < procs.length && t < MAX_TICKS) {
        // 1. admissions
        for (const p of procs) {
            if (p.arrival === t && p.finished === null && !ready.includes(p.i) && !onCore(p.i)) {
                p.enqueued = t;
                ready.push(p.i);
            }
        }
        // 2. periodic priority boost — the anti-starvation valve in MLFQ
        if (config.algo === 'mlfq' && (config.boost ?? 0) > 0 && t > 0 && t % config.boost === 0) {
            for (const p of procs)
                if (p.finished === null)
                    p.level = 0;
        }
        // 3. time-slice expiry; in MLFQ using the whole slice also costs a level
        if (policy.sliced) {
            for (const c of cores) {
                if (c.pi !== null && procs[c.pi].slice <= 0 && procs[c.pi].remaining > 0) {
                    const p = procs[c.pi];
                    if (config.algo === 'mlfq')
                        p.level = Math.min(levels - 1, p.level + 1);
                    p.enqueued = t;
                    ready.push(c.pi);
                    c.pi = null;
                }
            }
        }
        // 3. preemption — keep the best `nCores` runnable jobs on the CPUs.
        //    Works for any number of cores because it ranks the whole pool at once.
        if (policy.preemptive && policy.key) {
            const key = policy.key;
            const pool = cores.filter(c => c.pi !== null).map(c => c.pi).concat(ready);
            pool.sort((a, b) => cmp([...key(procs[a], config), a], [...key(procs[b], config), b]));
            const keep = pool.slice(0, nCores);
            const evicted = [];
            for (const c of cores) {
                if (c.pi !== null && !keep.includes(c.pi)) {
                    evicted.push(c.pi);
                    c.pi = null;
                }
            }
            const still = ready.filter(i => !keep.includes(i));
            for (const e of evicted)
                if (!still.includes(e))
                    still.push(e);
            ready = still;
            for (const k of keep)
                if (!onCore(k) && !ready.includes(k))
                    ready.push(k);
        }
        // 4. dispatch to idle cores
        for (let k = 0; k < cores.length; k++) {
            const c = cores[k];
            if (c.pi !== null || ready.length === 0)
                continue;
            let sel = 0;
            if (!policy.positional && policy.key) {
                const key = policy.key;
                for (let j = 1; j < ready.length; j++) {
                    if (cmp(key(procs[ready[j]], config), key(procs[ready[sel]], config)) < 0)
                        sel = j;
                }
            }
            const chosen = ready.splice(sel, 1)[0];
            c.pi = chosen;
            procs[chosen].slice = sliceFor(procs[chosen]);
            if (procs[chosen].started === null)
                procs[chosen].started = t;
            if (c.last !== chosen) {
                switches++;
                c.last = chosen;
            }
            gantt[k].push({ pi: chosen, start: t, end: t + 1 });
        }
        // extend the open segment where a core kept the same job
        for (let k = 0; k < cores.length; k++) {
            const seg = gantt[k][gantt[k].length - 1];
            if (cores[k].pi !== null && seg && seg.pi === cores[k].pi && seg.end === t)
                seg.end = t + 1;
        }
        // 5. snapshot the state that holds during [t, t+1)
        frames.push(snapshot(t));
        // 6. run one tick
        for (const c of cores) {
            if (c.pi === null)
                continue;
            busyTicks++;
            const p = procs[c.pi];
            p.remaining--;
            p.slice--;
            if (p.remaining === 0) {
                p.finished = t + 1;
                p.doneIdx = doneCount++;
                c.pi = null;
            }
        }
        for (const i of ready)
            procs[i].wait++;
        t++;
    }
    frames.push(snapshot(t));
    function metricsAt(time) {
        const fin = procs.filter(p => p.finished !== null && p.finished <= time);
        const begun = procs.filter(p => p.started !== null && p.started <= time);
        let sumWait = 0, sumResp = 0, maxWait = 0;
        for (const p of fin)
            sumWait += p.wait;
        for (const p of begun)
            sumResp += p.started - p.arrival;
        for (const p of procs)
            if (p.arrival <= time)
                maxWait = Math.max(maxWait, p.wait);
        // a miss is a job that finished late, or one already past its deadline
        let misses = 0;
        for (const p of procs) {
            if (p.deadline === undefined)
                continue;
            if (p.finished !== null && p.finished <= time) {
                if (p.finished > p.deadline)
                    misses++;
            }
            else if (time > p.deadline)
                misses++;
        }
        return {
            avgWait: fin.length ? sumWait / fin.length : 0,
            avgResp: begun.length ? sumResp / begun.length : 0,
            maxWait,
            util: time > 0 ? busyTicks / (time * nCores) : 0,
            switches,
            misses,
            completed: fin.length,
            total: procs.length
        };
    }
    function snapshot(time) {
        const slots = {};
        procs.forEach((p, i) => {
            if (p.finished !== null && p.finished <= time) {
                slots[p.id] = { zone: 'done', idx: p.doneIdx };
                return;
            }
            const ci = cores.findIndex(c => c.pi === i);
            if (ci >= 0) {
                slots[p.id] = { zone: 'core', idx: ci };
                return;
            }
            const qi = ready.indexOf(i);
            if (qi >= 0) {
                slots[p.id] = { zone: 'ready', idx: qi };
                return;
            }
            // not-yet-arrived jobs stack by their rank among the other waiting ones,
            // so the incoming bay stays compact however many are queued up
            let rank = 0;
            for (let j = 0; j < i; j++) {
                const q = procs[j];
                const settled = (q.finished !== null && q.finished <= time) || onCore(j) || ready.includes(j);
                if (!settled)
                    rank++;
            }
            slots[p.id] = { zone: 'future', idx: rank };
        });
        return {
            t: time,
            slots,
            remaining: procs.map(p => p.remaining),
            effPrio: procs.map(p => effectivePriority(p, config)),
            levels: procs.map(p => p.level),
            metrics: metricsAt(time)
        };
    }
    const finished = procs.filter(p => p.finished !== null);
    let sumWait = 0, sumResp = 0;
    for (const p of finished) {
        sumWait += p.wait;
        sumResp += p.started - p.arrival;
    }
    return {
        frames,
        duration: t,
        cores: nCores,
        algo: config.algo,
        aging: config.aging ?? 0,
        colorOf: (() => {
            // `T2.3` is the third job of task T2; group those onto one colour
            const groups = [];
            return procs.map(p => {
                const key = p.id.includes('.') ? p.id.slice(0, p.id.indexOf('.')) : p.id;
                let g = groups.indexOf(key);
                if (g < 0) {
                    g = groups.length;
                    groups.push(key);
                }
                return g;
            });
        })(),
        gantt,
        procs: procs.map(p => ({
            id: p.id, arrival: p.arrival, burst: p.burst, prio: p.prio,
            deadline: p.deadline, period: p.period,
            started: p.started, finished: p.finished, wait: p.wait,
            turnaround: p.finished === null ? null : p.finished - p.arrival,
            response: p.started === null ? null : p.started - p.arrival
        })),
        summary: {
            makespan: t,
            avgWait: finished.length ? sumWait / finished.length : 0,
            avgResp: finished.length ? sumResp / finished.length : 0,
            maxWait: Math.max(...procs.map(p => p.wait)),
            util: t > 0 ? busyTicks / (t * nCores) : 0,
            switches,
            misses: procs.reduce((m, p) => m + (p.deadline !== undefined && (p.finished === null || p.finished > p.deadline) ? 1 : 0), 0),
            completed: finished.length,
            total: procs.length
        }
    };
}
