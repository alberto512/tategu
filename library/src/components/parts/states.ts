/** The arithmetic of StateLine: hours, days and what is between them. It runs in the server. */
import { round } from './chart';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
/** A day with 25 hours is still read by its hours. */
const HOURS_MAX = 25 * HOUR;

/** What the clock of a place says, as if it were UTC: with that, the hours are plain sums. */
export function clockOf(zone = 'UTC'): (instant: number) => number {
    if (zone === 'UTC') return (instant) => instant;
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        calendar: 'gregory',
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
    });
    return (instant) => {
        const of = Object.fromEntries(
            parts.formatToParts(instant).map(({ type, value }) => [type, Number(value)]),
        );
        const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = of;
        return Date.UTC(year, month - 1, day, hour, minute, second);
    };
}

/** `2027-01-08T23:40` is what the clock of the place said. With a zone, or as a `Date`, it is an instant. */
export function instantOf(value: string | Date, zone?: string): number {
    const isInstant = value instanceof Date || /T.*(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(value);
    if (isInstant && !zone)
        throw new Error('is an instant, and needs `timeZone` to know which hour that is');
    const read = value instanceof Date ? value.getTime() : Date.parse(value);
    const isWritten = value instanceof Date || /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d|$)/.test(value);
    // The 30th of February is read as the 2nd of March.
    const isDay =
        value instanceof Date ||
        (!Number.isNaN(read) &&
            new Date(value.slice(0, 10)).toISOString().startsWith(value.slice(0, 10)));
    if (!isWritten || !isDay || Number.isNaN(read))
        throw new Error('has to be as 2027-01-08T23:40');
    if (isInstant) return read;
    const said = Date.parse(value.includes('T') ? `${value}Z` : value);
    const clock = clockOf(zone);
    // Twice: the first one may fall at the other side of a change of hour.
    const near = said - (clock(said) - said);
    return said - (clock(near) - near);
}

export interface Span {
    /** `null` when nobody knows. */
    state: string | null;
    start: number;
    end: number;
}

/** Everything from the start to the end, in its order: also what is missing, and the same twice as one. */
export function wholeOf(spans: Span[], start: number, end: number): Span[] {
    const all: Span[] = [];
    const add = (state: string | null, from: number, to: number) => {
        if (to <= from) return;
        const before = all.at(-1);
        if (before?.state === state) before.end = to;
        else all.push({ state, start: from, end: to });
    };
    let at = start;
    for (const span of spans) {
        add(null, at, Math.min(span.start, end));
        add(span.state, Math.max(span.start, start), Math.min(span.end, end));
        at = Math.max(at, span.end);
    }
    add(null, at, end);
    return all;
}

const every = (step: number, start: number, end: number) => {
    const all: number[] = [];
    for (let at = Math.ceil(start / step) * step; at < end; at += step) all.push(at);
    return all;
};
const days = (step: number, start: number, end: number) =>
    every(DAY, start, end).filter((_, index) => index % step === 0);
const months = (step: number, start: number, end: number) =>
    every(DAY, start, end).filter((at) => {
        const date = new Date(at);
        return date.getUTCDate() === 1 && date.getUTCMonth() % step === 0;
    });

/** The round moments that are written between the two ends. `letters` is the longest of them. */
export function momentsOf(
    start: number,
    end: number,
    letters: number,
): { at: number; isWide: boolean }[] {
    const size = end - start;
    const name = letters * 7;
    /** What so many pixels take, in a line of this many. */
    const lastsIn = (line: number, pixels: number) => (pixels / line) * size;
    // Half of its name, and the whole one of the end.
    const isFree = (at: number, line: number) =>
        Math.min(at - start, end - at) >= lastsIn(line, name * 1.5 + 10);
    const steps =
        size <= HOURS_MAX
            ? [5, 10, 15, 30, 60, 120, 180, 240, 360, 720].map((step) => () => {
                  return size / (step * MINUTE) > 100 ? [] : every(step * MINUTE, start, end);
              })
            : [
                  // In a longer one, what is looked for is the month.
                  ...(size <= 45 * DAY ? [1, 2, 7, 14] : []).map(
                      (step) => () => days(step, start, end),
                  ),
                  ...[1, 2, 3, 6].map((step) => () => months(step, start, end)),
              ];
    const isApart = (all: number[], least: number) =>
        all.length > 0 &&
        all.every((at, index) => index === 0 || at - (all[index - 1] ?? 0) >= least);
    // The least room where the wide ones are seen, and the least where any is.
    const [wide, narrow] = [384, 240];
    const all =
        steps.map((step) => step()).find((one) => isApart(one, lastsIn(wide, name + 16))) ?? [];
    const few = [1, 2, 3, 4, 6]
        .map((step) => all.filter((_, index) => index % step === 0))
        .find((one) => isApart(one, lastsIn(narrow, name + 16)));
    return all
        .filter((at) => isFree(at, wide))
        .map((at) => ({ at, isWide: !few?.includes(at) || !isFree(at, narrow) }));
}

/** How the moments and what lasts are written, in one language. All of them are what the clock said. */
export function wordsOf(locale: string, start: number, end: number) {
    const isShort = end - start <= HOURS_MAX;
    const format = (options: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    const hour = format({ hour: 'numeric', minute: '2-digit' });
    const day = format({ day: 'numeric', month: 'short' });
    const both = format({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    const unit = (value: number, name: string) =>
        new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'short' }).format(
            value,
        );
    const isDays = (from: number, to: number) => from % DAY === 0 && to % DAY === 0;
    return {
        /** It is read by its hours, and not by its days. */
        isShort,
        /** A moment of the axis. The end of a day is still that day. */
        moment: (at: number) =>
            isShort ? hour.format(at) : day.format(at === end && at % DAY === 0 ? at - 1 : at),
        /** From when to when. */
        range: (from: number, to: number) => {
            if (!isShort)
                return isDays(from, to)
                    ? day.formatRange(from, to - 1)
                    : both.formatRange(from, to);
            // "9:30 – 10:45 AM": the half of the day is said once.
            const isOneDay = Math.floor(from / DAY) === Math.floor(to / DAY);
            return hour.resolvedOptions().hour12 && isOneDay
                ? hour.formatRange(from, to)
                : `${hour.format(from)} – ${hour.format(to)}`;
        },
        /** "1 hr 20 min", with two units at most. */
        lasts: (size: number) => {
            if (size > 0 && size < MINUTE)
                return unit(Math.max(1, Math.round(size / 1000)), 'second');
            const minutes = Math.round(size / MINUTE);
            const [large, small, most] =
                !isShort && minutes >= 1440
                    ? (['day', 'hour', 24] as const)
                    : (['hour', 'minute', 60] as const);
            const all = most === 24 ? Math.round(minutes / 60) : minutes;
            const [first, rest] = [Math.floor(all / most), all % most];
            return [first > 0 && unit(first, large), (rest > 0 || first === 0) && unit(rest, small)]
                .filter(Boolean)
                .join(' ');
        },
    };
}

/** Where a moment is, in hundredths. */
export const partOf = (at: number, start: number, end: number) =>
    round(((at - start) / (end - start)) * 100);
