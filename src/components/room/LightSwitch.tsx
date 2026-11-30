import React from 'react';
import { toggleLights } from './lightsOut';
import { moonPhase } from './moon';
import { daylight, roomNow, sunPosition } from './sun';
import { WINDOW_PLACES, getWindowPlace } from './windowState';

// The light switch in the corner of the room: flips lights-out (see lightsOut) on and off. Says
// what's lighting the room while they're out: tonight's moon, or by day just the daylight.

const LightSwitch: React.FC<{ out: boolean }> = ({ out }) => {
    const now = roomNow();
    const moon = moonPhase(now);
    const { lat, lon } = WINDOW_PLACES[getWindowPlace()];
    const byDay = daylight(sunPosition(now, lat, lon).elevation) > 0.5;
    const lightBy = byDay ? '☀ just the daylight' : `${moon.icon} ${moon.name}, ${Math.round(moon.illumination * 100)}% lit`;
    return (
        <button
            className={`room-switch ${out ? 'out' : ''}`}
            onClick={toggleLights}
            aria-pressed={out}
            aria-label={out ? 'Turn the lights on' : 'Turn the lights off'}
        >
            <span className="room-switch-plate" aria-hidden>
                <span className="room-switch-toggle" />
            </span>
            <span className="room-switch-text">
                <span className="room-switch-label">{out ? 'lights out' : 'lights'}</span>
                {out ? lightBy : 'on'}
            </span>
        </button>
    );
};

export default LightSwitch;
