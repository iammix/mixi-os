import { describe, expect, it } from 'vitest';
import { bandLevel } from './bandLevel';

// 100 Hz bins: 0, 100, 200...
const spectrum = Float32Array.from([-10, -40, -20, -90]);

describe('bandLevel', () => {
    it('takes the loudest bin in the band only', () => {
        expect(bandLevel(spectrum, 100, 50, 150, -60, -20)).toBeCloseTo(0.5);
        expect(bandLevel(spectrum, 100, 50, 250, -60, -20)).toBe(1);
    });

    it('stays within 0..1, silence included', () => {
        expect(bandLevel(spectrum, 100, 250, 350, -60, -20)).toBe(0);
        expect(bandLevel(new Float32Array(4).fill(-Infinity), 100, 0, 400, -60, -20)).toBe(0);
    });
});
