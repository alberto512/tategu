/**
 * Toasts: short messages at the bottom, over everything.
 *
 * They wait while the pointer or the focus is on one of them, or while the page
 * is not in sight, so an undo never goes away under the hand. They go into the
 * modal that is open, because outside it nothing can be read or pressed.
 */

import { announce } from './announce';
import { isCalm, timing } from './motion';
import { isFirst } from './once';
import { topModal } from './top';

export interface ToastOptions {
    text: string;
    /** A second line, quieter. */
    detail?: string;
    /** `danger` stays until it is closed. */
    tone?: 'neutral' | 'ok' | 'danger';
    /** What undoes it, or goes to it. */
    action?: { label: string; run: () => void };
    /** What takes the focus after it, when what was pressed is gone. */
    returnTo?: HTMLElement | null;
}

const PLACE = '[data-tg-toasts]';
const SHORT_MS = 5000;
/** With something to press. */
const LONG_MS = 10_000;
/** Time to get to it with the keyboard. */
const KEYBOARD_MS = 30_000;
const LEAVE_MS = 140;
/** What a new one takes to be over the last one. */
const COVER_MS = 320;
/** Enter pressed twice on what undoes it is one answer, wherever the focus went. */
const DOUBLE_MS = 400;
const GAP = 8;

interface Shown {
    element: HTMLElement;
    left: number;
    /** 0 while it waits. */
    timer: number;
    since: number;
    close: () => void;
}

/** The newest first. */
const shown: Shown[] = [];
let isHeld = false;
let withKeyboard = false;
let answeredAt = Number.NEGATIVE_INFINITY;
/** The key that gave the answer is still down. */
let isAnswering = false;

let known: HTMLElement | null = null;
/** It goes into the modal that is open, and a modal may be taken out with it: then it comes back. */
function placeOf(): HTMLElement | null {
    known = document.querySelector<HTMLElement>(PLACE) ?? known;
    return known;
}

/** Inside the modal that is open, or back in the page. */
function raise(place: HTMLElement): void {
    const parent = topModal() ?? document.body;
    if (place.parentElement !== parent) {
        const focused = document.activeElement;
        const hadFocus = place.contains(focused);
        // The ones that were there do not come in again.
        if (place.querySelector(':scope > .tg-toast')) place.dataset.moving = '';
        parent.append(place);
        if (shown.length > 0) place.showPopover();
        if (hadFocus) (focused as HTMLElement).focus({ preventScroll: true });
        requestAnimationFrame(() => delete place.dataset.moving);
    } else if (shown.length > 0 && !place.matches(':popover-open')) place.showPopover();
}

/** How much it goes up to leave a bar in sight, or the dialog, or at least its foot, with its actions. */
function liftOver(place: HTMLElement): number {
    const dialog = topModal();
    const foot = dialog?.querySelector<HTMLElement>(':scope > .tg-dialog-foot');
    if (!dialog) {
        // The bar of the page at its foot, or where a message is written, as tall as it is.
        const bar = document.querySelector<HTMLElement>(
            '.tg-save[data-changed], .tg-action-bar, .tg-selection:not([hidden]), .tg-fill form[data-tg-write]',
        );
        return bar ? bar.offsetHeight + 8 : 0;
    }
    if (!foot?.offsetHeight) return 0;
    // Where it will be: not where it is while the dialog enters.
    const top = dialog.offsetTop + foot.offsetTop;
    const from = (window.innerWidth - place.offsetWidth) / 2;
    const isBeside =
        dialog.offsetLeft > from + place.offsetWidth ||
        dialog.offsetLeft + dialog.offsetWidth < from;
    const isOver = top + foot.offsetHeight < window.innerHeight - place.offsetHeight;
    if (isBeside || isOver) return 0;
    const hasRoom = dialog.offsetTop > place.offsetHeight;
    return window.innerHeight - (hasRoom ? dialog.offsetTop : top);
}

function arrange(): void {
    let up = 0;
    const place = placeOf();
    const front = shown[0]?.element;
    if (place && front) {
        place.style.setProperty('--tg-front', `${front.offsetHeight}px`);
        // It never gets narrower while there is one: the others would jump.
        place.style.setProperty('--tg-widest', `${place.offsetWidth}px`);
        place.style.setProperty('--tg-lift', `${liftOver(place)}px`);
    }
    shown.forEach(({ element }, index) => {
        element.dataset.behind = String(Math.min(index, 3));
        element.style.setProperty('--tg-up', `${up}px`);
        element.style.zIndex = String(shown.length - index);
        // What is only an edge cannot be pressed by mistake.
        element.inert = index > 0 && !isHeld;
        up += element.offsetHeight + GAP;
    });
}

function run(one: Shown): void {
    if (one.timer || isHeld || document.hidden || one.left === Number.POSITIVE_INFINITY) return;
    one.since = performance.now();
    one.timer = window.setTimeout(one.close, one.left);
}

function pause(one: Shown): void {
    if (!one.timer) return;
    clearTimeout(one.timer);
    one.timer = 0;
    one.left -= performance.now() - one.since;
}

function hold(value: boolean): void {
    if (isHeld === value) return;
    isHeld = value;
    placeOf()?.toggleAttribute('data-open', value);
    for (const one of shown) {
        if (value) {
            pause(one);
            // At least a moment more, when it is let go.
            one.left = Math.max(one.left, 2000);
        } else run(one);
    }
    arrange();
}

/** The ones that were there stay as they are until the new one is over them. */
function freeze(): void {
    for (const { element } of shown) {
        // Not `offsetWidth`: without its decimals the words would break in two lines.
        element.style.width = getComputedStyle(element).width;
        element.dataset.covered = '';
        setTimeout(() => {
            const { width, height } = getComputedStyle(element);
            element.style.width = '';
            delete element.dataset.covered;
            const now = getComputedStyle(element);
            if (!isCalm() && element.dataset.leaving === undefined)
                element.animate(
                    { width: [width, now.width], height: [height, now.height] },
                    timing('fast'),
                );
        }, COVER_MS);
    }
}

/** Only as many as there is room for. An error is the last one to go. */
function makeRoom(place: HTMLElement): void {
    const isTooHigh = () =>
        shown.reduce((sum, { element }) => sum + element.offsetHeight + GAP, 0) + liftOver(place) >
        window.innerHeight - 32;
    while (shown.length > 1 && isTooHigh()) {
        const old = shown.slice(1).reverse();
        (old.find(({ left }) => left !== Number.POSITIVE_INFINITY) ?? old[0])?.close();
    }
}

function check(place: HTMLElement): void {
    hold(place.matches(':hover') || place.contains(document.activeElement));
}

/** Shows a message. It returns the function that closes it. */
export function toast({
    text,
    detail = '',
    tone = 'neutral',
    action,
    returnTo,
}: ToastOptions): () => void {
    const place = placeOf();
    const template = place?.querySelector<HTMLTemplateElement>('[data-tg-toast]');
    const element = template?.content.firstElementChild?.cloneNode(true);
    if (!place || !(element instanceof HTMLElement))
        throw new Error('Put <Toast /> once in the layout, before toast() is called.');

    const part = <T extends HTMLElement>(name: string) =>
        element.querySelector<T>(`[data-${name}]`);
    const words = part('text');
    const more = part('detail');
    const button = part('action');
    const close = part('close');
    if (words) words.textContent = text;
    if (more) more.textContent = detail;
    for (const icon of element.querySelectorAll('.tg-toast-icon'))
        if (icon.getAttribute('data-for') !== tone) icon.remove();
    if (button) button.hidden = !action;
    if (close) close.hidden = tone !== 'danger';
    const label = button?.querySelector('.tg-button-text');
    if (label && action) label.textContent = action.label;

    const one: Shown = {
        element,
        left:
            tone === 'danger'
                ? Number.POSITIVE_INFINITY
                : action
                  ? withKeyboard
                      ? KEYBOARD_MS
                      : LONG_MS
                  : SHORT_MS,
        timer: 0,
        since: performance.now(),
        close: () => {
            const index = shown.indexOf(one);
            if (index < 0) return;
            pause(one);
            shown.splice(index, 1);
            const hadFocus = element.contains(document.activeElement);
            element.dataset.leaving = '';
            element.inert = true;
            // The place that it had stays with the next message, or goes back to the page.
            if (hadFocus) {
                // After an answer, never to the answer of another one.
                const next = isAnswered
                    ? null
                    : shown[0]?.element.querySelector<HTMLElement>('button:not([hidden])');
                const old = before?.isConnected && before !== document.body ? before : null;
                (next ?? (returnTo?.isConnected ? returnTo : old) ?? topModal())?.focus({
                    preventScroll: true,
                });
            }
            // Another one, if the page has changed.
            const place = placeOf();
            if (place) check(place);
            arrange();
            setTimeout(() => {
                element.remove();
                if (!place || shown.length > 0) return;
                place.style.removeProperty('--tg-widest');
                if (place.matches(':popover-open')) place.hidePopover();
            }, LEAVE_MS);
        },
    };
    const before = document.activeElement as HTMLElement | null;
    let isAnswered = false;
    button?.addEventListener('click', (event) => {
        isAnswered = true;
        if (event.detail === 0) {
            answeredAt = performance.now();
            isAnswering = true;
        }
        one.close();
        action?.run();
    });
    close?.addEventListener('click', one.close);

    freeze();
    shown.unshift(one);
    raise(place);
    place.append(element);
    // The words would be a column beside a long action: then it goes under them.
    if (action && words && words.offsetWidth < 176 && words.offsetHeight > 40)
        element.dataset.tall = '';
    makeRoom(place);
    arrange();
    run(one);
    // It is not read by being there: what is read is a region that was there before.
    announce(
        [text, detail, action?.label].filter(Boolean).join('. '),
        place,
        tone === 'danger' ? 'assertive' : 'polite',
    );

    // What was pressed with the keyboard is gone: what undoes it takes the focus.
    if (action && withKeyboard && document.activeElement === document.body) button?.focus();
    return one.close;
}

if (isFirst('toasting')) {
    // The box where a message is written grows with it.
    document.addEventListener('input', () => {
        if (shown.length > 0) arrange();
    });
    document.addEventListener(
        'keydown',
        (event) => {
            withKeyboard = true;
            if (event.key === 'Enter' || event.key === ' ') {
                const isSame = event.repeat ? isAnswering : false;
                if (!isSame && performance.now() - answeredAt > DOUBLE_MS) return;
                event.preventDefault();
                event.stopPropagation();
                return;
            }
            const place = placeOf();
            if (event.key !== 'Escape' || !place?.contains(document.activeElement)) return;
            event.preventDefault();
            shown.find(({ element }) => element.contains(document.activeElement))?.close();
        },
        true,
    );
    document.addEventListener(
        'keyup',
        () => {
            isAnswering = false;
        },
        true,
    );
    document.addEventListener(
        'pointerdown',
        () => {
            withKeyboard = false;
            // A finger does not leave: it presses in another place.
            const place = placeOf();
            if (place && isHeld) requestAnimationFrame(() => check(place));
        },
        true,
    );
    for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout'])
        document.addEventListener(type, (event) => {
            const place = placeOf();
            if (!place || !(event.target instanceof Node) || !place.contains(event.target)) return;
            // When the focus or the pointer is already in its next place.
            requestAnimationFrame(() => check(place));
        });
    document.addEventListener('visibilitychange', () => {
        for (const one of shown) (document.hidden ? pause : run)(one);
    });
    // They do not bubble.
    for (const type of ['toggle', 'close'])
        document.addEventListener(
            type,
            (event) => {
                const place = placeOf();
                if (!place || !(event.target instanceof HTMLDialogElement)) return;
                raise(place);
                arrange();
            },
            true,
        );

    const showFirst = () => {
        const place = placeOf();
        const first = place?.dataset.first;
        delete place?.dataset.first;
        if (first) toast(JSON.parse(first));
    };
    // Another page, without loading this script again.
    let wasOver = false;
    document.addEventListener('astro:before-swap', () => {
        wasOver = placeOf()?.matches(':hover') ?? false;
    });
    document.addEventListener('astro:after-swap', () => {
        isHeld = false;
        known = null;
        const place = placeOf();
        // What can be undone, or was not done, is still so in the next page.
        if (place && shown.length > 0) {
            place.dataset.moving = '';
            place.append(...shown.map(({ element }) => element).reverse());
            raise(place);
            arrange();
            for (const one of shown) run(one);
            // Chromium does not say again that the pointer is on it until it moves.
            if (wasOver) {
                hold(true);
                document.addEventListener('pointermove', () => check(place), { once: true });
            }
            requestAnimationFrame(() => delete place.dataset.moving);
        } else for (const one of shown.splice(0)) clearTimeout(one.timer);
        showFirst();
    });
    showFirst();
}
