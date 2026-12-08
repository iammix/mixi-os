// What's pinned to the cork board above the bike (see TrainingBoard): this month's swim, bike, run
// and strength from Garmin, and a race bib counting down to the next race in races.ts.
//
// The totals come from the small training API in server/ (it holds the Garmin key; the site only
// sees the sums), at VITE_TRAINING_API_URL. `?training=demo` shows made-up numbers instead, for
// trying the board out without Garmin.

import { Race, daysUntil, racesInOrder } from './races';

export type Sport = 'swim' | 'bike' | 'run';
export const SPORTS: Sport[] = ['swim', 'bike', 'run'];

/** One sport's month: distance, moving time and how many sessions. */
export type SportMonth = { km: number; seconds: number; sessions: number };

/** The month's strength sessions: the weight lifted in all (reps x weight), time and sessions. */
export type StrengthMonth = { kg: number; seconds: number; sessions: number };

export type MonthTotals = { month: string; swim: SportMonth; bike: SportMonth; run: SportMonth; strength: StrengthMonth };

const NO_STRENGTH: StrengthMonth = { kg: 0, seconds: 0, sessions: 0 };

/** Every month of a year so far, January first. */
export type YearTotals = { year: number; months: MonthTotals[] };

/** off: no API configured. loading: first fetch on its way. error: it failed and there's nothing yet. */
export type TrainingState = { status: 'off' | 'loading' | 'ready' | 'error'; totals: MonthTotals | null };

export type YearState = { status: TrainingState['status']; totals: YearTotals | null };

const DEMO: MonthTotals = {
    month: '2026-11',
    swim: { km: 9.6, seconds: 4 * 3600 + 35 * 60, sessions: 5 },
    bike: { km: 412.5, seconds: 15 * 3600 + 20 * 60, sessions: 9 },
    run: { km: 86.3, seconds: 7 * 3600 + 55 * 60, sessions: 10 },
    strength: { kg: 14250, seconds: 3 * 3600 + 40 * 60, sessions: 4 },
};

const DEMO_YEAR: YearTotals = {
    year: 2026,
    months: [
        ...[0.45, 0.55, 0.8, 1.05, 1.3, 1.55, 1.7, 1.6, 1.15, 0.7].map((k, i) => ({
            month: `2026-${String(i + 1).padStart(2, '0')}`,
            swim: { km: DEMO.swim.km * k, seconds: DEMO.swim.seconds * k, sessions: 5 },
            bike: { km: DEMO.bike.km * k, seconds: DEMO.bike.seconds * k, sessions: 9 },
            run: { km: DEMO.run.km * k, seconds: DEMO.run.seconds * k, sessions: 10 },
            strength: { kg: DEMO.strength.kg * k, seconds: DEMO.strength.seconds * k, sessions: 4 },
        })),
        DEMO,
    ],
};

// --- Reading the API ---

const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

const isSportMonth = (v: unknown): v is SportMonth => {
    const s = v as SportMonth | null;
    return !!s && [s.km, s.seconds, s.sessions].every(count);
};

const isStrengthMonth = (v: unknown): v is StrengthMonth => {
    const s = v as StrengthMonth | null;
    return !!s && [s.kg, s.seconds, s.sessions].every(count);
};

/** The API's response as MonthTotals, or null if it isn't one. */
export function fromApi(json: unknown): MonthTotals | null {
    const j = json as Partial<MonthTotals> | null;
    if (!j || typeof j.month !== 'string' || !/^\d{4}-\d{2}$/.test(j.month)) return null;
    if (!SPORTS.every((s) => isSportMonth(j[s]))) return null;
    // An API from before strength was counted has none; a broken strength entry makes the whole answer suspect.
    if (j.strength !== undefined && !isStrengthMonth(j.strength)) return null;
    return { month: j.month, swim: j.swim!, bike: j.bike!, run: j.run!, strength: j.strength ?? NO_STRENGTH };
}

/** The API's response for a year as YearTotals, or null if it isn't one. */
export function yearFromApi(json: unknown): YearTotals | null {
    const j = json as { year?: unknown; months?: unknown } | null;
    if (!j || typeof j.year !== 'number' || !Array.isArray(j.months) || j.months.length > 12) return null;
    const months = j.months.map(fromApi);
    if (!months.every((m, i) => m?.month === `${j.year}-${String(i + 1).padStart(2, '0')}`)) return null;
    return { year: j.year, months: months as MonthTotals[] };
}

// --- Writing it on the board ---

/** "November 2026" */
export function monthLabel(month: string) {
    const [y, m] = month.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

/** This month as YYYY-MM, for the heading before anything has loaded. */
export const currentMonth = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

/** Swims in metres ("2,400 m"), rides and runs in kilometres ("85 km", "12.5 km"). */
export function distance(sport: Sport, km: number) {
    if (sport === 'swim') return `${Math.round(km * 1000).toLocaleString('en-GB')} m`;
    return `${Math.round(km * 10) / 10} km`;
}

/** "4h 35m", or just "45m" under an hour. */
export function duration(seconds: number) {
    const minutes = Math.round(seconds / 60);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`;
}

/** "14,250 kg" */
export const weight = (kg: number) => `${Math.round(kg).toLocaleString('en-GB')} kg`;

/** Everything together: kilometres of swim, bike and run; time and sessions including strength. */
export function allIn(month: MonthTotals) {
    const seconds = SPORTS.reduce((sum, s) => sum + month[s].seconds, 0) + month.strength.seconds;
    return {
        km: SPORTS.reduce((sum, s) => sum + month[s].km, 0),
        seconds,
        hours: seconds / 3600,
        sessions: SPORTS.reduce((sum, s) => sum + month[s].sessions, 0) + month.strength.sessions,
    };
}

/** A number above a bar: "1,234", "86", and "8.5" below ten. */
export const barLabel = (n: number) => (n < 9.95 ? Math.round(n * 10) / 10 : Math.round(n)).toLocaleString('en-GB');

const NOUN: Record<Sport, string> = { swim: 'swim', bike: 'ride', run: 'run' };

/** "1 ride", "6 swims", "4 sessions" */
export const sessions = (sport: Sport | 'strength' | 'all', n: number) =>
    `${n} ${sport === 'strength' || sport === 'all' ? 'session' : NOUN[sport]}${n === 1 ? '' : 's'}`;

/** The first race that's today or still to come, with how many days away it is. */
export function nextRace(now = new Date()): { race: Race; days: number } | null {
    for (const race of racesInOrder()) {
        const days = daysUntil(race, now);
        if (days >= 0) return { race, days };
    }
    return null;
}

/** What's written under the bib's number. */
export const daysToGo = (days: number) => (days === 0 ? 'race day!' : days === 1 ? 'day to go' : 'days to go');

/** The board's root in the model: clicking anything on it (frame, cork, backing) opens its close-up. */
export const isTrainingBoard = (name: string) => name === 'Training_board';

// --- Keeping it up to date ---

export const REFRESH_MS = 15 * 60 * 1000;
const API_URL: string = (import.meta.env.VITE_TRAINING_API_URL ?? '').replace(/\/$/, '');

let state: TrainingState = { status: API_URL ? 'loading' : 'off', totals: null };
const listeners = new Set<() => void>();
let running: { count: number; stop: () => void } | null = null;

export const getTraining = () => state;

export function subscribeTraining(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function set(next: TrainingState) {
    state = next;
    listeners.forEach((l) => l());
}

async function load(url: string, fetcher: typeof fetch) {
    try {
        const res = await fetcher(`${url}/training/month`);
        const totals = res.ok ? fromApi(await res.json()) : null;
        if (totals) set({ status: 'ready', totals });
        else if (!state.totals) set({ status: 'error', totals: null });
    } catch {
        // Offline or the API is down: keep what we had and try again next time.
        if (!state.totals) set({ status: 'error', totals: null });
    }
}

/** Start keeping the totals up to date (or apply `?training=demo`); returns a function that stops it. */
export function startTraining(opts: { fetch?: typeof fetch; search?: string; url?: string } = {}): () => void {
    if (!running) {
        const search = opts.search ?? (typeof location !== 'undefined' ? location.search : '');
        const url = opts.url ?? API_URL;
        if (new URLSearchParams(search).get('training') === 'demo') {
            set({ status: 'ready', totals: DEMO });
            running = { count: 0, stop: () => {} };
        } else if (!url) {
            set({ status: 'off', totals: null });
            running = { count: 0, stop: () => {} };
        } else {
            if (!state.totals) set({ status: 'loading', totals: null });
            const fetcher = opts.fetch ?? fetch.bind(globalThis);
            void load(url, fetcher);
            const timer = setInterval(() => void load(url, fetcher), REFRESH_MS);
            running = { count: 0, stop: () => clearInterval(timer) };
        }
    }
    running.count++;
    let stopped = false;
    return () => {
        if (stopped || !running) return;
        stopped = true;
        if (--running.count === 0) {
            running.stop();
            running = null;
        }
    };
}

// --- The year, for the back of the "this month" note ---

let year: YearState = { status: API_URL ? 'loading' : 'off', totals: null };
let yearAt = -Infinity;
let yearPending = false;

export const getYear = () => year;

function setYear(next: YearState) {
    year = next;
    listeners.forEach((l) => l());
}

/** Fetch the year unless we have a recent one. Called when the board is opened; most visitors never need it. */
export async function loadYear(opts: { fetch?: typeof fetch; search?: string; url?: string } = {}) {
    const search = opts.search ?? (typeof location !== 'undefined' ? location.search : '');
    const url = opts.url ?? API_URL;
    if (new URLSearchParams(search).get('training') === 'demo') return setYear({ status: 'ready', totals: DEMO_YEAR });
    if (!url) return setYear({ status: 'off', totals: null });
    if (yearPending || (year.totals && Date.now() - yearAt < REFRESH_MS)) return;
    yearPending = true;
    if (!year.totals) setYear({ status: 'loading', totals: null });
    let totals: YearTotals | null = null;
    try {
        const res = await (opts.fetch ?? fetch)(`${url}/training/year`);
        totals = res.ok ? yearFromApi(await res.json()) : null;
    } catch {
        // Offline or the API is down: handled below, like any other bad answer.
    }
    yearPending = false;
    if (totals) {
        yearAt = Date.now();
        setYear({ status: 'ready', totals });
    } else if (!year.totals) setYear({ status: 'error', totals: null });
}
