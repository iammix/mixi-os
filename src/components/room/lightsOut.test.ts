import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { areLightsOut, flipped, isLateNight, landing, modeFromSearch } from './lightsOut';
import { moonPhase } from './moon';

describe('moonPhase', () => {
    it('is full on a known full moon (3 Jan 2026)', () => {
        const moon = moonPhase(new Date(Date.UTC(2026, 0, 3, 10, 3)));
        expect(moon.illumination).toBeGreaterThan(0.97);
        expect(moon.name).toBe('full moon');
    });

    it('is new on a known new moon (18 Jan 2026)', () => {
        const moon = moonPhase(new Date(Date.UTC(2026, 0, 18, 19, 52)));
        expect(moon.illumination).toBeLessThan(0.03);
        expect(moon.name).toBe('new moon');
    });

    it('is half lit and waxing at first quarter (26 Jan 2026)', () => {
        const moon = moonPhase(new Date(Date.UTC(2026, 0, 26, 4, 47)));
        expect(moon.illumination).toBeGreaterThan(0.4);
        expect(moon.illumination).toBeLessThan(0.6);
        expect(moon.name).toBe('first quarter');
    });
});

describe('lights out', () => {
    const at = (hour: number) => new Date(Date.UTC(2026, 10, 28, hour - 1, 30)); // Amsterdam is UTC+1 in November

    it('is late at night from 23:00 to 06:00 where the window looks out', () => {
        expect(isLateNight(at(23), 'Europe/Amsterdam')).toBe(true);
        expect(isLateNight(at(3), 'Europe/Amsterdam')).toBe(true);
        expect(isLateNight(at(6), 'Europe/Amsterdam')).toBe(false);
        expect(isLateNight(at(21), 'Europe/Amsterdam')).toBe(false);
        // 22:30 in Rotterdam is already 23:30 in Thessaloniki.
        expect(isLateNight(at(22), 'Europe/Athens')).toBe(true);
    });

    it('follows the night unless switched', () => {
        expect(areLightsOut('auto', true)).toBe(true);
        expect(areLightsOut('auto', false)).toBe(false);
        expect(areLightsOut('out', false)).toBe(true);
        expect(areLightsOut('on', true)).toBe(false);
    });

    it('flips to the opposite of what shows, and back to following the night', () => {
        expect(flipped('auto', false)).toBe('out');
        expect(flipped('out', false)).toBe('auto');
        expect(flipped('auto', true)).toBe('on');
        expect(flipped('on', true)).toBe('auto');
        // Switched out by day, then night came: flipping turns them on.
        expect(flipped('out', true)).toBe('on');
    });

    it('reads ?lights=', () => {
        expect(modeFromSearch('?lights=out')).toBe('out');
        expect(modeFromSearch('?lights=on')).toBe('on');
        expect(modeFromSearch('?time=22:00')).toBe('auto');
    });
});

describe('landing', () => {
    const land = (origin: [number, number, number], direction: [number, number, number]) =>
        landing(new THREE.Ray(new THREE.Vector3(...origin), new THREE.Vector3(...direction).normalize()), new THREE.Vector3());

    it('lands on the floor', () => {
        expect(land([0, 5, 0], [0, -1, 0])?.toArray()).toEqual([0, 0, 0]);
    });

    it('lands on the back wall when it reaches it before the floor', () => {
        const hit = land([0, 1.5, 3], [0, 0, -1]);
        expect(hit?.z).toBeCloseTo(-1.87);
        expect(hit?.y).toBeCloseTo(1.5);
    });

    it('lands on the left wall', () => {
        const hit = land([2, 1.5, 0], [-1, 0, 0]);
        expect(hit?.x).toBeCloseTo(-2.1);
    });

    it('misses past the edge of the room', () => {
        expect(land([5, 5, 0], [0, -1, 0])).toBeNull();
    });
});
