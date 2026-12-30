/** Calendar: today in a page without a server, and the days before it on a phone. */
import { day, toIso } from './day';
import { whenAdded } from './face';
import { isFirst } from './once';

/** Which month of which calendar: it is another element when it is drawn again. */
const nameOf = (month: HTMLElement) =>
    `${month.id} ${month.querySelector<HTMLTimeElement>('li:not([data-other]) > time')?.dateTime}`;
/** Where the earlier days were asked for. */
const opened = new Set<string>();

if (isFirst('calendars')) {
    // Today is not the day when the page was built.
    whenAdded('[data-tg-today]', (month) => {
        const now = new Date();
        const today = toIso(day(now.getFullYear(), now.getMonth(), now.getDate()));
        const one = month.querySelector<HTMLElement>(`[data-day="${today}"]`);
        if (!one) return;
        one.ariaCurrent = 'date';
        if (one.dataset.other !== undefined) return;
        // On a phone, what lasts several days is said again today.
        for (const event of one.querySelectorAll<HTMLElement>('[data-said]')) {
            delete event.dataset.said;
            delete one.dataset.none;
        }
        const past = [
            ...month.querySelectorAll<HTMLElement>('[data-day]:not([data-other])'),
        ].filter(({ dataset }) => (dataset.day ?? '') < today);
        for (const before of past) before.dataset.past = '';
        if (
            month.querySelector('[data-tg-month-earlier]') &&
            past.some(({ dataset }) => dataset.none === undefined) &&
            !opened.has(nameOf(month))
        )
            month.dataset.earlier = '';
    });
    document.addEventListener('click', ({ target }) => {
        const button = target instanceof Element && target.closest('[data-tg-month-earlier]');
        const month = button ? button.closest<HTMLElement>('.tg-month') : null;
        if (!month) return;
        opened.add(nameOf(month));
        delete month.dataset.earlier;
        // The button goes, and what it brings is in its place.
        const first = month.querySelector<HTMLElement>('[data-past]:not([data-none])');
        if (!first) return;
        first.tabIndex = -1;
        first.focus({ preventScroll: true });
    });
    // What was in sight stays, when the part of the page where it is changes.
    document.addEventListener('tg-refresh', ({ target }) => {
        if (!(target instanceof Element)) return;
        for (const month of [target, ...target.querySelectorAll('*')])
            if (
                month instanceof HTMLElement &&
                month.matches('.tg-month[data-earlier]') &&
                opened.has(nameOf(month))
            )
                delete month.dataset.earlier;
    });
}
