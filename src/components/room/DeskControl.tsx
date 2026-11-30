import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { HIGHEST, LOWEST, deskHeight, moveDeskTo, stopDesk, subscribeDesk, toggleDesk } from './desk';

// The standing desk's buttons, above the light switch: hold an arrow to move it up or down, or press
// the height to send it to sitting or standing. The same as the handset on the desk itself.

const MoveButton: React.FC<{ goal: number; label: string; children: React.ReactNode }> = ({ goal, label, children }) => {
    const held = useRef(false);
    const press = () => {
        held.current = true;
        moveDeskTo(goal);
    };
    // Only stops what this button started, not a desk on its way to a preset.
    const release = () => {
        if (!held.current) return;
        held.current = false;
        stopDesk();
    };
    // If it's taken away while held (zooming in to the computer), the desk stops.
    useEffect(
        () => () => {
            if (held.current) stopDesk();
        },
        [],
    );
    return (
        <button
            aria-label={label}
            onPointerDown={(e) => {
                if (e.button !== 0) return;
                // So letting go anywhere stops it.
                e.currentTarget.setPointerCapture(e.pointerId);
                press();
            }}
            onLostPointerCapture={release}
            onKeyDown={(e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                if (!e.repeat) press();
            }}
            onKeyUp={(e) => {
                if (e.key === 'Enter' || e.key === ' ') release();
            }}
            onBlur={release}
            onContextMenu={(e) => e.preventDefault()}
        >
            {children}
        </button>
    );
};

const DeskControl: React.FC = () => {
    const height = useSyncExternalStore(subscribeDesk, deskHeight);
    return (
        <div className="room-desk" role="group" aria-label="Standing desk">
            <button className="room-desk-height" onClick={toggleDesk} aria-label={`Desk at ${height} cm: switch between sitting and standing`}>
                <span className="room-switch-label">desk</span>
                {height} cm
            </button>
            <MoveButton goal={LOWEST} label="Hold to lower the desk">
                ▼
            </MoveButton>
            <MoveButton goal={HIGHEST} label="Hold to raise the desk">
                ▲
            </MoveButton>
        </div>
    );
};

export default DeskControl;
