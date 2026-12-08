import { describe, expect, it } from 'vitest';
import { liftedKg, monthIn, sportOf, summarise, yearIn } from './summary.mjs';

describe('sportOf', () => {
    it('sorts Garmin activity types into swim, bike and run', () => {
        expect(sportOf('lap_swimming')).toBe('swim');
        expect(sportOf('open_water_swimming')).toBe('swim');
        expect(sportOf('road_biking')).toBe('bike');
        expect(sportOf('indoor_cycling')).toBe('bike');
        expect(sportOf('virtual_ride')).toBe('bike');
        expect(sportOf('running')).toBe('run');
        expect(sportOf('treadmill_running')).toBe('run');
        expect(sportOf('strength_training')).toBe('strength');
    });

    it('leaves out everything else', () => {
        expect(sportOf('yoga')).toBeNull();
        expect(sportOf('walking')).toBeNull();
        expect(sportOf(undefined)).toBeNull();
    });
});

describe('monthIn', () => {
    it('is the month where the board is, not in UTC', () => {
        // 23:30 UTC on 30 Nov is already 1 Dec in Amsterdam.
        const late = new Date(Date.UTC(2026, 10, 30, 23, 30));
        expect(monthIn(late, 'Europe/Amsterdam')).toEqual({ month: '2026-12', start: '2026-12-01', end: '2026-12-01' });
        expect(monthIn(late, 'UTC')).toEqual({ month: '2026-11', start: '2026-11-01', end: '2026-11-30' });
    });
});

describe('yearIn', () => {
    it('lists the months so far, where the board is', () => {
        expect(yearIn(new Date(Date.UTC(2026, 2, 15)), 'Europe/Amsterdam')).toEqual({
            year: 2026,
            months: ['2026-01', '2026-02', '2026-03'],
            start: '2026-01-01',
            end: '2026-03-15',
        });
        // New year in Amsterdam, still 2026 in UTC.
        expect(yearIn(new Date(Date.UTC(2026, 11, 31, 23, 30)), 'Europe/Amsterdam').months).toEqual(['2027-01']);
    });
});

describe('summarise', () => {
    const act = (typeKey, startTimeLocal, distance, duration, movingDuration, summarizedExerciseSets) => ({
        activityType: { typeKey },
        startTimeLocal,
        distance,
        duration,
        movingDuration,
        summarizedExerciseSets,
    });
    // 3 x 10 squats at 60 kg and 3 x 8 bench at 50 kg; Garmin's volumes are in grams.
    const SETS = [
        { category: 'SQUAT', reps: 30, sets: 3, volume: 1800000 },
        { category: 'BENCH_PRESS', reps: 24, sets: 3, volume: 1200000 },
    ];

    it('adds up distance, moving time and sessions per sport', () => {
        const totals = summarise(
            [
                act('lap_swimming', '2026-11-02 07:00:00', 2400, 3000, 2700),
                act('lap_swimming', '2026-11-09 07:00:00', 1600, 2000),
                act('road_biking', '2026-11-08 09:00:00', 85123, 10800, 10200),
                act('running', '2026-11-10 18:00:00', 10050, 3000, 2950),
                act('strength_training', '2026-11-11 18:00:00', 0, 1800, 1500.4, SETS),
                act('strength_training', '2026-11-13 18:00:00', 0, 2400),
                act('yoga', '2026-11-12 18:00:00', 0, 3600),
            ],
            '2026-11',
        );
        expect(totals).toEqual({
            swim: { km: 4, seconds: 4700, sessions: 2 },
            bike: { km: 85.12, seconds: 10200, sessions: 1 },
            run: { km: 10.05, seconds: 2950, sessions: 1 },
            strength: { kg: 3000, seconds: 4200, sessions: 2 },
        });
    });

    it('weighs what was lifted, in kg', () => {
        expect(liftedKg({ summarizedExerciseSets: SETS })).toBe(3000);
        expect(liftedKg({ summarizedExerciseSets: [{ volume: null }, { volume: 22500 }] })).toBe(22.5);
        expect(liftedKg({})).toBe(0);
    });

    it('ignores activities from other months and rows with missing numbers', () => {
        const totals = summarise(
            [act('running', '2026-10-31 18:00:00', 10000, 3000), act('running', '2026-11-01 08:00:00', null, undefined)],
            '2026-11',
        );
        expect(totals.run).toEqual({ km: 0, seconds: 0, sessions: 1 });
    });
});
