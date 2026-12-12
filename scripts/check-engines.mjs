/* Engine checks. Run with: npm run check:engines
   These assert metrics that were computed by hand from Gantt charts and
   reference-string tables, so a regression in an engine fails loudly. */
import { simulateScheduling } from '../lib/engines/scheduling.js';
import { simulatePaging } from '../lib/engines/paging.js';
import { simulateThreads, counterThreads, twoLockThreads } from '../lib/engines/threads.js';
import { simulateDisk } from '../lib/engines/disk.js';
import { simulateTranslation } from '../lib/engines/translation.js';
import { simulateInode } from '../lib/engines/inode.js';
import { simulateRaid } from '../lib/engines/raid.js';
import { DISK_REQUESTS, ACCESS_PATTERNS, PAGE_TABLE } from '../lib/content/datasets.js';
import { WORKLOADS, utilization, rmsBound, RT_TIGHT, RT_SAFE, RT_FULL } from '../lib/content/workloads.js';
import { REF_STRINGS } from '../lib/content/refstrings.js';
let failures = 0;
function eq(label, actual, expected) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) {
        failures++;
        console.log(`  FAIL ${label}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
    }
    else
        console.log(`  ok   ${label} = ${JSON.stringify(actual)}`);
}
const r2 = (n) => Math.round(n * 100) / 100;
console.log('\nEngine A — scheduling (convoy workload: P1 b10@0, P2 b3@1, P3 b2@2, P4 b4@3)');
{
    const fifo = simulateScheduling({ algo: 'fifo', cores: 1, quantum: 2, procs: WORKLOADS.convoy });
    eq('fifo avgWait', r2(fifo.summary.avgWait), 8);
    eq('fifo avgResp', r2(fifo.summary.avgResp), 8);
    eq('fifo makespan', fifo.summary.makespan, 19);
    eq('fifo switches', fifo.summary.switches, 4);
    eq('fifo util', Math.round(fifo.summary.util * 100), 100);
    const srtf = simulateScheduling({ algo: 'srtf', cores: 1, quantum: 2, procs: WORKLOADS.convoy });
    eq('srtf avgWait', r2(srtf.summary.avgWait), 3.5);
    eq('srtf makespan', srtf.summary.makespan, 19);
    const rr = simulateScheduling({ algo: 'rr', cores: 1, quantum: 2, procs: WORKLOADS.convoy });
    eq('rr avgResp', r2(rr.summary.avgResp), 2);
    eq('rr switches', rr.summary.switches, 9);
    const two = simulateScheduling({ algo: 'fifo', cores: 2, quantum: 2, procs: WORKLOADS.convoy });
    eq('fifo/2core makespan', two.summary.makespan, 10);
    eq('fifo/2core avgWait', r2(two.summary.avgWait), 1.25);
    eq('fifo/2core util', Math.round(two.summary.util * 100), 95);
    // priority without aging starves the low-priority job; aging must rescue it
    const noAge = simulateScheduling({ algo: 'prio', cores: 1, quantum: 2, procs: WORKLOADS.priorityStarve });
    const aged = simulateScheduling({ algo: 'prio', cores: 1, quantum: 2, aging: 2, procs: WORKLOADS.priorityStarve });
    const batchOf = (r) => r.procs.find(p => p.id === 'BATCH');
    console.log(`       BATCH finishes t=${batchOf(noAge).finished} without aging, t=${batchOf(aged).finished} with aging=2`);
    eq('aging lowers max wait', aged.summary.maxWait < noAge.summary.maxWait, true);
    eq('aging finishes the batch job sooner', batchOf(aged).finished < batchOf(noAge).finished, true);
    eq('aging costs the urgent jobs some response', aged.summary.avgResp >= noAge.summary.avgResp, true);
}
console.log('\nLesson 02 — priority & aging (numbers quoted in the narration)');
{
    const W = WORKLOADS.priorityStarve;
    const run = (algo, aging) => simulateScheduling({ algo, cores: 1, quantum: 2, aging, procs: W });
    const batch = (r) => r.procs.find(p => p.id === 'BATCH');
    const uiResp = (r) => {
        const ui = r.procs.filter(p => p.id !== 'BATCH');
        return r2(ui.reduce((s, p) => s + (p.response ?? 0), 0) / ui.length);
    };
    const fifo = run('fifo', 0);
    eq('fifo: BATCH finishes', batch(fifo).finished, 10);
    eq('fifo: UI avg response', uiResp(fifo), 5);
    const prio = run('prio', 0);
    eq('prio: UI avg response', uiResp(prio), 0);
    eq('prio: BATCH finishes', batch(prio).finished, 28);
    eq('prio: BATCH wait', batch(prio).wait, 18);
    eq('prio: switches', prio.summary.switches, 19);
    // BATCH gets exactly one tick between each UI job
    const slices = prio.gantt[0].filter(g => prio.procs[g.pi].id === 'BATCH');
    eq('prio: BATCH gets single-tick slices', slices.every(g => g.end - g.start === 1), true);
    const aged2 = run('prio', 2);
    eq('aging 2: BATCH finishes', batch(aged2).finished, 20);
    eq('aging 2: BATCH wait', batch(aged2).wait, 10);
    eq('aging 2: UI avg response', uiResp(aged2), 1.33);
    eq('aging 2: switches', aged2.summary.switches, 15);
    // too slow to matter: identical to aging off
    const aged6 = run('prio', 6);
    eq('aging 6 is indistinguishable from none', batch(aged6).finished === batch(prio).finished
        && uiResp(aged6) === uiResp(prio), true);
}
console.log('\nEngine B — paging');
{
    // Belady 1969, the canonical string
    const b3 = simulatePaging({ policy: 'fifo', frames: 3, refs: REF_STRINGS.belady });
    const b4 = simulatePaging({ policy: 'fifo', frames: 4, refs: REF_STRINGS.belady });
    eq('belady fifo 3 frames faults', b3.summary.faults, 9);
    eq('belady fifo 4 frames faults', b4.summary.faults, 10);
    eq('belady anomaly holds', b4.summary.faults > b3.summary.faults, true);
    const l3 = simulatePaging({ policy: 'lru', frames: 3, refs: REF_STRINGS.belady });
    const l4 = simulatePaging({ policy: 'lru', frames: 4, refs: REF_STRINGS.belady });
    eq('lru never worsens with more frames', l4.summary.faults <= l3.summary.faults, true);
    // OPT is the lower bound: no policy may beat it on the same input
    const classic = REF_STRINGS.classic;
    const opt = simulatePaging({ policy: 'opt', frames: 3, refs: classic });
    for (const p of ['fifo', 'lru', 'clock']) {
        const s = simulatePaging({ policy: p, frames: 3, refs: classic });
        eq(`opt <= ${p}`, opt.summary.faults <= s.summary.faults, true);
    }
    eq('classic opt faults', opt.summary.faults, 9);
    eq('classic lru faults', simulatePaging({ policy: 'lru', frames: 3, refs: classic }).summary.faults, 12);
    eq('classic fifo faults', simulatePaging({ policy: 'fifo', frames: 3, refs: classic }).summary.faults, 15);
    // cold start: the first N distinct pages are always compulsory misses
    const cold = simulatePaging({ policy: 'lru', frames: 4, refs: [1, 2, 3, 4, 1, 2, 3, 4] });
    eq('compulsory misses only', cold.summary.faults, 4);
    // frame count never exceeds capacity, and a hit never evicts
    const audit = simulatePaging({ policy: 'clock', frames: 3, refs: classic });
    const bad = audit.frames.some(f => {
        const t = f.tracks[0];
        const resident = t.slots.filter(s => s !== null);
        return resident.length > 3 || (t.hit === true && t.evicted !== null);
    });
    eq('overfill or evict-on-hit ever happens', bad, false);
}
console.log('\nEngine D — threads (numbers quoted in lesson 05)');
{
    const run = (threads, quantum, schedule, guard = false) => simulateThreads({
        threads: counterThreads(threads, guard ? 'mutex' : undefined),
        shared: { counter: 0 }, quantum, schedule
    });
    eq('2 threads sequential', run(2, 3, 'sequential').summary.value, 2);
    eq('2 threads, quantum 3', run(2, 3, 'roundRobin').summary.value, 2);
    eq('2 threads, quantum 1 loses an update', run(2, 1, 'roundRobin').summary.value, 1);
    eq('4 threads, quantum 1 loses three', run(4, 1, 'roundRobin').summary.lost, 3);
    eq('4 threads unguarded instruction count', run(4, 1, 'roundRobin').duration, 12);
    // the lesson claims quantum 1 and 2 break it while 3+ do not
    const byQuantum = [1, 2, 3, 4, 5].map(q => run(2, q, 'roundRobin').summary.value);
    eq('quantum sweep 1..5 for two threads', byQuantum, [1, 1, 2, 2, 2]);
    // a mutex must hold for every schedule, thread count and quantum
    let allSafe = true;
    for (const threads of [2, 3, 4]) {
        for (const quantum of [1, 2, 3, 4, 5]) {
            for (const schedule of ['roundRobin', 'sequential']) {
                const r = run(threads, quantum, schedule, true);
                if (r.summary.value !== threads || r.summary.lost !== 0 || r.deadlocked)
                    allSafe = false;
            }
        }
    }
    eq('mutex is correct across 30 configurations', allSafe, true);
    const guarded = run(4, 1, 'roundRobin', true);
    eq('4 threads guarded instruction count', guarded.duration, 20);
    // the lock serialises: no thread starts before the previous one unlocks
    const order = guarded.trace.map(t => t.thread);
    eq('mutex removes interleaving entirely', order.join(''), '00000111112222233333');
}
console.log('\nLesson 06 — semaphores: the permit count is the invariant');
{
    const pool = (threads, permits) => simulateThreads({
        threads: counterThreads(threads, 'sem'), shared: { counter: 0 },
        semaphores: { sem: permits }, quantum: 1, schedule: 'roundRobin'
    });
    eq('4 threads, 1 permit is correct', pool(4, 1).summary.value, 4);
    eq('4 threads, 2 permits loses two', pool(4, 2).summary.lost, 2);
    eq('4 threads, 4 permits loses three', pool(4, 4).summary.lost, 3);
    const unguarded = simulateThreads({
        threads: counterThreads(4), shared: { counter: 0 }, quantum: 1, schedule: 'roundRobin'
    });
    // the whole point of the lesson: all of the cost, none of the protection
    eq('4 permits matches no lock at all', pool(4, 4).summary.value, unguarded.summary.value);
    eq('...while costing 8 more instructions', pool(4, 4).duration - unguarded.duration, 8);
    // a mutex must not care how often the scheduler switches
    const anyQuantum = [1, 2, 3, 4, 5].every(q => simulateThreads({
        threads: counterThreads(4, 'sem'), shared: { counter: 0 },
        semaphores: { sem: 1 }, quantum: q, schedule: 'roundRobin'
    }).summary.value === 4);
    eq('one permit holds at every quantum', anyQuantum, true);
}
console.log('\nLesson 07 — deadlock needs the order AND the interleaving');
{
    const two = (sameOrder, quantum) => simulateThreads({
        threads: twoLockThreads(sameOrder), shared: { counter: 0 },
        semaphores: { A: 1, B: 1 }, quantum, schedule: 'roundRobin'
    });
    const opposite = two(false, 1);
    eq('opposite order, quantum 1 deadlocks', opposite.deadlocked, true);
    eq('...after only two instructions', opposite.duration, 2);
    eq('...with nothing completed', opposite.summary.completed, 0);
    // deadlock hides at every other quantum, which is why it ships
    eq('opposite order survives quantum 2..5', [2, 3, 4, 5].map(q => two(false, q).deadlocked), [false, false, false, false]);
    // ordering removes a precondition rather than reducing the odds
    eq('same order never deadlocks, any quantum', [1, 2, 3, 4, 5].every(q => !two(true, q).deadlocked && two(true, q).summary.value === 2), true);
}
console.log('\nLesson 08 — thrashing is a cliff, not a slope');
{
    const loop = (frames, policy = 'lru') => simulatePaging({ policy, frames, refs: REF_STRINGS.loop });
    eq('working set of 4 fits in 4 frames', loop(4).summary.faults, 4);
    eq('one frame short faults on every reference', loop(3).summary.faults, 12);
    eq('...for a hit ratio of exactly zero', loop(3).summary.ratio, 0);
    eq('the step: faults at 2..6 frames', [2, 3, 4, 5, 6].map(f => loop(f).summary.faults), [12, 12, 4, 4, 4]);
    // every *implementable* policy fails identically below the working set
    eq('lru, fifo and clock all fail the same way', ['lru', 'fifo', 'clock'].map(p => loop(3, p).summary.faults), [12, 12, 12]);
    // optimal does help — but it is unimplementable and still faults on half the run
    eq('optimal halves it to 6', loop(3, 'opt').summary.faults, 6);
    eq('...and is still far worse than having the frame', loop(3, 'opt').summary.faults > loop(4).summary.faults, true);
}
console.log('\nLesson 09 — multilevel feedback');
{
    const run = (algo, boost = 0, levels = 3) => simulateScheduling({ algo, cores: 1, quantum: 2, levels, boost, procs: WORKLOADS.mlfqMix });
    const iaResp = (r) => {
        const ia = r.procs.filter(p => p.id.startsWith('IA'));
        return r2(ia.reduce((s, p) => s + (p.response ?? 0), 0) / ia.length);
    };
    const iaTurn = (r) => {
        const ia = r.procs.filter(p => p.id.startsWith('IA'));
        return r2(ia.reduce((s, p) => s + (p.turnaround ?? 0), 0) / ia.length);
    };
    eq('fifo: interactive wait 11 ticks to start', iaResp(run('fifo')), 11);
    eq('round robin gets it to 0.60', iaResp(run('rr')), 0.6);
    eq('mlfq reaches 0 response', iaResp(run('mlfq')), 0);
    eq('...and interactive turnaround equals the burst', iaTurn(run('mlfq')), 2);
    // the hog must sink to the bottom queue, and a boost must lift it back
    const noBoost = run('mlfq');
    const hogLevels = noBoost.frames.map(f => f.levels[0]);
    eq('hog sinks to the lowest queue', Math.max(...hogLevels), 2);
    const boosted = run('mlfq', 10);
    eq('a boost returns it to the top queue', boosted.frames.some((f, i) => i > 10 && f.levels[0] === 0), true);
    // one queue is just round robin
    eq('one queue degenerates to round robin', iaResp(run('mlfq', 0, 1)), iaResp(run('rr')));
}
console.log('\nLesson 10 — real-time deadlines');
{
    const run = (algo, work, cores = 1) => simulateScheduling({ algo, cores, quantum: 1, procs: WORKLOADS[work] });
    eq('utilizations', [RT_TIGHT, RT_SAFE, RT_FULL].map(t => r2(utilization(t))), [0.96, 0.88, 1]);
    eq('rms bound for three tasks', Math.round(rmsBound(3) * 1000) / 1000, 0.78);
    eq('rms misses one deadline on the tight set', run('rms', 'rtTight').summary.misses, 1);
    eq('edf misses none', run('edf', 'rtTight').summary.misses, 0);
    // the victim named in the lesson
    const victim = run('rms', 'rtTight').procs.find(p => p.id === 'T3.1');
    eq('T3.1 is due at 8', victim.deadline, 8);
    eq('...and rms finishes it at 10', victim.finished, 10);
    const edfVictim = run('edf', 'rtTight').procs.find(p => p.id === 'T3.1');
    eq('...while edf finishes it at 6', edfVictim.finished, 6);
    // above the bound is unproven, not doomed
    eq('rms copes at U=0.88 despite exceeding its bound', run('rms', 'rtSafe').summary.misses, 0);
    // edf is optimal: it holds even at exactly 100% utilization
    eq('edf holds at U=1.0', run('edf', 'rtFull').summary.misses, 0);
    // a second core is the honest fix
    eq('two cores clear the tight set under both', [run('rms', 'rtTight', 2).summary.misses, run('edf', 'rtTight', 2).summary.misses], [0, 0]);
}
console.log('\nLesson 11 — address translation');
{
    const base = { offsetBits: 6, addressBits: 12, pageTable: PAGE_TABLE, memoryTime: 100, tlbTime: 1 };
    const run = (tlbEntries, pattern) => simulateTranslation({ ...base, tlbEntries, accesses: ACCESS_PATTERNS[pattern] });
    // the split is the whole lesson: page = addr >> 6, offset = addr & 63
    const f = run(4, 'loop').frames[1];
    eq('virtual 0 is page 0 offset 0', [f.page, f.offset], [0, 0]);
    eq('...which maps to frame 5', f.frame, 5);
    eq('...giving physical 320', f.paddr, 320);
    const g = run(4, 'loop').frames[2];
    eq('virtual 8 keeps its offset', [g.page, g.offset, g.paddr], [0, 8, 328]);
    eq('no TLB costs two memory references', r2(run(0, 'loop').summary.eat), 200);
    eq('a 4-entry TLB on a loop hits 83%', Math.round(run(4, 'loop').summary.ratio * 100), 83);
    eq('...for 117.7ns', r2(run(4, 'loop').summary.eat), 117.67);
    eq('a streaming scan never hits', run(4, 'stream').summary.tlbHits, 0);
    eq('...and ends up slower than no TLB', run(4, 'stream').summary.eat > run(0, 'stream').summary.eat, true);
    eq('page 9 is not resident, so it faults', run(4, 'stream').summary.faults, 1);
}
console.log('\nLesson 12 — disk scheduling (textbook totals, head at 53)');
{
    const run = (algo) => simulateDisk({ algo, start: 53, cylinders: 200, up: true, requests: DISK_REQUESTS.classic });
    eq('fcfs', run('fcfs').summary.movement, 640);
    eq('sstf', run('sstf').summary.movement, 236);
    eq('scan', run('scan').summary.movement, 331);
    eq('cscan', run('cscan').summary.movement, 382);
    eq('look', run('look').summary.movement, 299);
    eq('clook', run('clook').summary.movement, 322);
    eq('look beats scan by skipping the empty end', run('scan').summary.movement - run('look').summary.movement, 32);
    // whatever the order, every request must be served exactly once
    const served = run('clook').order.slice().sort((a, b) => a - b);
    eq('every request served exactly once', served, DISK_REQUESTS.classic.slice().sort((a, b) => a - b));
}
console.log('\nLesson 13 — inodes');
{
    const run = (blockSize, pointerSize = 4) => simulateInode({ blockSize, pointerSize, direct: 12, offsets: [0, 100 * 1024, 5 * 1024 * 1024] });
    const GB = 1024 ** 3;
    eq('4KB blocks give 1024 pointers each', run(4096).pointersPerBlock, 1024);
    eq('...and a max file just over 4TB', Math.round(run(4096).maxFileSize / GB), 4100);
    eq('1KB blocks collapse it to ~16GB', Math.round(run(1024).maxFileSize / GB), 16);
    eq('8-byte pointers halve the fan-out', run(4096, 8).pointersPerBlock, 512);
    const walk = run(4096).frames.slice(1);
    eq('max file size is reported in GB', Math.round(run(4096).summary.maxFileSizeGB), 4100);
    eq('offset 0 is direct and costs one read', [walk[0].level, walk[0].reads], ['direct', 1]);
    eq('100KB needs single indirection', [walk[1].level, walk[1].reads], ['single', 2]);
    eq('5MB needs double', [walk[2].level, walk[2].reads], ['double', 3]);
}
console.log('\nLesson 14 — RAID');
{
    const run = (level, disks = 4, failDisk = -1) => simulateRaid({ level, disks, blocks: 8, failDisk });
    eq('raid 0 usable capacity', run('0').usablePct, 100);
    eq('raid 5 usable capacity', run('5').usablePct, 75);
    eq('raid 6 usable capacity', run('6').usablePct, 50);
    eq('raid 1 usable capacity', run('1').usablePct, 25);
    eq('tolerated failures by level', ['0', '1', '5', '6'].map(l => run(l).tolerates), [0, 3, 1, 2]);
    eq('write cost by level', ['0', '1', '5', '6'].map(l => run(l).writeCost), [1, 4, 4, 6]);
    // only RAID 0 actually loses data when a disk dies
    eq('raid 0 loses blocks on failure', run('0', 4, 1).lost > 0, true);
    eq('the others lose nothing', ['1', '5', '6'].map(l => run(l, 4, 1).lost), [0, 0, 0]);
    // parity must rotate, or one disk becomes the write bottleneck
    const grid = run('5').frames[run('5').frames.length - 1].grid;
    const parityDisks = new Set(grid.map(row => row.findIndex(c => c.kind === 'parity')));
    eq('raid 5 rotates parity across disks', parityDisks.size > 1, true);
    // wider arrays make parity cheaper, mirroring never improves
    eq('raid 5 capacity improves with width', [3, 4, 5, 6].map(d => Math.round(run('5', d).usablePct)), [67, 75, 80, 83]);
}
console.log(failures ? `\n${failures} FAILED\n` : '\nAll engine checks passed.\n');
if (failures)
    process.exit(1);
