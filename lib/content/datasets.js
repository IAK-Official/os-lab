/** Named inputs for the storage and memory engines, kept out of the lessons so
 *  several lessons (and the sandboxes) can share them. */
/** The request string every textbook uses, with the head starting at 53. */
export const DISK_REQUESTS = {
    classic: [98, 183, 37, 122, 14, 124, 65, 67],
    clustered: [60, 62, 58, 64, 190, 12, 61, 63],
    sweep: [10, 40, 70, 100, 130, 160, 190, 25]
};
/** Virtual addresses, 64-byte pages: page = addr >> 6. */
export const ACCESS_PATTERNS = {
    /** tight loop over two pages — the case a TLB is built for */
    loop: [0, 8, 16, 64, 72, 0, 8, 64, 16, 72, 0, 64],
    /** walking a large array: a new page every time, so the TLB never helps */
    stream: [0, 64, 128, 192, 256, 320, 384, 448, 512, 576],
    /** mostly one hot page with occasional excursions */
    locality: [0, 8, 16, 24, 128, 0, 8, 32, 192, 0, 16, 8]
};
/** page -> frame. Page 9 is deliberately absent, to produce a page fault. */
export const PAGE_TABLE = {
    0: 5, 1: 9, 2: 1, 3: 12, 4: 3, 5: 7, 6: 2, 7: 11, 8: 6, 10: 4
};
const KB = 1024, MB = KB * 1024;
/** Byte offsets that land in each level of the inode index. */
export const FILE_OFFSETS = {
    walk: [0, 40 * KB, 60 * KB, 200 * KB, 5 * MB, 60 * MB],
    small: [0, 4 * KB, 8 * KB, 20 * KB, 44 * KB],
    deep: [0, 100 * KB, 10 * MB, 200 * MB, 900 * MB]
};
