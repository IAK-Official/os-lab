import { useCallback, useRef, useState } from 'react';
import { useAnimationFrame } from './useAnimationFrame.js';
export const TICKS_PER_SEC = 1.7;
export const SPEEDS = [0.5, 1, 2, 4];
/** The playhead. Time lives in a ref so the canvas can read it at 60fps without
 *  re-rendering React; only the integer tick is state, so the tiles and clock
 *  update a couple of times a second instead of sixty. */
export function useSimClock(duration) {
    const timeRef = useRef(0);
    const [tick, setTick] = useState(0);
    const [playing, setPlaying] = useState(true);
    const [speed, setSpeed] = useState(1);
    const playingRef = useRef(true);
    const speedRef = useRef(1);
    playingRef.current = playing;
    speedRef.current = speed;
    useAnimationFrame(dt => {
        if (playingRef.current) {
            timeRef.current += dt * TICKS_PER_SEC * speedRef.current;
            if (timeRef.current >= duration) {
                timeRef.current = duration;
                setPlaying(false);
            }
        }
        const t = Math.floor(timeRef.current);
        setTick(prev => (prev === t ? prev : t));
    });
    const seek = useCallback((t) => {
        timeRef.current = Math.max(0, Math.min(duration, t));
        setTick(Math.floor(timeRef.current));
    }, [duration]);
    const reset = useCallback(() => { seek(0); setPlaying(true); }, [seek]);
    const toggle = useCallback(() => {
        if (timeRef.current >= duration) {
            seek(0);
            setPlaying(true);
            return;
        }
        setPlaying(p => !p);
    }, [duration, seek]);
    const cycleSpeed = useCallback(() => {
        setSpeed(s => SPEEDS[(SPEEDS.indexOf(s) + 1) % SPEEDS.length]);
    }, []);
    return { timeRef, tick, playing, speed, setPlaying, seek, reset, toggle, cycleSpeed };
}
