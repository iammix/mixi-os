// The floor lamp's pull-cord (LampCord): pulling it switches just that lamp, whatever the rest of the
// room's lights are doing. Left alone the lamp comes on with the dark and goes off with the light
// switch (RoomLights); flipping the light switch hands it back to that. While someone reads by it
// it's on regardless.

import { subscribeLights } from './lightsOut';

/** 'auto' follows the room's lights; 'on' and 'off' are the cord overriding them. */
export type LampMode = 'auto' | 'on' | 'off';

/**
 * What pulling the cord changes the mode to: the opposite of what the lamp shows now, or back to
 * 'auto' when that's what it would be doing anyway.
 */
export function pulled(mode: LampMode, autoOn: boolean): LampMode {
    const on = !(mode === 'auto' ? autoOn : mode === 'on');
    return on === autoOn ? 'auto' : on ? 'on' : 'off';
}

/** How lit the lamp is, 0..1, for a mode and how lit it would be by itself. */
export const lampLevel = (mode: LampMode, auto: number) => (mode === 'auto' ? auto : mode === 'on' ? 1 : 0);

let mode: LampMode = 'auto';
let autoOn = false;
let pulledAt = -Infinity;

export const getLampMode = () => mode;

/** When the cord was last pulled (performance.now()), for its tug. */
export const lampPulledAt = () => pulledAt;

/** The room's lights say how lit the lamp would be by itself (0..1). */
export function setLampAuto(level: number) {
    autoOn = level > 0.5;
}

export function pullLamp() {
    mode = pulled(mode, autoOn);
    pulledAt = performance.now();
}

subscribeLights(() => {
    mode = 'auto';
});

/** The cord's parts in the model, and the larger target round them (LampCord). */
export const isLampCord = (name: string) => /^Lamp[ _]pull[ _]cord/.test(name);
