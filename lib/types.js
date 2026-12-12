/* The contracts every engine, renderer and lesson speaks.
   Keeping these in one place is what lets the shell stay generic: it never
   knows whether it is showing a scheduler or a page table. */
/** Clamp the playhead to a real frame index.
 *  A clock can briefly outlive the sim it was measuring — during a hot reload,
 *  or on the render between a config change and the effect that resets the
 *  clock — so every frame lookup goes through here. `|| 0` absorbs NaN. */
export function frameIndex(tick, frameCount) {
    return Math.max(0, Math.min(Math.floor(tick) || 0, frameCount - 1));
}
