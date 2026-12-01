// What the amplifier in the record console (Amplifier) hears: the record player reports what it's
// playing every frame (RoomAnimations), so the meters move with the speakers.

/** Where the needles rest, and how far they swing from there at full level (radians, clockwise from straight up). */
const REST = (-42 * Math.PI) / 180;
const FULL = (38 * Math.PI) / 180;

let signal = { on: 0, left: 0, right: 0 };

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/**
 * What's coming off the record: `on` is how far the speakers are up (0..1), and `kick` and `tweet`
 * are the bass and treble they're moving to. Each channel hears a slightly different mix.
 */
export function setSignal(on: number, kick: number, tweet: number) {
    signal = {
        on,
        left: clamp01(on * (0.3 + 0.5 * kick + 0.3 * tweet)),
        right: clamp01(on * (0.3 + 0.42 * kick + 0.5 * tweet)),
    };
}

export const getSignal = () => signal;

/** Which way a needle points at `level` (0..1): radians clockwise from straight up. */
export const needleAngle = (level: number) => REST + (FULL - REST) * clamp01(level);
