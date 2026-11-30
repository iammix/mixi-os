import { lightsOut } from './lightsOut';
import { useEased } from './useEased';

// How quickly the room follows the switch (per second): quick, like a light going off, but not a cut.
const FADE = 5;

/**
 * How far the room is into lights-out, 0 (lamps on) to 1 (lights out), eased so the switch fades.
 * Every light reading it eases the same way, so they stay in step. Read `.current` in useFrame.
 */
export const useDarkness = () => useEased(lightsOut, FADE);
