import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { loadHandwriting } from './handwriting';
import TrainingMonthCard from './TrainingMonthCard';
import { drawTrainingBoard } from './trainingBoardDraw';
import { SPORTS, allIn, currentMonth, distance, duration, getTraining, loadYear, monthLabel, nextRace, sessions, subscribeTraining, weight } from './training';

/** The training board from up close, big enough to read. */
const TrainingBoardCloseUp: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const canvas = useRef<HTMLCanvasElement>(null);
    const closeButton = useRef<HTMLButtonElement>(null);
    const training = useSyncExternalStore(subscribeTraining, getTraining);

    useEffect(() => {
        closeButton.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    useEffect(() => {
        void loadYear();
    }, []);

    useEffect(() => {
        const el = canvas.current;
        if (!el) return;
        let alive = true;
        const draw = () => {
            const ctx = el.getContext('2d');
            if (!alive || !ctx) return;
            // Draw at the size it's shown, in device pixels, so the writing stays sharp.
            const { width } = el.getBoundingClientRect();
            const ratio = window.devicePixelRatio || 1;
            el.width = Math.round(width * ratio);
            el.height = Math.round((width * ratio * 2) / 3);
            drawTrainingBoard(ctx, el.width, el.height, training, nextRace(), { monthNote: false });
        };
        draw();
        loadHandwriting().then(draw);
        window.addEventListener('resize', draw);
        return () => {
            alive = false;
            window.removeEventListener('resize', draw);
        };
    }, [training]);

    // What the board says, for screen readers.
    const next = nextRace();
    const totals = training.totals;
    const summary = [
        `Training, ${monthLabel(totals?.month ?? currentMonth())}.`,
        ...(totals
            ? [
                  ...SPORTS.map((s) => `${s}: ${distance(s, totals[s].km)}, ${sessions(s, totals[s].sessions)}, ${duration(totals[s].seconds)} moving.`),
                  `strength: ${weight(totals.strength.kg)} lifted, ${sessions('strength', totals.strength.sessions)}, ${duration(totals.strength.seconds)}.`,
                  `All in: ${duration(allIn(totals).seconds)}, ${sessions('all', allIn(totals).sessions)}.`,
              ]
            : ['No numbers from Garmin yet.']),
        next ? `Next race in ${next.days} days.` : 'No race booked yet.',
    ].join(' ');

    return (
        <div className="room-books-backdrop" onClick={onClose}>
            <div
                className="room-training"
                role="dialog"
                aria-modal="true"
                aria-label="Training board"
                onClick={(e) => e.stopPropagation()}
            >
                <canvas ref={canvas} className="room-training-board" role="img" aria-label={summary} />
                <div className="room-training-overlay">
                    <TrainingMonthCard month={totals?.month ?? currentMonth()} />
                </div>
                <button ref={closeButton} className="room-books-close room-training-close" onClick={onClose} aria-label="Close">
                    esc
                </button>
            </div>
        </div>
    );
};

export default TrainingBoardCloseUp;
