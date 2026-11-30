// The standing desk (scripts/build_standing_desk.py): its motor, and who's asked it to move. Clicking
// the desk or its handset in the room sends it to sitting or standing height, and the little panel
// above the light switch (DeskControl) moves it for as long as a button's held. StandingDesk runs
// the motor and moves the model. Try it with ?desk=up.
//
// `lift` is how far the top is above the height it's modelled at, in metres.

/** The countertop's height in the model, in metres. */
const MODELLED_HEIGHT = 0.781;
/** As low and as high as the columns go (the tubes in the model are cut to suit). */
export const LOWEST = -0.06;
export const HIGHEST = 0.4;
export const SITTING = 0;
export const STANDING = 0.34;

// The motor's top speed (m/s) and how quickly it gets there or stops (m/s²).
const SPEED = 0.1;
const ACCELERATION = 0.16;

/** Where the desk is, how fast it's going (up is positive) and where it's been told to go. */
export type Motor = { lift: number; speed: number; goal: number };

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The motor a moment later: it speeds up, cruises and slows down to stop at its goal. */
export function run({ lift, speed, goal }: Motor, delta: number): Motor {
    const away = goal - lift;
    if (away === 0 && speed === 0) return { lift, speed, goal };
    // As fast as it can go and still stop in time.
    const wanted = Math.sign(away) * Math.min(SPEED, Math.sqrt(2 * ACCELERATION * Math.abs(away)));
    const change = ACCELERATION * delta;
    const next = clamp(wanted, speed - change, speed + change);
    const step = next * delta;
    // Close enough to arrive: settle exactly on the goal.
    if (Math.abs(away) < 0.0005 || (Math.sign(step) === Math.sign(away) && Math.abs(step) >= Math.abs(away))) {
        return { lift: goal, speed: 0, goal };
    }
    return { lift: clamp(lift + step, LOWEST, HIGHEST), speed: next, goal };
}

/** Where a moving desk comes to rest when it's told to stop. */
export const stoppingPoint = ({ lift, speed }: Motor) =>
    clamp(lift + (Math.sign(speed) * speed * speed) / (2 * ACCELERATION), LOWEST, HIGHEST);

/** Where a click on the desk sends it: stops it if it's moving, else to whichever preset is further. */
export function toggled(motor: Motor) {
    if (motor.speed !== 0 || motor.goal !== motor.lift) return stoppingPoint(motor);
    return motor.lift > (SITTING + STANDING) / 2 ? SITTING : STANDING;
}

/** The height on the handset's display, in whole centimetres. */
export const centimetres = (lift: number) => Math.round((MODELLED_HEIGHT + lift) * 100);

/** `?desk=up` starts the room with the desk at standing height. */
export const liftFromSearch = (search: string) => (new URLSearchParams(search).get('desk') === 'up' ? STANDING : SITTING);

const start = typeof location !== 'undefined' ? liftFromSearch(location.search) : SITTING;
let motor: Motor = { lift: start, speed: 0, goal: start };
const listeners = new Set<() => void>();

/** How far up the desk is right now. */
export const deskLift = () => motor.lift;
/** The height to show, in whole centimetres. */
export const deskHeight = () => centimetres(motor.lift);

export function moveDeskTo(goal: number) {
    motor = { ...motor, goal: clamp(goal, LOWEST, HIGHEST) };
}
export const stopDesk = () => moveDeskTo(stoppingPoint(motor));
export const toggleDesk = () => moveDeskTo(toggled(motor));

/** Run the motor for a moment (StandingDesk, every frame). */
export function runDesk(delta: number) {
    const before = deskHeight();
    motor = run(motor, delta);
    if (deskHeight() !== before) listeners.forEach((l) => l());
}

/** Called whenever the height to show changes. */
export function subscribeDesk(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

// --- Its parts in the model ---

/** Everything that rides on the desk is parented to this. */
export const LIFT_NAME = 'Standing_desk_lift';
/** The columns' middle tubes, which travel half as far. */
export const MIDDLE_NAME = 'Standing_desk_middle';
export const DISPLAY_NAME = 'Standing_desk_display';

/** What clicking this part of the desk does, if anything (the things on it aren't the desk). */
export function deskAction(name: string): 'up' | 'down' | 'toggle' | null {
    if (name === 'Standing_desk_button_up') return 'up';
    if (name === 'Standing_desk_button_down') return 'down';
    if (name === LIFT_NAME) return null;
    return name === 'Solid_oak_desk' || name.startsWith('Standing_desk_') ? 'toggle' : null;
}
