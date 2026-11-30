// Reading in the lounge chair: click it and the room settles down to read. The camera comes in on the
// chair (RoomScene), the floor lamp warms up while the rest of the room dims (RoomLights), the music
// drops to a murmur (MusicToggle, padPlayer) and a book off the side table opens (ReadingBook).

import { BOOKS } from './bookStack';

/** The lounge chair's parts in the model. */
export const isReadingChair = (name: string) => /^Lounge_/.test(name);

/** How much of its usual loudness the music keeps while reading. */
export const MURMUR = 0.2;
/** How long the music takes to drop or come back up, in seconds. */
export const MURMUR_SECONDS = 1.6;

let reading = false;
const listeners = new Set<() => void>();

export const isReading = () => reading;

export function setReading(on: boolean) {
    if (on === reading) return;
    reading = on;
    listeners.forEach((l) => l());
}

export function subscribeReading(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/** Every passage in the stack, book by book: what's turned through in the chair. */
export const PAGES = BOOKS.flatMap((book) => book.passages.map((passage) => ({ book, passage })));

/** A page to open on: any but the `last` one read. */
export function pickPage(last: number | null, random: () => number = Math.random) {
    if (last === null) return Math.floor(random() * PAGES.length);
    return (last + 1 + Math.floor(random() * (PAGES.length - 1))) % PAGES.length;
}

/** The page `by` pages on, going round at either end. */
export const turnPage = (page: number, by: number) => (((page + by) % PAGES.length) + PAGES.length) % PAGES.length;
