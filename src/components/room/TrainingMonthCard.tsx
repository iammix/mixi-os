import React, { useState, useSyncExternalStore } from 'react';
import { HAND, INK, RED } from './handwriting';
import { NO_NUMBERS } from './trainingBoardDraw';
import { YearTotals, allIn, barLabel, getYear, monthLabel, subscribeTraining } from './training';

// The "this month" note on the training board's close-up. Click it and it flips over, growing to
// cover the sport cards, to show the year on its back: kilometres and hours for every month.

// The back is drawn on a 966 x 825 sheet, the size it grows to on the board.
const W = 966;
const H = 825;
const LEFT = 40;
const COLUMN = (W - LEFT * 2) / 12;
const BAR = 44;
const BAR_HEIGHT = 190;

const monthName = (i: number, style: 'short' | 'long') => new Date(2026, i, 1).toLocaleDateString('en-GB', { month: style });

/** A bar with rounded top corners, standing on `base`. */
function bar(x: number, base: number, height: number) {
    const r = Math.min(6, height);
    return `M${x} ${base}v${r - height}q0 ${-r} ${r} ${-r}h${BAR - 2 * r}q${r} 0 ${r} ${r}v${height - r}z`;
}

/** One measure, a bar per month; months still to come have only their name. */
const Bars: React.FC<{ title: string; unit: string; color: string; values: number[]; base: number }> = ({ title, unit, color, values, base }) => {
    const max = Math.max(...values, 0) || 1;
    const total = values.reduce((sum, v) => sum + v, 0);
    return (
        <g>
            <text x={LEFT} y={base - BAR_HEIGHT - 62} fontSize={50} fontWeight={700} fill={color}>
                {title}
            </text>
            <text x={W - LEFT} y={base - BAR_HEIGHT - 62} fontSize={42} textAnchor="end" fill={INK}>
                {`${barLabel(total)} ${unit} so far`}
            </text>
            {Array.from({ length: 12 }, (_, i) => {
                const x = LEFT + COLUMN * (i + 0.5);
                const value = values[i];
                const height = value > 0 ? Math.max(3, (value / max) * BAR_HEIGHT) : 0;
                const now = i === values.length - 1;
                return (
                    <g key={i} fontWeight={now ? 700 : 400} fill={INK} textAnchor="middle">
                        {height > 0 && <path d={bar(x - BAR / 2, base, height)} fill={color} />}
                        {value !== undefined && (
                            <text x={x} y={base - height - 10} fontSize={36}>
                                {barLabel(value)}
                            </text>
                        )}
                        <text x={x} y={base + 38} fontSize={36} opacity={value === undefined ? 0.6 : 1}>
                            {monthName(i, 'short').slice(0, 3)}
                        </text>
                    </g>
                );
            })}
            <rect x={LEFT} y={base} width={W - LEFT * 2} height={2} fill={INK} opacity={0.35} />
        </g>
    );
};

const YearGraph: React.FC<{ totals: YearTotals }> = ({ totals }) => {
    const months = totals.months.map(allIn);
    return (
        <>
            <text x={W / 2} y={92} fontSize={72} fontWeight={700} textAnchor="middle" fill={INK}>
                {totals.year}
            </text>
            <Bars title="kilometres" unit="km" color={INK} values={months.map((m) => m.km)} base={400} />
            <Bars title="hours" unit="h" color={RED} values={months.map((m) => m.hours)} base={755} />
        </>
    );
};

const TrainingMonthCard: React.FC<{ month: string }> = ({ month }) => {
    const [flipped, setFlipped] = useState(false);
    const year = useSyncExternalStore(subscribeTraining, getYear);
    const waiting = year.status === 'ready' ? '' : NO_NUMBERS[year.status];

    return (
        <>
            <button
                type="button"
                className={`room-training-month${flipped ? ' is-flipped' : ''}`}
                style={{ fontFamily: HAND, color: INK }}
                onClick={() => setFlipped((f) => !f)}
                aria-expanded={flipped}
                aria-label={flipped ? 'Flip back to this month' : `This month, ${monthLabel(month)}. Flip to see every month of the year`}
                title={flipped ? 'Flip back' : 'See the whole year'}
            >
                <span className="room-training-month-face room-training-month-front" aria-hidden>
                    <b>this month</b>
                    <span style={{ color: RED }}>{monthLabel(month)}</span>
                </span>
                <span className="room-training-month-face room-training-month-back" aria-hidden>
                    <svg viewBox={`0 0 ${W} ${H}`} fontFamily={HAND}>
                        {year.totals ? (
                            <YearGraph totals={year.totals} />
                        ) : (
                            <text x={W / 2} y={H / 2} fontSize={60} textAnchor="middle" fill={INK}>
                                {waiting}
                            </text>
                        )}
                    </svg>
                </span>
            </button>
            {/* The graph for screen readers. */}
            {flipped && (
                <div className="room-training-table" role="status">
                    {year.totals ? (
                        <table>
                            <caption>{`Training in ${year.totals.year}`}</caption>
                            <thead>
                                <tr>
                                    <th scope="col">Month</th>
                                    <th scope="col">Kilometres</th>
                                    <th scope="col">Hours</th>
                                </tr>
                            </thead>
                            <tbody>
                                {year.totals.months.map((m, i) => (
                                    <tr key={m.month}>
                                        <th scope="row">{monthName(i, 'long')}</th>
                                        <td>{barLabel(allIn(m).km)}</td>
                                        <td>{barLabel(allIn(m).hours)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        waiting
                    )}
                </div>
            )}
        </>
    );
};

export default TrainingMonthCard;
