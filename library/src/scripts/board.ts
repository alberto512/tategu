/** Board: a card goes to another column with the pointer, with a finger that waits, or from its menu. */
import { announce } from './announce';
import { whenAdded } from './face';
import type { MenuSelectDetail } from './menu';
import { isFirst } from './once';
import { hold, isHolding, type Ordering, type Place, placeOf, putAt, tellMove } from './order';

const ROOT = '[data-tg-board]';
const CARD = '.tg-board-card';
/** Until then a press is a click, and a finger moves the page. */
const START_PX = 5;
const HOLD_MS = 280;
const SHAKE_PX = 8;

const cardsOf = (list: HTMLElement) => [
    ...list.querySelectorAll<HTMLElement>(`:scope > ${CARD}:not([data-leaving])`),
];

/** What each column and each menu say of the cards that they have now. */
function sync(root: HTMLElement): void {
    for (const column of root.querySelectorAll('.tg-board-column')) {
        const list = column.querySelector<HTMLElement>('.tg-board-list');
        const count = column.querySelector('[data-tg-count]');
        if (!list || !count) continue;
        const cards = cardsOf(list);
        if (count.textContent !== String(cards.length)) count.textContent = String(cards.length);
        cards.forEach((card, index) => {
            for (const item of card.querySelectorAll<HTMLElement>('[data-value^="tg-"]')) {
                const { value } = item.dataset;
                if (value?.startsWith('tg-to:'))
                    item.ariaChecked = String(value === `tg-to:${list.dataset.value}`);
                else {
                    const isEnd = value === 'tg-up' ? index === 0 : index === cards.length - 1;
                    item.ariaDisabled = isEnd ? 'true' : null;
                }
            }
        });
    }
}

function orderOf(root: HTMLElement): Ordering {
    const ordering: Ordering = {
        root,
        lists: [...root.querySelectorAll<HTMLElement>('.tg-board-list')],
        itemsOf: cardsOf,
        isSorted: root.dataset.ordered === undefined,
        onDrop: (card, from) => tellMove(card, from, ordering),
        onEnd: () => sync(root),
    };
    return ordering;
}

function moveTo(card: HTMLElement, place: Place, ordering: Ordering): void {
    const from = placeOf(card, ordering);
    if (!from || (from.list === place.list && from.index === place.index)) return;
    putAt(card, place, ordering, true);
    card.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const title = place.list.closest('.tg-board-column')?.querySelector('.tg-board-title');
    const name = title?.firstChild?.textContent?.trim() ?? '';
    announce(`${name}: ${place.index + 1} / ${cardsOf(place.list).length}`, card);
    tellMove(card, from, ordering);
}

/** What was pressed and is not known yet if it is a click, a move of the page or a card in the hand. */
let waiting: { event: PointerEvent; card: HTMLElement; root: HTMLElement; timer: number } | null =
    null;

function forget(): void {
    if (waiting) clearTimeout(waiting.timer);
    waiting = null;
}

function take(event: PointerEvent): void {
    if (!waiting) return;
    const { card, root, event: first } = waiting;
    forget();
    if (card.isConnected) hold(event, card, orderOf(root), first);
}

/** The click that comes after leaving it would open the card. */
function stopClick(): void {
    const stop = (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
    };
    document.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', stop, { capture: true }));
}

if (isFirst('boards')) {
    whenAdded(ROOT, (root) => {
        // One that is added, taken out or put back by the project counts too.
        new MutationObserver(() => {
            if (!isHolding()) sync(root);
        }).observe(root, { childList: true, subtree: true });
        // With a card in the hand the finger does not move the page.
        root.addEventListener('touchmove', (event) => isHolding() && event.preventDefault(), {
            passive: false,
        });
        root.addEventListener('contextmenu', (event) => {
            if (isHolding() || waiting?.event.pointerType === 'touch') event.preventDefault();
        });
        // A photograph or a link has its own way of being dragged.
        root.addEventListener('dragstart', (event) => event.preventDefault());
        sync(root);
    });
    document.addEventListener('pointerdown', (event) => {
        forget();
        const target = event.target instanceof Element ? event.target : null;
        const card = target?.closest<HTMLElement>(CARD);
        const root = card?.closest<HTMLElement>(ROOT);
        if (!card || !root || event.button !== 0 || event.ctrlKey || !event.isPrimary) return;
        if (target?.closest('button, input, [popover], .tg-board-more a')) return;
        const timer =
            event.pointerType === 'touch' ? window.setTimeout(() => take(event), HOLD_MS) : 0;
        waiting = { event, card, root, timer };
    });
    document.addEventListener('pointermove', (event) => {
        if (event.pointerId !== waiting?.event.pointerId) return;
        const { clientX, clientY, pointerType } = waiting.event;
        const far = Math.hypot(event.clientX - clientX, event.clientY - clientY);
        if (pointerType === 'touch') {
            if (far > SHAKE_PX) forget();
        } else if (event.buttons === 0) forget();
        else if (far > START_PX) take(event);
    });
    document.addEventListener(
        'pointerup',
        (event) => {
            if (event.pointerId === waiting?.event.pointerId) forget();
            if (isHolding(event) && document.querySelector(`${ROOT}[data-moves]`)) stopClick();
        },
        true,
    );
    document.addEventListener('pointercancel', forget);
    // Until it is known, too: the words that are chosen meanwhile would stay chosen.
    document.addEventListener('selectstart', (event) => {
        if (waiting) event.preventDefault();
    });
    // Before the project, for which these mean nothing.
    document.addEventListener(
        'tg-select',
        (event) => {
            const item = event.target as HTMLElement;
            const card = item.closest<HTMLElement>(CARD);
            const root = card?.closest<HTMLElement>(ROOT);
            const { value } = (event as CustomEvent<MenuSelectDetail>).detail;
            if (!card || !root || !/^tg-(up|down|to:)/.test(value)) return;
            event.stopPropagation();
            const ordering = orderOf(root);
            const from = placeOf(card, ordering);
            const list = value.startsWith('tg-to:')
                ? ordering.lists.find((one) => `tg-to:${one.dataset.value}` === value)
                : from?.list;
            if (!list || !from) return;
            const step = { 'tg-up': -1, 'tg-down': 1 }[value];
            const index = step ? from.index + step : cardsOf(list).length;
            if (!step && list === from.list) return;
            // When its menu is closed: moving it would close it without giving the focus back.
            const menu = item.closest<HTMLElement>('[popover]');
            const go = () => moveTo(card, { list, index }, ordering);
            if (!menu?.matches(':popover-open')) {
                go();
                return;
            }
            // The one of its opening may still be on its way.
            const onToggle = ({ newState }: ToggleEvent) => {
                if (newState !== 'closed') return;
                menu.removeEventListener('toggle', onToggle);
                go();
            };
            menu.addEventListener('toggle', onToggle);
        },
        true,
    );
}
