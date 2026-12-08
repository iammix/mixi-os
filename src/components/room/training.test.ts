import { describe, expect, it, vi } from 'vitest';
import { allIn, barLabel, weight, daysToGo, distance, duration, fromApi, getTraining, getYear, loadYear, monthLabel, nextRace, sessions, startTraining, yearFromApi } from './training';

const MONTH = {
    month: '2026-11',
    updated: '2026-11-26T21:00:00.000Z',
    swim: { km: 4, seconds: 4700, sessions: 2 },
    bike: { km: 85.12, seconds: 10200, sessions: 1 },
    run: { km: 10.05, seconds: 2950, sessions: 1 },
    strength: { kg: 3000, seconds: 1800, sessions: 1 },
};

describe('fromApi', () => {
    it('reads the training API response', () => {
        expect(fromApi(MONTH)).toEqual({ month: '2026-11', swim: MONTH.swim, bike: MONTH.bike, run: MONTH.run, strength: MONTH.strength });
    });

    it('reads an API from before strength as no strength', () => {
        const old: Partial<typeof MONTH> = { ...MONTH };
        delete old.strength;
        expect(fromApi(old)?.strength).toEqual({ kg: 0, seconds: 0, sessions: 0 });
    });

    it('turns down anything else', () => {
        expect(fromApi(null)).toBeNull();
        expect(fromApi({ error: 'garmin unavailable' })).toBeNull();
        expect(fromApi({ ...MONTH, month: 'November' })).toBeNull();
        expect(fromApi({ ...MONTH, run: { km: 'far', seconds: 1, sessions: 1 } })).toBeNull();
        expect(fromApi({ ...MONTH, strength: { kg: -5, seconds: 1, sessions: 1 } })).toBeNull();
    });
});

describe('writing it on the board', () => {
    it('names the month', () => {
        expect(monthLabel('2026-11')).toBe('November 2026');
    });

    it('swims in metres, rides and runs in kilometres', () => {
        expect(distance('swim', 2.4)).toBe('2,400 m');
        expect(distance('bike', 85)).toBe('85 km');
        expect(distance('run', 12.46)).toBe('12.5 km');
    });

    it('times in hours and minutes', () => {
        expect(duration(4 * 3600 + 5 * 60)).toBe('4h 05m');
        expect(duration(45 * 60)).toBe('45m');
        expect(duration(0)).toBe('0m');
    });

    it('counts sessions by name', () => {
        expect(sessions('swim', 6)).toBe('6 swims');
        expect(sessions('bike', 1)).toBe('1 ride');
        expect(sessions('run', 0)).toBe('0 runs');
        expect(sessions('strength', 1)).toBe('1 session');
        expect(sessions('all', 5)).toBe('5 sessions');
    });

    it('weighs in kilograms', () => {
        expect(weight(14250.4)).toBe('14,250 kg');
    });
});

describe('startTraining', () => {
    it('fetches the month from the API', async () => {
        const fetcher = vi.fn(async () => new Response(JSON.stringify(MONTH)));
        const stop = startTraining({ fetch: fetcher as unknown as typeof fetch, url: 'https://api.example', search: '' });
        await vi.waitFor(() => expect(getTraining().status).toBe('ready'));
        expect(fetcher).toHaveBeenCalledWith('https://api.example/training/month');
        expect(getTraining().totals?.bike.km).toBe(85.12);
        stop();
    });

    it('shows made-up numbers with ?training=demo', () => {
        const fetcher = vi.fn();
        const stop = startTraining({ fetch: fetcher as unknown as typeof fetch, url: 'https://api.example', search: '?training=demo' });
        expect(getTraining().status).toBe('ready');
        expect(fetcher).not.toHaveBeenCalled();
        stop();
    });
});

describe('the year', () => {
    const YEAR = { year: 2026, updated: MONTH.updated, months: [{ ...MONTH, month: '2026-01' }, { ...MONTH, month: '2026-02' }] };

    it('reads the API response and turns down anything else', () => {
        expect(yearFromApi(YEAR)?.months.map((m) => m.month)).toEqual(['2026-01', '2026-02']);
        expect(yearFromApi({ error: 'garmin unavailable' })).toBeNull();
        expect(yearFromApi({ ...YEAR, months: [MONTH] })).toBeNull();
        expect(yearFromApi({ ...YEAR, months: [null] })).toBeNull();
    });

    it('adds the sports up, with strength in the time and sessions but not the distance', () => {
        const total = allIn(fromApi(MONTH)!);
        expect(total.km).toBeCloseTo(99.17);
        expect(total.seconds).toBe(17850 + 1800);
        expect(total.hours).toBeCloseTo(19650 / 3600);
        expect(total.sessions).toBe(5);
    });

    it('labels bars briefly', () => {
        expect([0, 8.46, 9.97, 85.6, 1234.4].map(barLabel)).toEqual(['0', '8.5', '10', '86', '1,234']);
    });

    it('is fetched once, after trying again if it failed', async () => {
        const opts = (f: unknown) => ({ fetch: f as typeof fetch, url: 'https://api.example', search: '' });
        await loadYear(opts(async () => new Response('no', { status: 502 })));
        expect(getYear().status).toBe('error');
        const fetcher = vi.fn(async () => new Response(JSON.stringify(YEAR)));
        await loadYear(opts(fetcher));
        await loadYear(opts(fetcher));
        expect(fetcher).toHaveBeenCalledTimes(1);
        expect(fetcher).toHaveBeenCalledWith('https://api.example/training/year');
        expect(getYear().totals?.months).toHaveLength(2);
    });
});

describe('nextRace', () => {
    it('skips races that are done', () => {
        const next = nextRace(new Date(2026, 10, 26));
        expect(next?.race.id).toBe('rbr-rotterdam-2027');
        expect(next?.days).toBe(128);
    });

    it('still counts a race on its own day', () => {
        expect(nextRace(new Date(2027, 3, 3, 18))?.days).toBe(0);
    });

    it('is nothing once every race is done', () => {
        expect(nextRace(new Date(2030, 0, 1))).toBeNull();
    });
});

describe('daysToGo', () => {
    it('reads right for one day, many days and race day', () => {
        expect(daysToGo(0)).toBe('race day!');
        expect(daysToGo(1)).toBe('day to go');
        expect(daysToGo(30)).toBe('days to go');
    });
});
