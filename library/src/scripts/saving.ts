/** SaveState: what is said while something saves itself. */
import { announce } from './announce';
import { isFirst } from './once';

export type SaveState = 'saved' | 'saving' | 'waiting' | 'failed';

/** What takes less than this is not seen: it would blink with each word. */
const WAIT_MS = 500;
const waits = new WeakMap<HTMLElement, number>();

const show = (element: HTMLElement, state: SaveState) => {
    // The button that was pressed goes away: the focus stays near it.
    if (state !== 'failed' && element.contains(document.activeElement)) {
        element.tabIndex = -1;
        element.focus({ preventScroll: true });
    }
    element.dataset.state = state;
};

export function setSaveState(element: HTMLElement | null | undefined, state: SaveState): void {
    if (!element) return;
    clearTimeout(waits.get(element));
    // What the server drew has been read already.
    element.dataset.said ??= element.dataset.state ?? 'saved';
    if (state === 'saving') {
        waits.set(element, window.setTimeout(show, WAIT_MS, element, state));
        return;
    }
    const was = element.dataset.said;
    element.dataset.said = state;
    // That it is saved is only news after it was not.
    if (state !== was)
        announce(element.querySelector(`[data-for="${state}"] > span`)?.textContent ?? '', element);
    show(element, state);
}

if (isFirst('saving'))
    document.addEventListener('click', ({ target }) => {
        const button = target instanceof Element ? target.closest('[data-tg-saving-retry]') : null;
        const root = button?.closest<HTMLElement>('[data-tg-saving]');
        if (!root) return;
        // If it fails again, it is said again.
        root.dataset.said = 'retry';
        root.dispatchEvent(new CustomEvent('tg-retry', { bubbles: true }));
    });
