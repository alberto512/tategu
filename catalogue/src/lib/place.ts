/** So that the links of an example do what they say: where one is goes in its address. */
export function placeIn(url: URL, name: string, first: string) {
    const to = (place: string) => {
        const next = new URL(url);
        next.searchParams.set(name, place);
        return next.pathname + next.search;
    };
    return { at: url.searchParams.get(name) ?? first, to };
}

/** The month that is seen, and the ones beside it, for a PeriodNav. */
export function monthIn(url: URL, name = 'month') {
    const { at, to } = placeIn(url, name, '2026-12');
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(at) ? at : '2026-12';
    const beside = (by: number) => {
        const date = new Date(`${month}-01T00:00Z`);
        date.setUTCMonth(date.getUTCMonth() + by);
        return date;
    };
    const say = (date: Date, options: Intl.DateTimeFormatOptions) =>
        date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
    const step = (by: number) => ({
        label: say(beside(by), { month: 'long' }),
        href: to(beside(by).toISOString().slice(0, 7)),
    });
    const text = say(beside(0), { month: 'long', year: 'numeric' });
    return { month, text, previous: step(-1), next: step(1) };
}
