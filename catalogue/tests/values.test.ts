import { namesShown, pathOf, scaleOf } from '../../library/src/components/parts/chart';
import {
    clockOf,
    instantOf,
    momentsOf,
    wholeOf,
    wordsOf,
} from '../../library/src/components/parts/states';
import { day, format, fromIso, readDay, toIso } from '../../library/src/scripts/day.ts';
import { expect, test } from './test';

/** What is worked out without a page: days, hours and axes. */

const read = (text: string, locale: string, rules = {}) => {
    const date = readDay(text, { locale, near: day(2026, 11, 27), ...rules });
    return date && toIso(date);
};

test('a day that was written is read again, in every language', () => {
    const locales =
        'en-GB en-US es pt-BR fr it de nl sv da nb fi pl cs hu ro tr ru uk el ja zh ko th ar-EG fa he hi vi';
    for (const locale of locales.split(' '))
        for (let month = 0; month < 12; month++)
            for (const long of [undefined, { dateStyle: 'full' }, { dateStyle: 'long' }] as const) {
                const text = format(locale, day(2027, month, 12), long);
                expect
                    .soft(read(text, locale), `${locale}: ${text}`)
                    .toBe(toIso(day(2027, month, 12)));
            }
});

test('a day without a year is the nearest, and a slip of the finger is not a day', () => {
    expect(read('8/1', 'en-GB')).toBe('2027-01-08');
    expect(read('1/8', 'en-US')).toBe('2027-01-08');
    expect(read('20 dec', 'en-GB')).toBe('2026-12-20');
    expect(read('12/1', 'en-GB', { min: '2028-01-11', max: '2028-01-22' })).toBe('2028-01-12');
    expect(read('29/2', 'en-GB')).toBe('2028-02-29');
    expect(read('mar 12/1/2027', 'es')).toBe('2027-01-12');
    expect(read('12 mar', 'es')).toBe('2027-03-12');
    for (const text of [
        '8/1/202',
        '8/1/0000',
        '8/1/20277',
        '31/2/27',
        '8 of nothing',
        'x',
        '1/2/3/4',
    ])
        expect(read(text, 'en-GB'), text).toBeNull();
});

test('what is not a day is not one', () => {
    for (const text of ['2027-01-08T00:00:00.000Z', '8/1/2027', '2027-13-40', ''])
        expect(fromIso(text), text).toBeNull();
});

const at = (text: string) => Date.parse(`${text}Z`);

test('an hour is what the clock of the place said, also when it changes', () => {
    expect(instantOf('2027-01-08T23:40')).toBe(at('2027-01-08T23:40'));
    expect(instantOf('2027-01-08T23:40', 'Europe/Madrid')).toBe(at('2027-01-08T22:40'));
    expect(instantOf('2027-07-08', 'Europe/Madrid')).toBe(at('2027-07-07T22:00'));
    // The night with an hour less, before it and after it.
    expect(instantOf('2027-03-28T01:30', 'Europe/Madrid')).toBe(at('2027-03-28T00:30'));
    expect(instantOf('2027-03-28T03:30', 'Europe/Madrid')).toBe(at('2027-03-28T01:30'));
    expect(clockOf('Asia/Kolkata')(at('2027-01-08T00:00'))).toBe(at('2027-01-08T05:30'));
    // An instant without a place would be read as the hour of London, and nobody would see it.
    expect(() => instantOf('2027-01-08T23:40Z')).toThrow('timeZone');
    expect(() => instantOf(new Date())).toThrow('timeZone');
    for (const wrong of [
        '8/1/2027',
        '2027-02-30',
        '2027-02-30T10:00',
        '2027-01-08 23:40',
        '2027-13-01',
        '',
    ])
        expect(() => instantOf(wrong), wrong).toThrow('has to be as');
});

test('what is missing is said, and two that touch and are the same are one', () => {
    const spans = [
        { state: 'on', start: 10, end: 20 },
        { state: 'on', start: 20, end: 30 },
        { state: 'off', start: 40, end: 90 },
    ];
    expect(wholeOf(spans, 0, 60)).toEqual([
        { state: null, start: 0, end: 10 },
        { state: 'on', start: 10, end: 30 },
        { state: null, start: 30, end: 40 },
        { state: 'off', start: 40, end: 60 },
    ]);
    expect(wholeOf(spans, 45, 50)).toEqual([{ state: 'off', start: 45, end: 50 }]);
    expect(wholeOf([], 0, 5)).toEqual([{ state: null, start: 0, end: 5 }]);
});

test('between the ends there are round moments, and they do not touch', () => {
    const written = (start: string, end: string, letters: number) =>
        momentsOf(at(start), at(end), letters).map((one) =>
            new Date(one.at).toISOString().slice(5, 16),
        );
    expect(written('2027-01-07T23:12', '2027-01-08T07:03', 5)).toEqual([
        '01-08T02:00',
        '01-08T04:00',
    ]);
    // In three months, the first day of each.
    expect(written('2026-10-11T00:00', '2027-01-09T00:00', 6)).toEqual([
        '11-01T00:00',
        '12-01T00:00',
    ]);
    for (const hours of [0.2, 1, 3, 9, 24, 25, 26, 49, 24 * 8, 24 * 31, 24 * 100, 24 * 365]) {
        const [start, end] = [at('2026-10-11T07:13'), at('2026-10-11T07:13') + hours * 3_600_000];
        for (const [line, isWide] of [
            [384, true],
            [240, false],
        ] as const) {
            const all = momentsOf(start, end, 6).filter((one) => isWide || !one.isWide);
            const places = all.map((one) => ((one.at - start) / (end - start)) * line);
            // 6 letters of 7 px: the ends take a whole one, and each other a half at each side.
            const edges = [21, ...places, line - 21];
            for (const [index, place] of edges.entries())
                if (index > 0)
                    expect(place - (edges[index - 1] ?? 0), `${hours} h`).toBeGreaterThan(42);
        }
    }
});

test('what lasts and when it was are said in the way of each country', () => {
    const [start, end] = [at('2027-01-07T10:00'), at('2027-01-08T10:00')];
    const night = wordsOf('en-US', start, end);
    expect(night.lasts(80 * 60_000)).toBe('1 hr 20 min');
    expect(night.lasts(20_000)).toBe('20 sec');
    expect(night.lasts(0)).toBe('0 min');
    expect(night.lasts(24 * 3_600_000)).toBe('24 hr');
    const days = wordsOf('en-GB', at('2026-10-11T00:00'), at('2027-01-09T00:00'));
    expect(days.moment(at('2027-01-09T00:00'))).toBe('8 Jan');
    expect(days.range(at('2026-10-30T00:00'), at('2026-10-31T00:00'))).toBe('30 Oct');
    expect(days.lasts(26 * 3_600_000)).toBe('1 day 2 hrs');
    // Not "1 day 24 hrs".
    expect(days.lasts(48 * 3_600_000 - 60_000)).toBe('2 days');
});

test('the axis has round numbers that hold all the values', () => {
    expect(scaleOf([12, 28], true).ticks).toEqual([30, 20, 10, 0]);
    expect(scaleOf([-140, 460], true).ticks).toEqual([500, 250, 0, -250]);
    // Little empty space over the highest one.
    expect(scaleOf([4120], true).ticks[0]).toBe(5000);
    expect(scaleOf([10.6, 12.6], false).ticks).toEqual([13, 12.5, 12, 11.5, 11, 10.5]);
    // Nothing, or always the same: there is still an axis.
    for (const values of [[], [0], [5, 5]]) {
        const { ticks, at } = scaleOf(values, false);
        expect(ticks.length).toBeGreaterThan(1);
        expect(Number.isFinite(at(5))).toBe(true);
    }
    const { at } = scaleOf([0, 100], true);
    expect([at(100), at(50), at(0)]).toEqual([0, 50, 100]);
});

test('a line stops where there is no value, and never draws a higher one', () => {
    const { at } = scaleOf([0, 100], true);
    expect(pathOf([10, 20, null, 40], at).match(/M/g)).toHaveLength(2);
    const heights = [...pathOf([0, 100, 100, 0], at).matchAll(/ (-?[\d.]+)/g)].map(([, y]) =>
        Number(y),
    );
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    expect([...namesShown(12, 6)].sort((a, b) => a - b)).toEqual([1, 3, 5, 7, 9, 11]);
    // With little room, fewer of the same ones: another distance would leave only the last.
    expect([...namesShown(31, 3, namesShown(31, 6))]).toEqual([30, 18, 6]);
});
