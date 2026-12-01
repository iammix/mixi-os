import { describe, expect, it } from 'vitest';
import { getLampMode, isLampCord, lampLevel, pullLamp, pulled, setLampAuto } from './lampPull';
import { toggleLights } from './lightsOut';

describe('lamp pull-cord', () => {
    it('switches the lamp to the opposite of what it shows', () => {
        for (const autoOn of [true, false]) {
            for (const mode of ['auto', 'on', 'off'] as const) {
                const before = lampLevel(mode, autoOn ? 1 : 0);
                expect(lampLevel(pulled(mode, autoOn), autoOn ? 1 : 0)).toBe(1 - before);
            }
        }
    });

    it('goes back to following the room when that shows the same', () => {
        expect(pulled(pulled('auto', true), true)).toBe('auto');
        expect(pulled(pulled('auto', false), false)).toBe('auto');
    });

    it('hands the lamp back when the light switch is flipped', () => {
        setLampAuto(1);
        pullLamp();
        expect(getLampMode()).toBe('off');
        toggleLights();
        expect(getLampMode()).toBe('auto');
        toggleLights();
    });

    it('knows its parts', () => {
        expect(isLampCord('Lamp_pull_cord_bell')).toBe(true);
        expect(isLampCord('Lamp pull cord target')).toBe(true);
        expect(isLampCord('Lamp_diffuser')).toBe(false);
    });
});
