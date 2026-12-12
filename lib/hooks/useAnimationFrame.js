import { useEffect, useRef } from 'react';
/** Runs `cb(dtSeconds)` every frame. The callback is held in a ref, so it can
 *  close over fresh values without restarting the loop. */
export function useAnimationFrame(cb, active = true) {
    const ref = useRef(cb);
    ref.current = cb;
    useEffect(() => {
        if (!active)
            return;
        let raf = 0;
        let last = performance.now();
        const step = (now) => {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            ref.current(dt);
            raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [active]);
}
