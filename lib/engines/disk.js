export const DISK_LABEL = {
    fcfs: 'FCFS', sstf: 'SSTF', scan: 'SCAN (elevator)',
    cscan: 'C-SCAN', look: 'LOOK', clook: 'C-LOOK'
};
export function simulateDisk(config) {
    const max = config.cylinders - 1;
    let head = config.start;
    let up = config.up;
    let pending = [...config.requests];
    const order = [];
    const path = [head];
    let movement = 0;
    const frames = [];
    const metrics = () => ({
        movement,
        served: order.length,
        total: config.requests.length,
        avgSeek: order.length ? movement / order.length : 0
    });
    const snap = (served) => ({
        t: frames.length, head, served,
        pending: [...pending], path: [...path], movement,
        metrics: metrics()
    });
    frames.push(snap(null));
    /** Move the head and bill the distance. */
    const travel = (to) => {
        movement += Math.abs(to - head);
        head = to;
        path.push(to);
    };
    while (pending.length) {
        let next;
        if (config.algo === 'fcfs') {
            next = pending[0];
        }
        else if (config.algo === 'sstf') {
            next = pending.reduce((best, c) => Math.abs(c - head) < Math.abs(best - head) ? c : best, pending[0]);
        }
        else {
            // the SCAN family: serve everything ahead in the current direction first
            const ahead = pending.filter(c => (up ? c >= head : c <= head))
                .sort((a, b) => (up ? a - b : b - a));
            if (ahead.length) {
                next = ahead[0];
            }
            else {
                // nothing ahead — SCAN and C-SCAN walk to the physical end first,
                // LOOK and C-LOOK turn around where the last request was
                if (config.algo === 'scan' || config.algo === 'cscan')
                    travel(up ? max : 0);
                if (config.algo === 'cscan' || config.algo === 'clook') {
                    // circular: jump back to the far end and keep sweeping the same way
                    const jump = config.algo === 'cscan'
                        ? (up ? 0 : max)
                        : (up ? Math.min(...pending) : Math.max(...pending));
                    travel(jump);
                }
                else {
                    up = !up;
                }
                const after = pending.filter(c => (up ? c >= head : c <= head))
                    .sort((a, b) => (up ? a - b : b - a));
                next = after.length ? after[0] : pending[0];
            }
        }
        travel(next);
        order.push(next);
        pending = pending.filter((c, i) => !(c === next && pending.indexOf(next) === i));
        frames.push(snap(next));
    }
    return {
        frames,
        duration: frames.length - 1,
        config,
        order,
        path,
        summary: { ...metrics() }
    };
}
