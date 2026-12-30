/** FilterMenu: how many are chosen, the arrows, and the button that takes them all out. */
import { closeWhenLeft } from './away';
import { whenAdded } from './face';
import { isFirst } from './once';
import { markSide } from './place';

const ROOT = '[data-tg-filter]';
const LIST = '[data-tg-filter-list]';

const listOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>(LIST) : null;
const boxesOf = (root: Element) => [
    ...root.querySelectorAll<HTMLInputElement>('input:is([type="checkbox"], [type="radio"])'),
];
const stopsOf = (list: Element) =>
    [...list.querySelectorAll<HTMLElement>('input:not(:disabled), button')].filter(
        (one) => !one.closest('[hidden]'),
    );

function sync(root: Element): void {
    const ticked = boxesOf(root).filter((box) => box.checked);
    const chosen = ticked.length;
    const count = root.querySelector('[data-tg-filter-count]');
    const foot = root.querySelector<HTMLElement>('[data-tg-filter-foot]');
    if (count) count.textContent = chosen ? String(chosen) : '';
    if (foot) foot.hidden = ticked.every((box) => box.disabled);
    // With only one answer, the button says it.
    const now = root.querySelector('[data-tg-filter-now]');
    const said = ticked[0]?.closest('label')?.querySelector('.tg-item-label')?.textContent;
    if (!now || !said || now.textContent === said) return;
    now.textContent = said;
    const trigger = root.querySelector<HTMLElement>('[popovertarget]');
    if (trigger) trigger.ariaLabel = `${root.getAttribute('data-tg-filter')}: ${said}`;
}

function clear(root: Element): void {
    const boxes = boxesOf(root).filter((box) => box.checked && !box.disabled);
    for (const box of boxes) box.checked = false;
    // The button goes away with the focus on it.
    root.querySelector<HTMLElement>(LIST)?.focus({ preventScroll: true });
    // Once: whoever listens asks the server only one time.
    for (const type of ['input', 'change'])
        boxes[0]?.dispatchEvent(new Event(type, { bubbles: true }));
    sync(root);
}

if (isFirst('filters')) {
    closeWhenLeft(LIST);
    const syncAll = () => document.querySelectorAll(ROOT).forEach(sync);
    whenAdded(ROOT, sync);
    document.addEventListener('reset', () => setTimeout(syncAll));
    window.addEventListener('pageshow', () => setTimeout(syncAll));

    document.addEventListener('change', ({ target }) => {
        const root = target instanceof Element && target.closest(ROOT);
        if (root) sync(root);
    });
    // One answer: there is nothing else to do in it.
    document.addEventListener('click', ({ target }) => {
        if (target instanceof Element && target.matches(`${LIST} input[type="radio"]`))
            listOf(target)?.hidePopover();
    });
    document.addEventListener('click', ({ target }) => {
        if (!(target instanceof Element) || !target.closest('[data-tg-filter-clear]')) return;
        const root = target.closest(ROOT);
        if (root) clear(root);
    });
    document.addEventListener(
        'beforetoggle',
        (event) => {
            const list = event.target;
            if (!(list instanceof HTMLElement) || !list.matches(LIST)) return;
            if ((event as ToggleEvent).newState !== 'open') return;
            requestAnimationFrame(() => {
                const trigger = list.parentElement?.querySelector<HTMLElement>('[popovertarget]');
                markSide(list, trigger ?? null);
                // Whoever is quick with Tab is already in it.
                if (list.contains(document.activeElement)) return;
                if (trigger?.matches(':focus-visible')) stopsOf(list)[0]?.focus();
                else list.focus({ preventScroll: true });
            });
        },
        true,
    );
    document.addEventListener('keydown', (event) => {
        const list = listOf(event.target);
        if (!list || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === 'Enter' && document.activeElement?.matches('input[type="radio"]')) {
            event.preventDefault();
            (document.activeElement as HTMLElement).click();
            return;
        }
        const stops = stopsOf(list);
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const next = {
            ArrowDown: (at + 1) % stops.length,
            ArrowUp: (at < 1 ? stops.length : at) - 1,
            Home: 0,
            End: stops.length - 1,
        }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        stops[next]?.focus();
    });
    // The highlight goes along with the pointer, as in a Menu.
    document.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
        const item = listOf(event.target) && event.target.closest('.tg-item');
        const stop = item?.matches('button') ? item : item?.querySelector('input:not(:disabled)');
        if (stop instanceof HTMLElement && stop !== document.activeElement)
            stop.focus({ preventScroll: true });
    });
}
