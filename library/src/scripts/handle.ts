/** The handle of what is put in order: it is dragged, moved with the arrows, or pressed to choose up or down. */
import { announce } from './announce';
import './menu';
import type { MenuSelectDetail } from './menu';
import { hold, type Ordering, placeOf, putAt, wasDragged } from './order';
import { markSide } from './place';

export interface Handled {
    item: HTMLElement;
    ordering: Ordering;
}

const HANDLE = '[data-tg-move]';

/** Up or down, and it is said. */
function step({ item, ordering }: Handled, by: number): void {
    const from = placeOf(item, ordering);
    if (!from) return;
    const count = ordering.itemsOf(from.list).length;
    const index = from.index + by;
    if (index < 0 || index >= count) return;
    putAt(item, { list: from.list, index }, ordering, true);
    announce(`${index + 1} / ${count}`, item);
    ordering.onDrop(item, from);
}

/** One menu goes from handle to handle: with a menu in each line, a long list would be heavy. */
function openMenu(handle: HTMLElement, { item, ordering }: Handled, find: Find): void {
    const { root } = ordering;
    const model = root.querySelector<HTMLTemplateElement>('template[data-tg-mover]');
    const menu =
        root.querySelector<HTMLElement>('[data-tg-mover-open]') ??
        (model?.content.cloneNode(true) as DocumentFragment | undefined)?.querySelector('div');
    const from = placeOf(item, ordering);
    if (!menu || !from) return;
    if (!('tgMoverOpen' in menu.dataset)) {
        menu.dataset.tgMoverOpen = '';
        menu.addEventListener('tg-select', (event) => {
            // For the project this means nothing: it is told when it has moved.
            event.stopPropagation();
            const own = menu.parentElement?.querySelector(HANDLE);
            const now = own && find(own);
            const { value } = (event as CustomEvent<MenuSelectDetail>).detail;
            if (now) step(now, value === 'tg-up' ? -1 : 1);
        });
    }
    const last = ordering.itemsOf(from.list).length - 1;
    menu.querySelectorAll<HTMLElement>('[role="menuitem"]').forEach((one, index) => {
        one.ariaDisabled = from.index === (index === 0 ? 0 : last) ? 'true' : null;
    });
    for (const old of document.querySelectorAll<HTMLElement>(HANDLE))
        old.style.removeProperty('anchor-name');
    handle.style.setProperty('anchor-name', '--tg-menu');
    handle.after(menu);
    // Safari does not give the focus to a button that is pressed, and it comes back to it.
    handle.focus({ preventScroll: true });
    menu.showPopover();
    requestAnimationFrame(() => markSide(menu, handle));
}

type Find = (handle: Element) => Handled | null;

/** `find` says what each handle moves, and among what. */
export function listenHandles(find: Find): void {
    const of = (target: EventTarget | null) => {
        const handle = target instanceof Element ? target.closest<HTMLElement>(HANDLE) : null;
        const handled = handle && find(handle);
        return handled ? { handle, handled } : null;
    };
    document.addEventListener('pointerdown', (event) => {
        // With Control it is the other button of a Mac.
        const one = event.button === 0 && !event.ctrlKey ? of(event.target) : null;
        if (one) hold(event, one.handled.item, one.handled.ordering);
    });
    document.addEventListener('click', ({ target, detail }) => {
        const one = of(target);
        // The one of the keyboard or of a screen reader comes after no pointer.
        if (one && (detail === 0 || !wasDragged())) openMenu(one.handle, one.handled, find);
    });
    document.addEventListener('keydown', (event) => {
        const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        const one = by ? of(event.target) : null;
        if (!by || !one) return;
        event.preventDefault();
        step(one.handled, by);
    });
}
