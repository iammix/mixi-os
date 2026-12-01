import { describe, expect, it } from 'vitest';
import { getSignal, needleAngle, setSignal } from './ampSignal';

describe('amplifier', () => {
    it('is silent when nothing is playing', () => {
        setSignal(0, 1, 1);
        expect(getSignal()).toMatchObject({ left: 0, right: 0 });
    });

    it('never goes past full on either channel', () => {
        setSignal(1, 5, 5);
        expect(getSignal()).toMatchObject({ left: 1, right: 1 });
    });

    it('swings the needles from the left of the scale to the right', () => {
        expect(needleAngle(0)).toBeLessThan(0);
        expect(needleAngle(1)).toBeGreaterThan(0);
        expect(needleAngle(0.6)).toBeGreaterThan(needleAngle(0.4));
        expect(needleAngle(3)).toBe(needleAngle(1));
        expect(needleAngle(-3)).toBe(needleAngle(0));
    });
});
