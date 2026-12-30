/**
 * Menus: a popover with role="menu" that its button opens with popovertarget.
 *
 * Everything listens on the document, so it works with any number of menus,
 * with those added later, and there is nothing to clean up.
 *
 * Choosing something sends `tg-select` from the item, with its value.
 */

import { isCalm } from './motion';
import { isFirst } from './once';
import { markSide } from './place';

export interface MenuSelectDetail {
    value: string;
}

const MENU = '[data-tg-menu]';
const ITEM = '[role^="menuitem"]:not([aria-disabled="true"], :disabled)';
/** What was chosen among several is seen to change before the menu goes. */
const CHOSEN_MS = 180;
/** The second click of a double one, on a menu that opened under the pointer. */
const DOUBLE_MS = 400;
const DOUBLE_PX = 8;
/** Letters typed within this time make one word. */
const TYPING_MS = 600;

let typed = '';
let typedAt = 0;
let withKeyboard = false;
let pressed = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };

function menuOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(MENU) : null;
}

function itemOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(`${MENU} ${ITEM}`) : null;
}

function itemsOf(menu: HTMLElement): HTMLElement[] {
    return [...menu.querySelectorAll<HTMLElement>(ITEM)];
}

function triggerOf(menu: HTMLElement): HTMLElement | null {
    return document.querySelector<HTMLElement>(`[popovertarget="${CSS.escape(menu.id)}"]`);
}

function goTo(menu: HTMLElement, index: number): void {
    const items = itemsOf(menu);
    items.at(index % items.length)?.focus();
}

function goToTyped(menu: HTMLElement, key: string, now: number): void {
    typed = now - typedAt > TYPING_MS ? key : typed + key;
    typedAt = now;

    const items = itemsOf(menu);
    const current = items.indexOf(document.activeElement as HTMLElement);
    // The same letter again goes to the next one that starts with it.
    const isRepeated = [...typed].every((letter) => letter === typed[0]);
    const word = (isRepeated ? typed.charAt(0) : typed).toLocaleLowerCase();
    const start = isRepeated ? current + 1 : Math.max(current, 0);

    [...items.slice(start), ...items.slice(0, start)]
        .find((item) => item.textContent?.trim().toLocaleLowerCase().startsWith(word))
        ?.focus();
}

function choose(item: HTMLElement, menu: HTMLElement): void {
    if (item.getAttribute('role') === 'menuitemradio') {
        const group = item.closest('[role="group"]') ?? menu;
        for (const other of group.querySelectorAll('[role="menuitemradio"]'))
            other.setAttribute('aria-checked', String(other === item));
        // The button that shows what is chosen.
        const label = triggerOf(menu)?.querySelector('[data-tg-menu-label]');
        if (label) {
            label.textContent = item.textContent?.trim() ?? '';
            menu.ariaLabel = label.textContent;
        }
    }

    item.dispatchEvent(
        new CustomEvent<MenuSelectDetail>('tg-select', {
            bubbles: true,
            detail: { value: item.dataset.value ?? '' },
        }),
    );

    if (item.role === 'menuitemradio' && !isCalm()) setTimeout(() => menu.hidePopover(), CHOSEN_MS);
    else menu.hidePopover();
}

/** It is the click that opened the menu, twice. */
function isDouble(event: MouseEvent): boolean {
    return (
        event.detail > 0 &&
        event.timeStamp - pressed.at < DOUBLE_MS &&
        Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) < DOUBLE_PX
    );
}

function onKeydown(event: KeyboardEvent): void {
    withKeyboard = true;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const menu = menuOf(event.target);

    if (!menu) {
        // The arrows also open it from its button.
        const id =
            event.target instanceof Element ? event.target.getAttribute('popovertarget') : null;
        const target = id ? document.getElementById(id) : null;

        if (target?.matches(MENU) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            target.showPopover({ source: event.target as HTMLElement });
            goTo(target, event.key === 'ArrowDown' ? 0 : -1);
        }
        return;
    }

    const items = itemsOf(menu);
    const index = items.indexOf(document.activeElement as HTMLElement);
    // Any other key ends the word that was being typed.
    if (event.key.length > 1) typed = '';

    if (event.key === 'ArrowDown') goTo(menu, index + 1);
    else if (event.key === 'ArrowUp') goTo(menu, index < 0 ? -1 : index - 1);
    else if (event.key === 'Home') goTo(menu, 0);
    else if (event.key === 'End') goTo(menu, -1);
    else if (event.key === 'Tab') {
        menu.hidePopover();
        return;
    } else if (event.key.length === 1 && (event.key !== ' ' || typedNow(event)))
        goToTyped(menu, event.key, event.timeStamp);
    else return;

    event.preventDefault();
}

/** A space is part of the word only while one is being typed. */
function typedNow(event: KeyboardEvent): boolean {
    return typed !== '' && event.timeStamp - typedAt < TYPING_MS;
}

function onToggle(event: Event): void {
    const menu = event.target;
    if (!(menu instanceof HTMLElement) || !menu.matches(MENU)) return;
    if ((event as ToggleEvent).newState !== 'open') return;

    typed = '';
    requestAnimationFrame(() => {
        if (!menu.matches(':popover-open')) return;
        markSide(menu, triggerOf(menu));
        if (menu.contains(document.activeElement)) return;
        if (withKeyboard) goTo(menu, 0);
        else menu.focus({ preventScroll: true });
    });
}

if (isFirst('menus')) {
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('pointerdown', () => {
        withKeyboard = false;
    });
    // It does not bubble.
    document.addEventListener('beforetoggle', onToggle, true);

    document.addEventListener('click', (event) => {
        const item = itemOf(event.target);
        const menu = menuOf(item);
        if (item && menu && !isDouble(event)) choose(item, menu);
        if (event.target instanceof Element && event.target.closest('[popovertarget]'))
            pressed = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    });

    // Pointer and keyboard share one highlight: the item with the focus.
    document.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        const menu = menuOf(event.target);
        if (!menu) return;
        const item = itemOf(event.target);
        if (item && item !== document.activeElement) item.focus({ preventScroll: true });
    });
    document.addEventListener('pointerout', (event) => {
        const menu = menuOf(event.target);
        if (!menu?.matches(':popover-open') || menuOf(event.relatedTarget) === menu) return;
        if (menu.contains(document.activeElement)) menu.focus({ preventScroll: true });
    });
}
