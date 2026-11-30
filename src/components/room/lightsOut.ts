// Lights-out: the room's lamps go off and the room is lit only by what's really in it: the
// monitor's glow on the desk, the Christmas lights' coloured pools, moonlight through the window
// (by the real moon phase, see moon.ts) and the desk lamp, which follows the mouse
// (LightsOutLights). It comes on by itself late at night where the window looks out, and the light
// switch in the corner (LightSwitch) turns it on or off by hand. Try it with ?lights=out.

import * as THREE from 'three';
import { timeIn } from './clock';
import { roomNow } from './sun';
import { WINDOW_PLACES, getWindowPlace } from './windowState';

/** 'auto' follows the time of night; 'out' and 'on' are the switch overriding it. */
export type LightsMode = 'auto' | 'out' | 'on';

// Late night, in the window's time zone: from this hour...
const OUT_FROM = 23;
// ...until this one.
const OUT_UNTIL = 6;

/** Whether it's late enough at night for the lights to be out by themselves. */
export function isLateNight(date: Date, timeZone: string) {
    const { hours } = timeIn(date, timeZone);
    return hours >= OUT_FROM || hours < OUT_UNTIL;
}

/** Whether the lights are out, for a mode and whether it's late at night. */
export const areLightsOut = (mode: LightsMode, lateNight: boolean) => mode === 'out' || (mode === 'auto' && lateNight);

/**
 * What flipping the switch changes the mode to: the opposite of what the room shows now, or back
 * to 'auto' when the time of night would show that anyway (so the room keeps following the night).
 */
export function flipped(mode: LightsMode, lateNight: boolean): LightsMode {
    const out = !areLightsOut(mode, lateNight);
    return out === lateNight ? 'auto' : out ? 'out' : 'on';
}

/** `?lights=out` or `?lights=on` forces the lights one way from the start. */
export function modeFromSearch(search: string): LightsMode {
    const value = new URLSearchParams(search).get('lights');
    return value === 'out' || value === 'on' ? value : 'auto';
}

let mode: LightsMode = typeof location !== 'undefined' ? modeFromSearch(location.search) : 'auto';
const listeners = new Set<() => void>();

const lateNightNow = () => isLateNight(roomNow(), WINDOW_PLACES[getWindowPlace()].timeZone);

// Checking the time takes a date format, so remember the answer for a second.
let cache = { at: -Infinity, out: false };

/** Whether the room's lights are out right now. */
export function lightsOut() {
    const now = Date.now();
    if (now - cache.at > 1000) cache = { at: now, out: areLightsOut(mode, lateNightNow()) };
    return cache.out;
}

export function toggleLights() {
    mode = flipped(mode, lateNightNow());
    cache = { at: -Infinity, out: false };
    listeners.forEach((l) => l());
}

export function subscribeLights(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// --- The desk lamp's beam (LightsOutLights) ---

/** The desk lamp's shade in the model, which tilts after the beam. */
export const SHADE_NAME = 'Desk_lamp_shade';

// The room's surfaces the beam can land on: the floor, the back wall and the left wall.
const ROOM = { left: -2.1, right: 2.1, back: -1.87, front: 1.9, top: 2.8 };

/** Where a ray from the camera first lands on the floor or the walls, or null if it misses the room. */
export function landing(ray: THREE.Ray, out: THREE.Vector3): THREE.Vector3 | null {
    const { origin: o, direction: d } = ray;
    const hits: number[] = [];
    if (d.y < 0) hits.push(-o.y / d.y); // the floor, y = 0
    if (d.z < 0) hits.push((ROOM.back - o.z) / d.z); // the back wall
    if (d.x < 0) hits.push((ROOM.left - o.x) / d.x); // the left wall
    const eps = 1e-3;
    let best = Infinity;
    for (const t of hits) {
        if (t <= 0 || t >= best) continue;
        const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
        if (x < ROOM.left - eps || x > ROOM.right + eps) continue;
        if (y < -eps || y > ROOM.top + eps) continue;
        if (z < ROOM.back - eps || z > ROOM.front + eps) continue;
        best = t;
    }
    return best === Infinity ? null : ray.at(best, out);
}
