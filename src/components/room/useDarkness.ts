import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { lightsOut } from './lightsOut';

// How quickly the room follows the switch (per second): quick, like a light going off, but not a cut.
const FADE = 5;

/**
 * How far the room is into lights-out, 0 (lamps on) to 1 (lights out), eased so the switch fades.
 * Every light reading it eases the same way, so they stay in step. Read `.current` in useFrame.
 */
export function useDarkness() {
    const darkness = useRef(-1);
    useFrame((_, rawDelta) => {
        const target = lightsOut() ? 1 : 0;
        // The first frame jumps straight there.
        darkness.current =
            darkness.current < 0 ? target : darkness.current + (target - darkness.current) * (1 - Math.exp(-FADE * Math.min(rawDelta, 0.1)));
    });
    return darkness;
}
