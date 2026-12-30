/** Puts things in order with a pointer: the lines of a Repeater, the rows of a List, the cards of a Board. */
import { isCalm, timing } from './motion';
import { isFirst } from './once';

export interface Place {
    list: HTMLElement;
    index: number;
}

/** Among what one can be moved, and what to do when it is left in another place. */
export interface Ordering {
    root: HTMLElement;
    /** With several it goes from one to another, and in any direction. */
    lists: HTMLElement[];
    itemsOf: (list: HTMLElement) => HTMLElement[];
    onDrop: (item: HTMLElement, from: Place) => void;
    /** It is not in the hand any more, whether it moved or not. */
    onEnd?: () => void;
    /** Each list has an order that nobody changes: only from one to another. */
    isSorted?: boolean;
}

export interface MoveDetail {
    /** The `data-value` of what was moved. */
    value: string;
    /** The `data-value` of the list where it was, and of the one where it is: in a Board, its columns. */
    from: string;
    to: string;
    /** Its place, from 0. */
    index: number;
    /** Puts it back where it was. */
    restore: () => void;
}

/** Less than this is a press. */
const SHAKE_PX = 4;
/** This near an edge of what moves, it moves. */
const EDGE_PX = 56;

interface Held extends Ordering {
    item: HTMLElement;
    from: Place;
    /** The pointer that has it: another finger does nothing. */
    pointerId: number;
    grab: { x: number; y: number };
    /** Where the pointer is. */
    x: number;
    y: number;
}
let held: Held | null = null;

/** Where it is in the window without what is being animated: the place that the page gives it. */
function spotOf(item: HTMLElement, list: HTMLElement): { x: number; y: number } {
    const box = list.getBoundingClientRect();
    const isIn = item.offsetParent === list;
    return {
        x: box.left + item.offsetLeft - (isIn ? list.scrollLeft : list.offsetLeft),
        y: box.top + item.offsetTop - (isIn ? list.scrollTop : list.offsetTop),
    };
}

export function placeOf(item: HTMLElement, { lists, itemsOf }: Ordering): Place | null {
    const list = lists.find((one) => one.contains(item));
    return list ? { list, index: itemsOf(list).indexOf(item) } : null;
}

/** Puts one in another place, and the ones that make room slide. `isSeen` when it has to slide too. */
export function putAt(
    item: HTMLElement,
    { list, index }: Place,
    ordering: Ordering,
    isSeen = false,
): void {
    const now = placeOf(item, ordering);
    if (!now || (now.list === list && now.index === index)) return;
    const { itemsOf } = ordering;
    const lists = new Set([now.list, list]);
    const old = [...lists].flatMap((one) => itemsOf(one).map((each) => [each, one] as const));
    const before = new Map(old.map(([each, one]) => [each, spotOf(each, one)]));
    const there = itemsOf(list);
    if (now.list === list) {
        // Not the one that is moved: it would lose the pointer and the focus.
        if (index > now.index)
            for (const one of there.slice(now.index + 1, index + 1)) item.before(one);
        else for (const one of there.slice(index, now.index).reverse()) item.after(one);
    } else {
        const focused = document.activeElement;
        const hadFocus = focused instanceof HTMLElement && item.contains(focused);
        const next = there[index];
        if (next) next.before(item);
        else if (there.length > 0) there.at(-1)?.after(item);
        else list.prepend(item);
        if (hadFocus) focused.focus({ preventScroll: true });
    }
    if (isCalm()) return;
    // All are measured before the first one moves: in turns, each one would place the page again.
    const after = [...lists].flatMap((one) =>
        itemsOf(one).map((each) => ({ each, is: spotOf(each, one) })),
    );
    const time = timing('fast');
    for (const { each, is } of after) {
        const was = before.get(each);
        if (!was || (each === item && !isSeen)) continue;
        const [x, y] = [was.x - is.x, was.y - is.y];
        if (x || y) each.animate({ transform: [`translate(${x}px, ${y}px)`, 'none'] }, time);
    }
}

/** What is said to the project: `tg-move`, from what was moved. */
export function tellMove(item: HTMLElement, from: Place, ordering: Ordering): void {
    const place = placeOf(item, ordering);
    if (!place) return;
    item.dispatchEvent(
        new CustomEvent<MoveDetail>('tg-move', {
            bubbles: true,
            detail: {
                value: item.dataset.value ?? '',
                from: from.list.dataset.value ?? '',
                to: place.list.dataset.value ?? '',
                index: place.index,
                restore: () => putAt(item, from, ordering, true),
            },
        }),
    );
}

/** What moves in one direction when there is more than what is seen. */
function scrollerOf(element: Element, side: 'x' | 'y'): Element {
    for (let one: Element | null = element; one; one = one.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(one);
        const isLong =
            side === 'y'
                ? one.scrollHeight > one.clientHeight && /auto|scroll/.test(overflowY)
                : one.scrollWidth > one.clientWidth && /auto|scroll/.test(overflowX);
        if (isLong) return one;
    }
    return document.scrollingElement ?? document.documentElement;
}

/** What cuts what goes out of it: a card in the hand stays inside. */
function edgesOf(element: Element | null): {
    left: number;
    right: number;
    top: number;
    bottom: number;
} {
    for (let one = element; one && one !== document.body; one = one.parentElement)
        if (getComputedStyle(one).overflowX !== 'visible') return one.getBoundingClientRect();
    return { left: -Infinity, right: Infinity, top: -Infinity, bottom: Infinity };
}

/** Between two, and from the first one when it does not fit. */
const between = (least: number, value: number, most: number) =>
    Math.max(least, Math.min(value, most));

/** How much, from how near of an edge. */
function pull(at: number, start: number, end: number): number {
    return (at < start + EDGE_PX ? at - start - EDGE_PX : Math.max(0, at - end + EDGE_PX)) / 5;
}

/** One can be taken to where it is not seen yet. */
function scrollAlong(): void {
    if (!held) return;
    requestAnimationFrame(scrollAlong);
    if (!isDragged) return;
    const { root, lists, x, y } = held;
    const tall = scrollerOf(root, 'y');
    const box = tall.getBoundingClientRect();
    const before = [tall.scrollTop];
    const down = pull(y, Math.max(0, box.top), Math.min(innerHeight, box.bottom));
    if (down) tall.scrollBy({ top: down, behavior: 'instant' });
    let hasMoved = tall.scrollTop !== before[0];
    if (lists.length > 1) {
        const wide = scrollerOf(lists[0] ?? root, 'x');
        const { left, right } = wide.getBoundingClientRect();
        const was = wide.scrollLeft;
        const along = pull(x, Math.max(0, left), Math.min(innerWidth, right));
        if (along) wide.scrollBy({ left: along, behavior: 'instant' });
        hasMoved ||= wide.scrollLeft !== was;
    }
    if (hasMoved) drag();
}

const middleOf = (item: HTMLElement, list: HTMLElement) =>
    spotOf(item, list).y + item.offsetHeight / 2;

/** Up or down in its own list. With its edges, and not its middle: a tall one passes over a short one too. */
function alongList(item: HTMLElement, items: HTMLElement[], list: HTMLElement, top: number) {
    const at = items.indexOf(item);
    const up = items.findIndex((one, index) => index < at && top < middleOf(one, list));
    const down = items.findLastIndex(
        (one, index) => index > at && top + item.offsetHeight > middleOf(one, list),
    );
    return up >= 0 ? up : down >= 0 ? down : at;
}

function drag(): void {
    if (!held) return;
    const { item, lists, itemsOf, grab, isSorted, x } = held;
    const now = placeOf(item, held);
    if (!now) return;
    let left = x - grab.x;
    let top = held.y - grab.y;
    if (lists.length === 1) {
        const items = itemsOf(now.list);
        const [first, last] = [items[0] ?? item, items.at(-1) ?? item];
        const end = spotOf(last, now.list).y + last.offsetHeight - item.offsetHeight;
        top = Math.min(end, Math.max(spotOf(first, now.list).y, top));
        left = spotOf(item, now.list).x;
        putAt(item, { list: now.list, index: alongList(item, items, now.list, top) }, held);
    } else {
        const gapTo = (list: HTMLElement) => {
            const box = list.getBoundingClientRect();
            return Math.max(box.left - x, x - box.right, 0);
        };
        const list = [...lists].sort((a, b) => gapTo(a) - gapTo(b))[0] ?? now.list;
        const items = itemsOf(list);
        const middle = top + item.offsetHeight / 2;
        if (list !== now.list) {
            const index = isSorted
                ? items.length
                : items.filter((one) => middleOf(one, list) < middle).length;
            putAt(item, { list, index }, held);
        } else if (!isSorted) putAt(item, { list, index: alongList(item, items, list, top) }, held);
        for (const one of lists) one.toggleAttribute('data-over', one === list);
        const edges = edgesOf(list);
        left = between(edges.left + 4, left, edges.right - item.offsetWidth - 4);
        top = between(edges.top + 4, top, edges.bottom - item.offsetHeight - 4);
    }
    const place = placeOf(item, held);
    if (!place) return;
    const spot = spotOf(item, place.list);
    item.style.transform = `translate(${left - spot.x}px, ${top - spot.y}px)`;
}

function drop(): void {
    if (!held) return;
    const { item, from, root, lists, onDrop, onEnd } = held;
    const place = placeOf(item, held);
    held = null;
    delete item.dataset.moving;
    delete root.dataset.moves;
    for (const one of lists) one.removeAttribute('data-over');
    const { transform } = item.style;
    item.style.transform = '';
    if (transform && !isCalm()) {
        // Over the others until it is in its place.
        item.dataset.landing = '';
        const land = item.animate({ transform: [transform, 'none'] }, timing('fast'));
        const isDown = () => delete item.dataset.landing;
        land.finished.then(isDown, isDown);
    }
    if (place && (place.list !== from.list || place.index !== from.index)) onDrop(item, from);
    onEnd?.();
}

/** Back where it was. */
function cancel(): void {
    if (!held) return;
    putAt(held.item, held.from, held);
    drop();
}

/** With an event, whether it is of the pointer that has it. */
export const isHolding = (event?: PointerEvent) =>
    held !== null && (!event || event.pointerId === held.pointerId);

let isDragged = false;
/** The click that comes after dragging is not a press. */
export const wasDragged = () => isDragged;

/** From when it is pressed until it is left. `at` is where the pointer took it. */
export function hold(
    event: PointerEvent,
    item: HTMLElement,
    ordering: Ordering,
    at: { clientX: number; clientY: number } = event,
): void {
    const from = placeOf(item, ordering);
    if (held || !from) return;
    // Not from what goes to another list: what is taken out of the page loses the pointer.
    const holder = ordering.lists.length > 1 ? ordering.root : (event.target as Element);
    holder.setPointerCapture(event.pointerId);
    const box = item.getBoundingClientRect();
    isDragged = false;
    held = {
        ...ordering,
        item,
        from,
        pointerId: event.pointerId,
        grab: { x: at.clientX - box.left, y: at.clientY - box.top },
        x: event.clientX,
        y: event.clientY,
    };
    item.dataset.moving = '';
    ordering.root.dataset.moves = '';
    requestAnimationFrame(scrollAlong);
}

if (isFirst('orders')) {
    document.addEventListener('pointermove', (event) => {
        if (!held || !isHolding(event)) return;
        const { clientX, clientY } = event;
        // A menu of the system may keep for itself that the mouse was released.
        if (event.pointerType === 'mouse' && event.buttons === 0) {
            cancel();
            return;
        }
        // A finger is never quite still.
        const box = held.item.getBoundingClientRect();
        if (!isDragged) {
            const x = Math.abs(clientX - box.left - held.grab.x);
            const y = Math.abs(clientY - box.top - held.grab.y);
            if (Math.max(x, y) < SHAKE_PX) return;
            isDragged = true;
        }
        held.x = clientX;
        held.y = clientY;
        drag();
    });
    for (const type of ['pointerup', 'lostpointercapture'] as const)
        document.addEventListener(type, (event) => {
            if (isHolding(event)) drop();
        });
    // What it passes over is not chosen as a text is.
    document.addEventListener('selectstart', (event) => {
        if (held) event.preventDefault();
    });
    // The system took the gesture: nobody left it there.
    document.addEventListener('pointercancel', (event) => {
        if (isHolding(event)) cancel();
    });
    document.addEventListener(
        'keydown',
        (event) => {
            if (!held || event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            cancel();
        },
        true,
    );
}
