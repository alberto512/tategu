/** DateRange: the second day cannot be before the first. */
import { announce } from './announce';
import './date';
import { whenAdded } from './face';
import { setFieldError } from './field';
import { isFirst } from './once';

const ROOT = '[data-tg-range]';

function daysOf(root: Element): HTMLInputElement[] {
    return [...root.querySelectorAll<HTMLInputElement>('input[type="date"]')];
}

/** What is seen is what the form checks. */
const faceOf = (day: HTMLInputElement) =>
    (document.getElementById(day.dataset.tgFacedBy ?? '') ?? day) as HTMLInputElement;

function follow(root: HTMLElement): void {
    const [first, last] = daysOf(root);
    if (!first || !last) return;
    const seen = faceOf(last);
    const isWrong = first.value !== '' && last.value !== '' && last.value < first.value;
    if (!isWrong && !root.hasAttribute('data-turned')) return;
    root.toggleAttribute('data-turned', isWrong);
    const message = (isWrong ? root.dataset.tgRange : faceOf(first).dataset.tgInvalid) ?? '';
    seen.dataset.tgInvalid = message;
    // What is written is not a day: the DatePicker says it.
    if (!isWrong && !last.value && seen.value) return;
    seen.setCustomValidity(isWrong ? '!' : '');
    setFieldError(last, isWrong ? message : '');
    if (isWrong && document.activeElement !== seen) announce(message, seen);
}

if (isFirst('ranges')) {
    whenAdded(ROOT, follow);
    document.addEventListener('change', ({ target }) => {
        const root = target instanceof Element && target.closest<HTMLElement>(ROOT);
        if (!root) return;
        // What the server said was about the days that there were.
        setFieldError(root, '');
        follow(root);
    });
    // Two days are one thing to choose: after the first one comes the calendar of the last one.
    document.addEventListener('tg-day-chosen', ({ target }) => {
        const root = target instanceof Element && target.closest(ROOT);
        const [first, last] = root ? daysOf(root) : [];
        if (!first || !last || target !== first || last.disabled || last.value >= first.value)
            return;
        faceOf(last).focus({ preventScroll: true });
        last.closest('[data-tg-date]')
            ?.querySelector<HTMLElement>('[data-tg-calendar]')
            ?.showPopover();
    });
    const followAll = () => document.querySelectorAll<HTMLElement>(ROOT).forEach(follow);
    document.addEventListener('reset', () => setTimeout(followAll));
    window.addEventListener('pageshow', () => setTimeout(followAll));
}
