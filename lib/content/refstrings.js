/** Page reference strings. These specific sequences are the textbook ones —
 *  their fault counts are the numbers every OS course quotes. */
export const REF_STRINGS = {
    /** Silberschatz's standard example. 3 frames: FIFO 15, LRU 12, OPT 9. */
    classic: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1],
    /** Belady 1969. Under FIFO this takes 9 faults with 3 frames and 10 with 4. */
    belady: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
    /** Tight loop over 4 pages — the thrashing case when frames < working set. */
    loop: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4],
    /** Strong locality: a hot page revisited constantly. LRU shines, FIFO does not. */
    locality: [1, 2, 1, 3, 1, 4, 1, 5, 1, 2, 1, 3, 1, 4, 1, 5]
};
