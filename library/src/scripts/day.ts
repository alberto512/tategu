/**
 * Days as text, in any language: written as people write them, and read in almost any
 * way. A day is always a Date in UTC, where all of them have 24 hours.
 */
import { fold } from './fold';

export interface DayRules {
    locale: string;
    /** Without a year, or a month, it is the one that is nearest to this day. */
    near: Date;
    /** The first and the last one that can be chosen, as `2027-01-08`. */
    min?: string;
    max?: string;
}

/** 27 is 2027, and 98 is 1998. */
const FUTURE_YEARS = 20;
const SHOWN = { day: 'numeric', month: 'short', year: 'numeric' } as const;

export function day(year: number, month: number, date: number): Date {
    return new Date(Date.UTC(year, month, date));
}

export function toIso(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function fromIso(iso: string): Date | null {
    if (!/^\d{4}-\d\d-\d\d$/.test(iso)) return null;
    const date = new Date(`${iso}T00:00:00Z`);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    // The calendar of the native date, also where another one is usual.
    return new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' });
}

export function format(
    locale: string,
    date: Date,
    options: Intl.DateTimeFormatOptions = SHOWN,
): string {
    return formatter(locale, options).format(date);
}

const wordsIn = (text: string): string[] => text.match(/[\p{L}\p{M}]+/gu) ?? [];
const lettersOf = (text: string): string => wordsIn(fold(text)).join('');

interface Language {
    /** What each month is called: alone, inside a date, whole and short. */
    months: Set<string>[];
    /** Words of a date that are not its month: the days of the week, "de", "年". */
    noise: Set<string>;
    order: ('day' | 'month' | 'year')[];
    /** Its ten figures, that may not be 0 to 9. */
    figures: string[];
}

const languages = new Map<string, Language>();

function languageOf(locale: string): Language {
    const known = languages.get(locale);
    if (known) return known;

    const noise = new Set<string>();
    const months = Array.from({ length: 12 }, (_, month) => {
        const names = new Set<string>();
        for (const size of ['long', 'short'] as const) {
            names.add(lettersOf(format(locale, day(2024, month, 1), { month: size })));
            const options = { ...SHOWN, month: size };
            // In "1月" the month is the figure.
            for (const { type, value } of formatter(locale, options).formatToParts(
                day(2024, month, 1),
            ))
                if (type === 'month' && !/\p{Nd}/u.test(value)) names.add(lettersOf(value));
                else for (const word of wordsIn(fold(value))) noise.add(word);
        }
        names.delete('');
        return names;
    });
    for (let index = 0; index < 7; index++)
        for (const weekday of ['long', 'short'] as const) {
            const name = format(locale, day(2024, 0, index + 1), { weekday });
            for (const word of wordsIn(fold(name))) noise.add(word);
        }
    const order = formatter(locale, { day: 'numeric', month: 'numeric', year: 'numeric' })
        .formatToParts(day(2024, 0, 1))
        .map(({ type }) => type)
        .filter((type) => type === 'day' || type === 'month' || type === 'year');
    const figures = [
        ...new Intl.NumberFormat(locale, { useGrouping: false }).format(9_876_543_210),
    ].reverse();
    // A name with figures says nothing: in Japanese, all of them are the same letter.
    const isNumbered = new Set(months.flatMap((names) => [...names])).size < 12;
    const language = {
        months: isNumbered ? months.map(() => new Set<string>()) : months,
        noise,
        order,
        figures,
    };
    languages.set(locale, language);
    return language;
}

/** Also when several are written together, as "日火曜日". */
function isNoise({ noise }: Language, word: string): boolean {
    if (noise.has(word) || !/\p{Script=Han}/u.test(word)) return noise.has(word);
    const longest = [...noise].sort((a, b) => b.length - a.length);
    return longest.reduce((rest, one) => rest.replaceAll(one, ''), word) === '';
}

/** The month of a word: "jan", "enero", "sept". -1 when it is none, or could be two. */
function monthOf({ months }: Language, word: string): number {
    const exact = months.findIndex((names) => names.has(word));
    if (exact >= 0 || word.length < 3) return exact;
    const found = months.flatMap((names, month) =>
        [...names].some((name) => name.startsWith(word)) ? [month] : [],
    );
    return found.length === 1 ? (found[0] ?? -1) : -1;
}

/** Which month is said, and -1 when the words are not of a day. */
function monthIn(language: Language, text: string, figures: number): number | undefined {
    const words = wordsIn(text);
    if (words.length === 0) return undefined;
    const said = words.map((word) => ({ word, month: monthOf(language, word) }));
    const months = said.filter(({ month }) => month >= 0);
    // "mar, 12 ene": of the two, Tuesday is the one that is also a day of the week. And in
    // "mar 12/1/2027" the month is already there as a figure.
    const sure = months.filter(({ word }) => !isNoise(language, word));
    const chosen = sure.at(-1) ?? (figures < 3 ? months.at(-1) : undefined);
    if (chosen) return chosen.month;
    if (words.every((word) => isNoise(language, word))) return undefined;
    // With points or marks between its letters, as "ม.ค.".
    const letters = lettersOf(text);
    const inside = language.months
        .flatMap((names, month) => [...names].map((name) => ({ name, month })))
        .filter(({ name }) => name.length > 1 && letters.includes(name))
        .sort((a, b) => b.name.length - a.name.length)[0];
    return inside?.month ?? -1;
}

function fullYear(text: string): number {
    const year = Number(text);
    if (text.length > 2) return year;
    const now = new Date().getFullYear();
    const century = Math.floor(now / 100) * 100;
    return year <= (now + FUTURE_YEARS) % 100 ? century + year : century - 100 + year;
}

/** Reads a day. `null` when it is not one, or when it is not clear which. */
export function readDay(text: string, { locale, near, min = '', max = '' }: DayRules): Date | null {
    const language = languageOf(locale);
    const { order, figures } = language;
    const clean = [...fold(text)]
        .map((letter) => (figures.includes(letter) ? String(figures.indexOf(letter)) : letter))
        .join('');
    let digits: string[] = clean.match(/\d+/g) ?? [];
    const month = monthIn(language, clean, digits.length);
    if (month === -1 || digits.length === 0 || digits.length > 3) return null;
    if (month !== undefined && digits.length > 2) return null;

    const found: { day?: string; month?: string; year?: string } = {};
    const fill = (types: ('day' | 'month' | 'year')[]) => {
        types.forEach((type, index) => {
            found[type] = digits[index];
        });
    };
    // All together: 08012027, 080127.
    let [only = ''] = digits;
    if (digits.length === 1 && month === undefined && /^(\d{6}|\d{8})$/.test(only)) {
        let at = 0;
        digits = order.map((type) => {
            const size = type === 'year' && only.length === 8 ? 4 : 2;
            at += size;
            return only.slice(at - size, at);
        });
        [only = ''] = digits;
    }
    if (month !== undefined) fill(only.length > 2 ? ['year', 'day'] : ['day', 'year']);
    else if (digits.length === 3) fill(only.length > 2 ? ['year', 'month', 'day'] : order);
    else if (digits.length === 2) fill(order.filter((type) => type !== 'year'));
    else fill(['day']);

    // Three figures, or five, are a slip of the finger and not a year.
    if (found.year && !/^(\d{2}|[1-9]\d{3})$/.test(found.year)) return null;
    const date = Number(found.day);
    const at = month ?? (found.month ? Number(found.month) - 1 : near.getUTCMonth());
    const start = near.getUTCFullYear();
    // Four at each side: enough for the 29 of February.
    const years = found.year
        ? [fullYear(found.year)]
        : Array.from({ length: 9 }, (_, index) => start - 4 + index);
    // The 31 of February is not a day.
    const days = years
        .map((year) => day(year, at, date))
        .filter((one) => one.getUTCMonth() === at && one.getUTCDate() === date);
    const allowed = days.filter(
        (one) => (!min || toIso(one) >= min) && (!max || toIso(one) <= max),
    );
    const distance = (one: Date) => Math.abs(one.getTime() - near.getTime());
    const [nearest] = (allowed.length > 0 ? allowed : days).sort(
        (a, b) => distance(a) - distance(b),
    );
    return nearest ?? null;
}

interface End {
    label?: string;
    value?: string;
}

/** "8 – 12 Jan", or "From 8 Jan" when there is only one. The year, only when it is not the one of now. */
export function rangeText(
    locale: string,
    from: End,
    to: End,
    year = new Date().getFullYear(),
): string {
    const [first, last] = [from.value, to.value].map((iso) => fromIso(iso ?? ''));
    const isNow = [first, last].every((date) => !date || date.getUTCFullYear() === year);
    const options = isNow ? ({ day: 'numeric', month: 'short' } as const) : SHOWN;
    if (first && last && first <= last) return formatter(locale, options).formatRange(first, last);
    const one = first ?? last;
    if (!one) return '';
    return `${(first ? from : to).label ?? ''} ${format(locale, one, options)}`.trim();
}
