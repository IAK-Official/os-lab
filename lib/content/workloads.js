/** Expands periodic tasks into concrete jobs over one hyperperiod, each with an
 *  absolute deadline at the end of its period. Doing this up front means the
 *  scheduler needs no notion of periodicity — just jobs that happen to have
 *  deadlines. */
export function expandPeriodic(tasks, horizon) {
    const jobs = [];
    for (const task of tasks) {
        for (let k = 0; k * task.period < horizon; k++) {
            const release = k * task.period;
            jobs.push({
                id: `${task.id}.${k + 1}`,
                arrival: release,
                burst: task.wcet,
                prio: 1,
                deadline: release + task.period,
                period: task.period
            });
        }
    }
    return jobs.sort((a, b) => a.arrival - b.arrival || a.id.localeCompare(b.id));
}
/** Utilization of a task set: the fraction of the CPU it demands. */
export const utilization = (tasks) => tasks.reduce((u, t) => u + t.wcet / t.period, 0);
/** Liu & Layland's sufficient bound for rate-monotonic: n(2^(1/n) − 1). */
export const rmsBound = (n) => n * (Math.pow(2, 1 / n) - 1);
/** U = 0.958. Above the RMS bound, and genuinely unschedulable by RMS. */
export const RT_TIGHT = [
    { id: 'T1', period: 4, wcet: 1 },
    { id: 'T2', period: 6, wcet: 2 },
    { id: 'T3', period: 8, wcet: 3 }
];
/** U = 0.875. Also above the RMS bound, yet RMS meets every deadline. */
export const RT_SAFE = [
    { id: 'T1', period: 5, wcet: 1 },
    { id: 'T2', period: 8, wcet: 3 },
    { id: 'T3', period: 10, wcet: 3 }
];
/** U = 1.0 exactly — the CPU is fully committed and nothing may slip. */
export const RT_FULL = [
    { id: 'T1', period: 4, wcet: 2 },
    { id: 'T2', period: 6, wcet: 2 },
    { id: 'T3', period: 12, wcet: 2 }
];
/* ---------- named process sets ---------- */
/** Kept separate from lessons so several lessons can share one. */
export const WORKLOADS = {
    /** One long job arrives first and blocks three short ones — the convoy effect. */
    convoy: [
        { id: 'P1', arrival: 0, burst: 10, prio: 2 },
        { id: 'P2', arrival: 1, burst: 3, prio: 1 },
        { id: 'P3', arrival: 2, burst: 2, prio: 1 },
        { id: 'P4', arrival: 3, burst: 4, prio: 3 }
    ],
    /** Short jobs keep arriving, so shortest-first never gets back to P1. */
    starve: [
        { id: 'P1', arrival: 0, burst: 14, prio: 3 },
        { id: 'P2', arrival: 2, burst: 2, prio: 1 },
        { id: 'P3', arrival: 4, burst: 2, prio: 1 },
        { id: 'P4', arrival: 6, burst: 2, prio: 1 },
        { id: 'P5', arrival: 8, burst: 2, prio: 1 },
        { id: 'P6', arrival: 10, burst: 2, prio: 1 },
        { id: 'P7', arrival: 12, burst: 2, prio: 1 }
    ],
    /** A low-priority batch job drowning under a stream of urgent work. */
    priorityStarve: [
        { id: 'BATCH', arrival: 0, burst: 10, prio: 5 },
        { id: 'UI-1', arrival: 1, burst: 2, prio: 1 },
        { id: 'UI-2', arrival: 4, burst: 2, prio: 1 },
        { id: 'UI-3', arrival: 7, burst: 2, prio: 1 },
        { id: 'UI-4', arrival: 10, burst: 2, prio: 1 },
        { id: 'UI-5', arrival: 13, burst: 2, prio: 1 },
        { id: 'UI-6', arrival: 16, burst: 2, prio: 1 },
        { id: 'UI-7', arrival: 19, burst: 2, prio: 1 },
        { id: 'UI-8', arrival: 22, burst: 2, prio: 1 },
        { id: 'UI-9', arrival: 25, burst: 2, prio: 1 }
    ],
    /** Four identical jobs — the control case where policy barely matters. */
    balanced: [
        { id: 'P1', arrival: 0, burst: 4, prio: 1 },
        { id: 'P2', arrival: 1, burst: 4, prio: 2 },
        { id: 'P3', arrival: 2, burst: 4, prio: 1 },
        { id: 'P4', arrival: 3, burst: 4, prio: 3 }
    ],
    /** Mixed sizes and a late arrival — a reasonable sandbox default. */
    bursty: [
        { id: 'P1', arrival: 0, burst: 2, prio: 2 },
        { id: 'P2', arrival: 0, burst: 8, prio: 3 },
        { id: 'P3', arrival: 0, burst: 3, prio: 1 },
        { id: 'P4', arrival: 5, burst: 1, prio: 1 },
        { id: 'P5', arrival: 6, burst: 6, prio: 2 }
    ],
    /** One CPU hog plus short interactive jobs — the case MLFQ exists for. */
    mlfqMix: [
        { id: 'HOG', arrival: 0, burst: 20, prio: 1 },
        { id: 'IA-1', arrival: 3, burst: 2, prio: 1 },
        { id: 'IA-2', arrival: 8, burst: 2, prio: 1 },
        { id: 'IA-3', arrival: 13, burst: 2, prio: 1 },
        { id: 'IA-4', arrival: 18, burst: 2, prio: 1 },
        { id: 'IA-5', arrival: 23, burst: 2, prio: 1 }
    ],
    /** Periodic real-time sets, pre-expanded into jobs with absolute deadlines. */
    rtTight: expandPeriodic(RT_TIGHT, 24),
    rtSafe: expandPeriodic(RT_SAFE, 40),
    rtFull: expandPeriodic(RT_FULL, 12)
};
