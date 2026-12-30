/** FilterDates: its button says the days that are chosen, and one button takes them out. */
import { rangeText } from './day';
import { whenAdded } from './face';
import './popover';
import { isFirst } from './once';

const ROOT = '[data-tg-filter-dates]';
const daysOf = (root: Element) => [
    ...root.querySelectorAll<HTMLInputElement>('input[type="date"]'),
];

function sync(root: HTMLElement): void {
    const [from, to] = daysOf(root);
    const now = root.querySelector('[data-tg-filter-now]');
    const label = root.dataset.tgFilterDates ?? '';
    if (!from || !to || !now) return;
    const said = rangeText(
        root.dataset.locale ?? 'en',
        { label: root.dataset.from, value: from.value },
        { label: root.dataset.to, value: to.value },
    );
    now.textContent = said || label;
    const button = root.querySelector<HTMLElement>('[popovertarget]');
    if (button) button.ariaLabel = said ? `${label}: ${said}` : null;
    const clear = root.querySelector<HTMLElement>('[data-tg-filter-dates-clear]');
    if (clear) clear.hidden = !said;
}

if (isFirst('filterDays')) {
    const syncAll = () => document.querySelectorAll<HTMLElement>(ROOT).forEach(sync);
    whenAdded(ROOT, sync);
    document.addEventListener('reset', () => setTimeout(syncAll));
    window.addEventListener('pageshow', () => setTimeout(syncAll));
    document.addEventListener('change', ({ target }) => {
        const root = target instanceof Element && target.closest<HTMLElement>(ROOT);
        if (root) sync(root);
    });
    document.addEventListener('click', ({ target }) => {
        const clear =
            target instanceof Element ? target.closest('[data-tg-filter-dates-clear]') : null;
        const root = clear?.closest<HTMLElement>(ROOT);
        if (!root) return;
        const given = daysOf(root).filter(({ value }) => value);
        for (const one of given) one.value = '';
        // The button goes away with the focus on it.
        clear?.closest<HTMLElement>('[popover]')?.focus({ preventScroll: true });
        for (const one of given) one.dispatchEvent(new Event('change', { bubbles: true }));
    });
}
