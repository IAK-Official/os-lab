import { fcfs } from './lessons/01-fcfs.js';
import { pageReplacement } from './lessons/02-page-replacement.js';
import { beladysAnomaly } from './lessons/03-beladys-anomaly.js';
import { priorityAging } from './lessons/04-priority-aging.js';
import { raceCondition } from './lessons/05-race-condition.js';
import { semaphores } from './lessons/06-semaphores.js';
import { deadlock } from './lessons/07-deadlock.js';
import { thrashing } from './lessons/08-thrashing.js';
import { mlfq } from './lessons/09-mlfq.js';
import { realTime } from './lessons/10-realtime.js';
import { translation } from './lessons/11-translation.js';
import { diskScheduling } from './lessons/12-disk.js';
import { inodes } from './lessons/13-inodes.js';
import { raid } from './lessons/14-raid.js';
/** Lessons that exist and can be opened. */
export const LESSONS = [
    fcfs, priorityAging, mlfq, realTime,
    raceCondition, semaphores, deadlock,
    translation, pageReplacement, beladysAnomaly, thrashing,
    diskScheduling, inodes, raid
];
export const byId = (id) => LESSONS.find(l => l.id === id);
/** The full course outline. Entries without an `id` are not built yet. */
export const CURRICULUM = [
    {
        label: '01 · Scheduling',
        entries: [
            { title: 'First Come, First Served', id: 'fcfs' },
            { title: 'Priority & Aging', id: 'priority-aging' },
            { title: 'Multilevel Feedback', id: 'mlfq' },
            { title: 'Real-Time Deadlines', id: 'real-time' }
        ]
    },
    {
        label: '02 · Concurrency',
        entries: [
            { title: 'The Race Condition', id: 'race-condition' },
            { title: 'Locks & Semaphores', id: 'semaphores' },
            { title: 'Deadlock', id: 'deadlock' }
        ]
    },
    {
        label: '03 · Memory',
        entries: [
            { title: 'Address Translation', id: 'address-translation' },
            { title: 'Page Replacement', id: 'page-replacement' },
            { title: "Bélády's Anomaly", id: 'beladys-anomaly' },
            { title: 'Thrashing', id: 'thrashing' }
        ]
    },
    {
        label: '04 · Storage',
        entries: [
            { title: 'Disk Scheduling', id: 'disk-scheduling' },
            { title: 'inodes & Indirect Blocks', id: 'inodes' },
            { title: 'RAID', id: 'raid' }
        ]
    }
];
