import { describe, expect, it } from 'vitest';
import { HIGHEST, LIFT_NAME, LOWEST, Motor, SITTING, STANDING, centimetres, deskAction, liftFromSearch, run, stoppingPoint, toggled } from './desk';

const FRAME = 1 / 60;
const at = (lift: number): Motor => ({ lift, speed: 0, goal: lift });

describe('the motor', () => {
    it('goes all the way to its goal and stops there, without overshooting', () => {
        for (const frame of [1 / 144, FRAME, 0.1]) {
            for (const [from, to] of [[SITTING, STANDING], [STANDING, SITTING], [LOWEST, HIGHEST], [HIGHEST, LOWEST]]) {
                let m: Motor = { ...at(from), goal: to };
                let seconds = 0;
                for (; m.lift !== to && seconds < 20; seconds += frame) {
                    m = run(m, frame);
                    expect(m.lift).toBeGreaterThanOrEqual(Math.min(from, to));
                    expect(m.lift).toBeLessThanOrEqual(Math.max(from, to));
                }
                expect(m).toEqual(at(to));
                expect(seconds).toBeLessThan(8);
            }
        }
    });

    it('slows down to a stop soon after being told to', () => {
        let m: Motor = { ...at(SITTING), goal: STANDING };
        for (let i = 0; i < 90; i++) m = run(m, FRAME);
        const stopAt = stoppingPoint(m);
        expect(stopAt).toBeGreaterThan(m.lift);
        expect(stopAt - m.lift).toBeLessThan(0.05);
        m = { ...m, goal: stopAt };
        for (let i = 0; i < 120; i++) m = run(m, FRAME);
        expect(m).toEqual(at(stopAt));
    });

    it('turns round if its goal moves behind it', () => {
        let m: Motor = { ...at(SITTING), goal: STANDING };
        for (let i = 0; i < 60; i++) m = run(m, FRAME);
        m = { ...m, goal: LOWEST };
        for (let i = 0; i < 600; i++) m = run(m, FRAME);
        expect(m).toEqual(at(LOWEST));
    });

    it('stays put when it is there', () => {
        expect(run(at(STANDING), FRAME)).toEqual(at(STANDING));
    });
});

describe('clicking the desk', () => {
    it('switches between sitting and standing', () => {
        expect(toggled(at(SITTING))).toBe(STANDING);
        expect(toggled(at(LOWEST))).toBe(STANDING);
        expect(toggled(at(STANDING))).toBe(SITTING);
        expect(toggled(at(HIGHEST))).toBe(SITTING);
    });

    it('stops it while it is moving', () => {
        const moving: Motor = { lift: 0.1, speed: 0.1, goal: STANDING };
        expect(toggled(moving)).toBe(stoppingPoint(moving));
    });

    it('takes the desk itself, not what is on it', () => {
        expect(deskAction('Solid_oak_desk')).toBe('toggle');
        expect(deskAction('Standing_desk_feet')).toBe('toggle');
        expect(deskAction('Standing_desk_button_up')).toBe('up');
        expect(deskAction('Standing_desk_button_down')).toBe('down');
        expect(deskAction(LIFT_NAME)).toBeNull();
        expect(deskAction('Coffee_cup')).toBeNull();
    });
});

it('shows its height in centimetres', () => {
    expect(centimetres(SITTING)).toBe(78);
    expect(centimetres(STANDING)).toBe(112);
});

it('can start standing', () => {
    expect(liftFromSearch('?desk=up')).toBe(STANDING);
    expect(liftFromSearch('')).toBe(SITTING);
});
