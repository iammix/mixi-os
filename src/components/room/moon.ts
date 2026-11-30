// The moon's phase, for the moonlight that comes through the window when the room's lights are
// out (see lightsOut and RoomLights): a full moon lights the room, a new moon barely does.

/** Length of a lunar month (new moon to new moon), in days. */
const SYNODIC_MONTH = 29.530588853;
/** A known new moon: 6 Jan 2000, 18:14 UTC. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86400000;

const NAMES = [
    'new moon',
    'waxing crescent',
    'first quarter',
    'waxing gibbous',
    'full moon',
    'waning gibbous',
    'last quarter',
    'waning crescent',
] as const;

const ICONS = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'] as const;

export type MoonPhase = {
    /** How far through the lunar month, 0 (new) to 1 (new again); 0.5 is full. */
    age: number;
    /** The lit fraction of the disc, 0 to 1. */
    illumination: number;
    name: (typeof NAMES)[number];
    icon: (typeof ICONS)[number];
};

export function moonPhase(date: Date): MoonPhase {
    const days = (date.getTime() - NEW_MOON) / DAY;
    const age = (((days / SYNODIC_MONTH) % 1) + 1) % 1;
    const illumination = (1 - Math.cos(2 * Math.PI * age)) / 2;
    // Eight phases, each centred on its moment (new at 0, first quarter at 0.25...).
    const index = Math.round(age * 8) % 8;
    return { age, illumination, name: NAMES[index], icon: ICONS[index] };
}
