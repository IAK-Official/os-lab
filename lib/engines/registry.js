import { simulateDisk, DISK_LABEL } from './disk.js';
import { simulateTranslation } from './translation.js';
import { simulateInode } from './inode.js';
import { simulateRaid, RAID_LABEL } from './raid.js';
import { DISK_REQUESTS, ACCESS_PATTERNS, PAGE_TABLE, FILE_OFFSETS } from '../content/datasets.js';
import { drawDiskStage, DISK_W, DISK_H } from '../render/diskStage.js';
import { drawDiskChart, DISKCHART_W, DISKCHART_H } from '../render/diskChart.js';
import { drawTranslationStage, TRANS_W, TRANS_H } from '../render/translationStage.js';
import { drawTlbChart, TLBCHART_W, TLBCHART_H } from '../render/tlbChart.js';
import { drawInodeStage, INODE_W, INODE_H } from '../render/inodeStage.js';
import { drawRaidStage, RAID_W, raidHeight } from '../render/raidStage.js';
/** Overlay a partial config on a complete one.
 *
 *  Object spread would do this in one line, except that `Partial<>` of an
 *  index-signature type admits `undefined`, and spreading an explicit
 *  `undefined` *overwrites* the default rather than falling through to it.
 *  Skipping undefined keys keeps the merged config complete, which is both
 *  what the type says and what the lessons assume. */
export function mergeCfg(base, patch) {
    const out = { ...base };
    for (const [key, value] of Object.entries(patch)) {
        if (value !== undefined)
            out[key] = value;
    }
    return out;
}
const asRenderer = (r) => r;
const num = (cfg, k, d) => (typeof cfg[k] === 'number' ? cfg[k] : d);
const str = (cfg, k, d) => (typeof cfg[k] === 'string' ? cfg[k] : d);
export const ENGINES = {
    disk: {
        run: cfg => simulateDisk({
            algo: str(cfg, 'algo', 'fcfs'),
            start: num(cfg, 'start', 53),
            cylinders: num(cfg, 'cylinders', 200),
            up: num(cfg, 'up', 1) === 1,
            requests: DISK_REQUESTS[str(cfg, 'requests', 'classic')]
        }),
        stage: {
            draw: asRenderer(drawDiskStage), w: DISK_W, h: () => DISK_H,
            label: 'Disk arm', aria: 'Disk platter showing pending requests and the arm position'
        },
        chart: {
            draw: asRenderer(drawDiskChart), w: DISKCHART_W, h: () => DISKCHART_H,
            label: 'Head movement — cylinder across, time down',
            aria: 'Line chart of the disk head path over time'
        },
        unit: 'req',
        headline: sim => `${DISK_LABEL[sim.config.algo]} · ${sim.summary.movement} cylinders`
    },
    translation: {
        run: cfg => simulateTranslation({
            offsetBits: num(cfg, 'offsetBits', 6),
            addressBits: num(cfg, 'addressBits', 12),
            tlbEntries: num(cfg, 'tlbEntries', 4),
            pageTable: PAGE_TABLE,
            accesses: ACCESS_PATTERNS[str(cfg, 'accesses', 'loop')],
            memoryTime: num(cfg, 'memoryTime', 100),
            tlbTime: num(cfg, 'tlbTime', 1)
        }),
        stage: {
            draw: asRenderer(drawTranslationStage), w: TRANS_W, h: () => TRANS_H,
            label: 'Address translation', aria: 'A virtual address being split and translated to a physical address'
        },
        chart: {
            draw: asRenderer(drawTlbChart), w: TLBCHART_W, h: () => TLBCHART_H,
            label: 'Every access — hit, miss or fault',
            aria: 'Strip showing the outcome of each memory access'
        },
        unit: 'access',
        headline: (sim, cfg) => {
            const t = sim;
            return `${t.config.tlbEntries ? `${t.config.tlbEntries}-entry TLB` : 'no TLB'} · ` +
                `${Math.pow(2, num(cfg, 'offsetBits', 6))}-byte pages · ` +
                `${Math.round(sim.summary.ratio * 100)}% hit ratio`;
        }
    },
    inode: {
        run: cfg => simulateInode({
            blockSize: num(cfg, 'blockSize', 4096),
            pointerSize: num(cfg, 'pointerSize', 4),
            direct: num(cfg, 'direct', 12),
            offsets: FILE_OFFSETS[str(cfg, 'offsets', 'walk')]
        }),
        stage: {
            draw: asRenderer(drawInodeStage), w: INODE_W, h: () => INODE_H,
            label: 'inode', aria: 'An inode with direct and indirect block pointers'
        },
        unit: 'offset',
        headline: sim => {
            const r = sim;
            return `${r.config.blockSize}-byte blocks · ${r.pointersPerBlock} pointers per block · ` +
                `max file ${(r.maxFileSize / (1024 ** 3)).toFixed(2)} GB`;
        }
    },
    raid: {
        run: cfg => simulateRaid({
            level: str(cfg, 'level', '5'),
            disks: num(cfg, 'disks', 4),
            blocks: num(cfg, 'blocks', 8),
            failDisk: num(cfg, 'failDisk', -1)
        }),
        stage: {
            draw: asRenderer(drawRaidStage), w: RAID_W,
            h: sim => raidHeight(sim.frames[0].grid.length),
            label: 'Disk array', aria: 'Grid of disks and stripes showing data and parity blocks'
        },
        unit: 'step',
        headline: sim => {
            const r = sim;
            return `${RAID_LABEL[r.config.level]} · ${r.config.disks} disks · ` +
                `${r.usablePct.toFixed(0)}% usable · survives ${r.tolerates}`;
        }
    }
};
