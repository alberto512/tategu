/**
 * Combobox: a text field that finds one of the options of a select.
 *
 * The select keeps the value. What is written is only a search: when the field is
 * left, it says again what is chosen, so there is never a value that does not exist.
 */

import { announce } from './announce';
import { isComposing } from './composing';
import { keepEqual, recheck, takeOver, tell, whenAdded } from './face';
import { fold } from './fold';
import { isFirst } from './once';
import { keepInside } from './place';
import { askSource, isFile } from './source';

interface Option {
    /** It is not in the list: it is what was written. */
    isNew?: boolean;
    value: string;
    label: string;
    hint?: string;
    /** Other words that find it, and are not seen. */
    keywords?: string;
    disabled?: boolean;
}

interface Parts {
    root: HTMLElement;
    select: HTMLSelectElement;
    face: HTMLInputElement;
    popup: HTMLElement;
    list: HTMLElement;
    note: HTMLElement;
    item: HTMLElement;
    /** Only with several answers. */
    chips?: HTMLElement;
    chip?: HTMLElement;
}

const ROOT = '[data-tg-combobox]';
/** Between one letter and the next, before the server is asked. */
const TYPING_MS = 180;
/** What is fast shows no spinner. */
const PATIENCE_MS = 200;
/** Under this room it opens upwards, if there is more there. */
const ROOM_PX = 220;
const EDGE_PX = 12;

/** How many are drawn at once. The rest come when the list gets near its end. */
const PAGE = 100;

const known = new WeakMap<HTMLElement, Parts>();
const asking = new WeakMap<Parts, AbortController>();
/** What was written since it was opened, or nothing if it was only opened. */
const typed = new WeakMap<Parts, boolean>();
/** The last answer of the server. */
const answers = new WeakMap<Parts, Option[]>();
/** All that are in the list, also the ones that are not drawn yet. */
const listed = new WeakMap<Parts, Option[]>();
let opened: Parts | null = null;

function partsOf(target: EventTarget | null): Parts | undefined {
    const root = target instanceof Element ? target.closest<HTMLElement>(ROOT) : null;
    return root ? known.get(root) : undefined;
}

function itemsOf({ list }: Parts): HTMLElement[] {
    return [...list.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])')];
}

/** The value of each one that is chosen. */
const valuesOf = ({ select }: Parts): string[] =>
    [...select.selectedOptions].map(({ value }) => value).filter(Boolean);

/** `isPointed`: with the pointer it is already seen, and a list that moves under it would run away. */
function setActive({ face, list }: Parts, item?: HTMLElement | null, isPointed = false): void {
    list.querySelector('[data-active]')?.removeAttribute('data-active');
    if (!item) {
        face.removeAttribute('aria-activedescendant');
        return;
    }
    item.dataset.active = '';
    face.setAttribute('aria-activedescendant', item.id);
    if (!isPointed) item.scrollIntoView({ block: 'nearest' });
}

/** Draws the next ones of the list. */
function drawMore(parts: Parts, count = PAGE): void {
    const { list, item } = parts;
    const chosen = new Set(valuesOf(parts));
    const all = listed.get(parts) ?? [];
    const from = list.childElementCount;
    list.append(
        ...all.slice(from, from + count).map((option, index) => {
            const element = item.cloneNode(true) as HTMLElement;
            element.id = `${list.id}-${from + index}`;
            element.dataset.value = String(option.value);
            element.ariaSelected = String(chosen.has(String(option.value)));
            if (option.isNew) element.dataset.new = '';
            element.ariaPosInSet = String(from + index + 1);
            element.ariaSetSize = String(all.length);
            if (option.disabled) element.ariaDisabled = 'true';
            const [label, hint] = element.querySelectorAll('[data-label], [data-hint]');
            if (label) label.textContent = option.label;
            if (hint) hint.textContent = option.hint ?? '';
            return element;
        }),
    );
}

/** What is written, when it can be added and there is nothing that is called the same. */
function newOf(parts: Parts, options: Option[]): Option | null {
    const word = parts.root.dataset.new;
    const text = parts.face.value.trim();
    if (!word || !text || !typed.get(parts)) return null;
    const same = [...options, ...localOf(parts)].some(
        ({ label, value }) => value === text || fold(label) === fold(text),
    );
    return same ? null : { value: text, label: `${word} “${text}”`, isNew: true };
}

/** `message` is what it says when there are none. */
function draw(parts: Parts, options: Option[], message = parts.root.dataset.empty ?? ''): void {
    const { list, note, select, face, chips } = parts;
    // With several, who chooses one goes on from there.
    const now = chips && list.querySelector<HTMLElement>('[data-active]')?.dataset.value;
    delete list.dataset.old;
    const added = newOf(parts, options);
    listed.set(parts, added ? [...options, added] : options);
    list.replaceChildren();
    // Up to the chosen one, and some more.
    const from = chips ? now : select.value;
    const at = typed.get(parts) ? 0 : options.findIndex(({ value }) => value === from);
    drawMore(parts, Math.max(0, at) + PAGE);
    // What can be added does not hide that the server did not answer.
    const isFail = message !== '' && message === parts.root.dataset.fail;
    const said = options.length > 0 || (added && !isFail) ? '' : message;
    if (said && said !== note.textContent) announce(said, face);
    note.textContent = said;
    // Whoever writes can choose the first one at once. Whoever only opened it sees where it
    // is, and whoever emptied it wants none.
    const chosen = chips
        ? itemsOf(parts).find(({ dataset }) => dataset.value === now)
        : list.querySelector<HTMLElement>('[aria-selected="true"]');
    const first = face.value.trim() ? itemsOf(parts)[0] : null;
    setActive(parts, typed.get(parts) ? first : chosen);
    // In the middle: what is over it and under it is seen, and that there is more.
    if (!typed.get(parts) && chosen)
        list.scrollTop = chosen.offsetTop - (list.clientHeight - chosen.offsetHeight) / 2;
}

/** Every word that was written, in any order. The ones that start with it go first. */
function find(options: Option[], query: string): Option[] {
    const words = fold(query)
        .split(/[\s,]+/)
        .filter(Boolean);
    const start = fold(query);
    return options
        .map((option) => ({
            option,
            text: fold(`${option.label} ${option.hint ?? ''} ${option.keywords ?? ''}`),
        }))
        .filter(({ text }) => words.every((word) => text.includes(word)))
        .sort((a, b) => Number(b.text.startsWith(start)) - Number(a.text.startsWith(start)))
        .map(({ option }) => option);
}

function localOf({ select }: Parts): Option[] {
    return [...select.options]
        .filter((option) => option.value !== '')
        .map(({ value, label, disabled, dataset }) => ({
            value,
            label,
            disabled,
            hint: dataset.hint,
        }));
}

/** What the server answers may be anything, such as the error of a session that ended. */
function readOptions(answer: Awaited<ReturnType<typeof askSource>>): Option[] {
    return answer.map((one) => {
        if (one.value === undefined || one.label === undefined)
            throw new Error('An option needs its value and its label');
        return {
            value: String(one.value),
            label: String(one.label),
            hint: one.hint === undefined || one.hint === null ? undefined : String(one.hint),
            disabled: Boolean(one.disabled),
            keywords: String(one.keywords ?? ''),
        };
    });
}

async function ask(parts: Parts, src: string, query: string): Promise<void> {
    asking.get(parts)?.abort();
    const controller = new AbortController();
    asking.set(parts, controller);
    const { signal } = controller;
    await new Promise((go) => setTimeout(go, query ? TYPING_MS : 0));
    if (signal.aborted) return;
    const slow = setTimeout(() => {
        parts.root.dataset.busy = '';
    }, PATIENCE_MS);
    try {
        const all = readOptions(await askSource(src, query, signal));
        if (signal.aborted) return;
        const options = isFile(src) ? find(all, query) : all;
        answers.set(parts, options);
        draw(parts, options);
    } catch {
        if (!signal.aborted) draw(parts, [], parts.root.dataset.fail);
    } finally {
        clearTimeout(slow);
        if (!signal.aborted) delete parts.root.dataset.busy;
    }
}

function search(parts: Parts): void {
    const query = typed.get(parts) ? parts.face.value.trim() : '';
    const { src } = parts.root.dataset;
    if (!src) {
        draw(parts, find(localOf(parts), query));
        return;
    }
    answers.delete(parts);
    // Until the server answers: what is already known, or what was found before, that
    // cannot be chosen with a key because it is not the answer to what is written now.
    if (!typed.get(parts)) draw(parts, localOf(parts), '');
    parts.list.dataset.old = '';
    if (typed.get(parts)) setActive(parts);
    void ask(parts, src, query);
}

/** What is free between the field and the edge of the window, or the keyboard of a phone. */
function place({ popup, face }: Parts): void {
    const box = (face.closest('.tg-box') ?? face).getBoundingClientRect();
    const view = window.visualViewport;
    const top = view?.offsetTop ?? 0;
    const below = top + (view?.height ?? innerHeight) - box.bottom - EDGE_PX;
    const above = box.top - top - EDGE_PX;
    const isAbove = below < ROOM_PX && above > below;
    popup.dataset.side = isAbove ? 'top' : 'bottom';
    popup.style.setProperty('--tg-room', `${Math.max(isAbove ? above : below, 96)}px`);
}

function open(parts: Parts): void {
    const { face, popup } = parts;
    if (face.disabled || face.readOnly) return;
    if (opened && opened !== parts) close(opened);
    if (opened !== parts) {
        opened = parts;
        face.ariaExpanded = 'true';
        // Only while it is seen: the name is of the field.
        parts.list.ariaLabel = face.labels?.[0]?.textContent?.trim() ?? '';
        place(parts);
        popup.showPopover();
    }
    search(parts);
    keepInside(popup);
}

function close(parts: Parts): void {
    asking.get(parts)?.abort();
    answers.delete(parts);
    delete parts.root.dataset.busy;
    typed.set(parts, false);
    if (opened !== parts) return;
    opened = null;
    parts.face.ariaExpanded = 'false';
    parts.list.ariaLabel = null;
    setActive(parts);
    if (parts.popup.isConnected) parts.popup.hidePopover();
}

/** Its label, and its second line too when there is another one that is called the same. */
function nameOf({ select }: Parts, option?: HTMLOptionElement): string {
    if (!option?.value) return '';
    const { label, dataset } = option;
    const isRepeated = [...select.options].some((one) => one !== option && one.label === label);
    return isRepeated && dataset.hint ? `${label}, ${dataset.hint}` : label;
}

/** Each one that is chosen, with a button to take it out. */
function drawChips({ select, face, chips, chip }: Parts): void {
    if (!chips || !chip) return;
    const known = new Map(
        [...chips.children].map((one) => [(one as HTMLElement).dataset.value, one]),
    );
    const now = [...select.selectedOptions].map((option) => {
        const old = known.get(option.value);
        if (old?.querySelector('button')) return old;
        const element = chip.cloneNode(true) as HTMLElement;
        element.dataset.value = option.value;
        const [text, button] = element.children;
        if (text) text.textContent = option.label;
        if (button instanceof HTMLButtonElement) {
            button.ariaLabel = `${button.ariaLabel}: ${option.label}`;
            button.disabled = select.disabled;
        }
        return element;
    });
    chips.replaceChildren(...now);
    if (select.dataset.needed !== undefined) face.required = now.length === 0;
    face.placeholder = now.length ? '' : (select.dataset.placeholder ?? '');
}

function takeOut(parts: Parts, chipOut: HTMLElement): void {
    const { select, face } = parts;
    const next = (chipOut.nextElementSibling ?? chipOut.previousElementSibling)?.querySelector(
        'button',
    );
    for (const option of select.options)
        if (option.value === chipOut.dataset.value) option.selected = false;
    drawChips(parts);
    if (opened === parts) search(parts);
    tell(select, face);
    (next?.isConnected ? next : face).focus();
}

/** The field says what the select has. */
function sync(parts: Parts): void {
    const { face, select, chips } = parts;
    if (chips) {
        face.value = '';
        drawChips(parts);
        return;
    }
    face.value = nameOf(parts, select.selectedOptions[0]);
    face.defaultValue = nameOf(
        parts,
        [...select.options].find((option) => option.defaultSelected),
    );
}

function choose(parts: Parts, value: string, label: string, hint = ''): void {
    const { select } = parts;
    // It came from the server: from now on it is one of its options.
    if (![...select.options].some((option) => option.value === value)) {
        const option = new Option(label, value);
        if (hint) option.dataset.hint = hint;
        select.add(option);
    }
    if (parts.chips) {
        // It goes on open: the next one is chosen without opening it again.
        for (const option of select.options)
            if (option.value === value && value) option.selected = !option.selected;
        typed.set(parts, false);
        sync(parts);
        if (opened === parts) search(parts);
        tell(select, parts.face);
        return;
    }
    const isNew = select.value !== value;
    select.value = value;
    close(parts);
    sync(parts);
    if (isNew) tell(select, parts.face);
}

function chooseItem(parts: Parts, item: HTMLElement): void {
    const value = item.dataset.value ?? '';
    if (parts.chips) {
        // It was written again: it is already there, and it stays.
        if (typed.get(parts) && item.ariaSelected === 'true') {
            typed.set(parts, false);
            sync(parts);
            search(parts);
            return;
        }
        setActive(parts, item);
    }
    if (item.dataset.new !== undefined) {
        choose(parts, value, value);
        return;
    }
    choose(
        parts,
        value,
        item.querySelector('[data-label]')?.textContent?.trim() ?? '',
        item.querySelector('[data-hint]')?.textContent?.trim(),
    );
}

/** From the field to the ones that are chosen, and back. */
function onChipKey(parts: Parts, event: KeyboardEvent): void {
    const { face, chips } = parts;
    const buttons = [...(chips?.querySelectorAll('button') ?? [])];
    const at = buttons.indexOf(event.target as HTMLButtonElement);
    const isRtl = getComputedStyle(face).direction === 'rtl';
    const [before, after] = isRtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    const isDelete = event.key === 'Backspace' || event.key === 'Delete';
    if (at < 0) {
        const isStart = face.selectionStart === 0 && face.selectionEnd === 0;
        if (event.target !== face || !isStart || !buttons.length) return;
        // The first time it only goes to the last one: nothing is lost by one key too many.
        if (event.key !== 'Backspace' && event.key !== before) return;
        event.preventDefault();
        buttons.at(-1)?.focus();
        return;
    }
    if (isDelete) {
        const chip = buttons[at]?.closest<HTMLElement>('.tg-chip');
        // A key that is held takes out one, and not all of them.
        if (chip && !event.repeat) takeOut(parts, chip);
    } else if (event.key === before) buttons[Math.max(0, at - 1)]?.focus();
    else if (event.key === after) (buttons[at + 1] ?? face).focus();
    else return;
    event.preventDefault();
}

function onKeydown(event: KeyboardEvent): void {
    const parts = partsOf(event.target);
    if (parts?.chips && !isComposing(event)) onChipKey(parts, event);
    if (!parts || event.target !== parts.face || isComposing(event)) return;
    const isOpen = opened === parts;
    const items = itemsOf(parts);
    const active = parts.list.querySelector<HTMLElement>('[data-active]');
    const isEmptied = Boolean(typed.get(parts)) && parts.face.value.trim() === '';

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!isOpen) {
            open(parts);
            return;
        }
        const step = event.key === 'ArrowDown' ? 1 : -1;
        const isEnd = active === items.at(step > 0 ? -1 : 0);
        if (isEnd || !active) {
            drawMore(parts, step > 0 ? PAGE : Number.POSITIVE_INFINITY);
            items.splice(0, items.length, ...itemsOf(parts));
        }
        const at = active ? items.indexOf(active) + step : step > 0 ? 0 : -1;
        setActive(parts, items.at(at % items.length));
    } else if (event.key === 'Enter' && isOpen) {
        // It chooses. It does not send the form.
        event.preventDefault();
        if (active) chooseItem(parts, active);
        else if (parts.chips) close(parts);
        else if (isEmptied) choose(parts, '', '');
    } else if (event.key === 'Tab' && isOpen) {
        if (active && typed.get(parts) && !isEmptied) chooseItem(parts, active);
    } else if (event.key === 'Escape' && isOpen) {
        // Only the list: what is around it stays open.
        event.preventDefault();
        event.stopPropagation();
        close(parts);
        sync(parts);
    }
}

/** Left without choosing: what was written complete is chosen, and empty is nothing. */
function onLeave(parts: Parts): void {
    const { face, select } = parts;
    const text = fold(face.value);
    const { chips } = parts;
    const chosen = new Set(valuesOf(parts));
    const isSame = text === fold(nameOf(parts, select.selectedOptions[0]));
    const same = [...(answers.get(parts) ?? localOf(parts))].filter(
        ({ label, value, disabled }) =>
            !disabled && fold(label) === text && !(chips && chosen.has(value)),
    );
    if (text === '' && select.value !== '' && !chips) choose(parts, '', '');
    // With two that are called the same, nobody knows which one it is.
    else if (typed.get(parts) && !isSame && same.length === 1 && same[0])
        choose(parts, String(same[0].value), same[0].label, same[0].hint);
    close(parts);
    sync(parts);
}

function setUp(root: HTMLElement): void {
    const select = root.querySelector('select');
    const face = root.querySelector<HTMLInputElement>('[data-tg-face]');
    const popup = root.querySelector<HTMLElement>('[data-tg-options]');
    const list = root.querySelector<HTMLElement>('[role="listbox"]');
    const note = root.querySelector<HTMLElement>('.tg-options-note');
    const item =
        root.querySelector<HTMLTemplateElement>('[data-tg-option]')?.content.firstElementChild;
    const chips = root.querySelector<HTMLElement>('[data-tg-chips]') ?? undefined;
    const chip = root.querySelector<HTMLTemplateElement>('[data-tg-chip]')?.content
        .firstElementChild as HTMLElement | undefined;
    if (!select || !face || !popup || !list || !note || !(item instanceof HTMLElement)) return;
    const parts = { root, select, face, popup, list, note, item, chips, chip };
    known.set(root, parts);
    if (chips && select.required) select.dataset.needed = '';
    if (chips) select.dataset.placeholder = face.placeholder;
    takeOver(select, face);
    sync(parts);
}

if (isFirst('comboboxes')) {
    whenAdded(ROOT, setUp);

    document.addEventListener('keydown', onKeydown, true);
    document.addEventListener('tg-face-input', (event) => {
        const parts = partsOf(event.target);
        if (!parts || event.target !== parts.face) return;
        typed.set(parts, true);
        open(parts);
    });
    // The focus stays in the field.
    document.addEventListener('mousedown', (event) => {
        if (event.target instanceof Element && event.target.closest('[data-tg-options], .tg-chip'))
            event.preventDefault();
    });
    document.addEventListener('click', (event) => {
        const parts = partsOf(event.target);
        if (!parts || !(event.target instanceof Element)) return;
        const chip = event.target.closest('.tg-chip button')?.closest<HTMLElement>('.tg-chip');
        const item = event.target.closest<HTMLElement>('[role="option"]');
        if (chip && !parts.face.disabled) takeOut(parts, chip);
        else if (item) {
            if (item.ariaDisabled !== 'true') chooseItem(parts, item);
        } else if (event.target.closest('.tg-box') && opened !== parts) {
            open(parts);
            // What is written replaces it.
            parts.face.select();
        } else if (event.target.closest('.tg-box') && event.target !== parts.face) close(parts);
    });
    document.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse' || !opened || !(event.target instanceof Element)) return;
        const item = event.target.closest<HTMLElement>('[role="option"]');
        if (item && opened.list.contains(item) && item.ariaDisabled !== 'true')
            if (!item.matches('[data-active]')) setActive(opened, item, true);
    });
    document.addEventListener('focusout', (event) => {
        const parts = partsOf(event.target);
        // Another window has the focus: it comes back to the same.
        if (parts && event.target === parts.face && document.activeElement !== parts.face)
            onLeave(parts);
    });
    // A script that chooses, or a form that starts again.
    document.addEventListener('change', (event) => {
        const parts = partsOf(event.target);
        if (!parts || event.target !== parts.select) return;
        sync(parts);
        recheck(parts.face);
    });
    const withParts = (run: (parts: Parts) => void) => (root: HTMLElement) => {
        const parts = known.get(root);
        if (parts) run(parts);
    };
    const startAgain = (parts: Parts) => {
        close(parts);
        sync(parts);
    };
    keepEqual(ROOT, withParts(startAgain), withParts(onLeave));
    document.addEventListener(
        'scroll',
        ({ target }) => {
            if (!opened) return;
            const { list } = opened;
            if (target !== list) place(opened);
            else if (list.scrollTop + list.clientHeight * 3 > list.scrollHeight) drawMore(opened);
        },
        { capture: true, passive: true },
    );
    for (const type of ['resize', 'scroll'])
        window.visualViewport?.addEventListener(type, () => {
            if (opened) place(opened);
        });
}
