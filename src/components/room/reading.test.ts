import { describe, expect, it } from 'vitest';
import { BOOKS } from './bookStack';
import { PAGES, isReadingChair, pickPage, setReading, subscribeReading, turnPage } from './reading';

describe('the pages', () => {
    it('take in every book', () => {
        for (const book of BOOKS) expect(PAGES.some((p) => p.book === book)).toBe(true);
    });

    it('open on any page but the last one read', () => {
        for (let last = 0; last < PAGES.length; last++) {
            const seen = new Set<number>();
            for (let r = 0; r < 1; r += 0.01) seen.add(pickPage(last, () => r));
            expect(seen.has(last)).toBe(false);
            expect(seen.size).toBe(PAGES.length - 1);
        }
        expect(pickPage(null, () => 0.999)).toBe(PAGES.length - 1);
    });

    it('go round at either end', () => {
        expect(turnPage(0, -1)).toBe(PAGES.length - 1);
        expect(turnPage(PAGES.length - 1, 1)).toBe(0);
    });
});

describe('the chair', () => {
    it('is the lounge chair, not the desk chair', () => {
        expect(isReadingChair('Lounge_leather_seat')).toBe(true);
        expect(isReadingChair('Chair_upholstered_seat')).toBe(false);
    });

    it('only says so when reading starts or stops', () => {
        let calls = 0;
        const stop = subscribeReading(() => calls++);
        setReading(true);
        setReading(true);
        setReading(false);
        stop();
        setReading(true);
        setReading(false);
        expect(calls).toBe(2);
    });
});
