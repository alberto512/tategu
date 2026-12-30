/**
 * CommandPalette: what is written leaves only what has those words, the arrows
 * go through it, and Enter goes or does. The focus never leaves the field.
 */

import { announce } from './announce';
import { isComposing } from './composing';
import { closeDialog, openDialog } from './dialog';
import { fold } from './fold';
import { isFirst } from './once';
import { askSource, isFile } from './source';

interface Found {
    label: string;
    hint?: string;
    href?: string;
    value?: string;
    keywords?: string;
}

const PALETTE = '[data-tg-palette]';
const TYPING_MS = 160;
const MOST = 20;

const asking = new WeakMap<HTMLDialogElement, AbortController>();

function paletteOf(target: EventTarget | null): HTMLDialogElement | null {
    return target instanceof Element ? target.closest<HTMLDialogElement>(PALETTE) : null;
}

function inputOf(palette: HTMLElement): HTMLInputElement | null {
    return palette.querySelector('input');
}

function shownOf(palette: HTMLElement): HTMLElement[] {
    return [...palette.querySelectorAll<HTMLElement>('.tg-item:not([hidden])')];
}

/** `isPointed`: with the pointer it is already seen, and a list that moves under it would run away. */
function activate(palette: HTMLElement, item: HTMLElement | undefined, isPointed = false): void {
    for (const old of palette.querySelectorAll<HTMLElement>('.tg-item[data-active]')) {
        delete old.dataset.active;
        old.ariaSelected = 'false';
    }
    const input = inputOf(palette);
    if (!item) {
        input?.removeAttribute('aria-activedescendant');
        return;
    }
    item.dataset.active = '';
    item.ariaSelected = 'true';
    input?.setAttribute('aria-activedescendant', item.id);
    if (!isPointed) item.scrollIntoView({ block: 'nearest' });
}

function refresh(palette: HTMLElement, isWaiting = false): void {
    for (const group of palette.querySelectorAll<HTMLElement>('.tg-menu-group'))
        group.hidden = !group.querySelector('.tg-item:not([hidden])');
    const shown = shownOf(palette);
    const empty = palette.querySelector<HTMLElement>('.tg-palette-empty');
    const list = palette.querySelector<HTMLElement>('.tg-palette-list');
    const wasEmpty = empty?.hidden === false;
    if (empty) empty.hidden = shown.length > 0 || isWaiting;
    if (list) list.hidden = shown.length === 0;
    if (empty && !empty.hidden && !wasEmpty) announce(empty.textContent ?? '', palette);
    // The one that was chosen with the arrows stays, if it is still there.
    if (!shown.some((item) => item.dataset.active !== undefined)) activate(palette, shown[0]);
}

const labelOf = (item: Element) =>
    fold(item.querySelector('.tg-item-label')?.textContent ?? '').trim();

/** What is called like that goes before what only talks about it. */
function rank(label: string, query: string): number {
    if (label === query) return 3;
    if (label.startsWith(query)) return 2;
    return label.includes(query) ? 1 : 0;
}

const rankOf = (item: HTMLElement, query: string) =>
    !query || item.hidden ? 0 : rank(labelOf(item), query);

const wordsOf = (query: string) => query.split(/\s+/).filter(Boolean);

/** What a server would do with a file of everything. */
function findIn(all: Found[], query: string): Found[] {
    const asked = fold(query);
    const words = wordsOf(asked);
    return all
        .filter(({ label, hint, keywords }) => {
            const text = fold(`${label} ${hint ?? ''} ${keywords ?? ''}`);
            return words.every((word) => text.includes(word));
        })
        .toSorted(
            (a, b) => rank(fold(String(b.label)), asked) - rank(fold(String(a.label)), asked),
        );
}

const places = new WeakMap<Element, number>();
/** Again from how they were written, so that nothing moves without a reason. */
function arrange(
    list: HTMLElement[],
    rank: (one: HTMLElement) => number,
    isSeen: (one: HTMLElement) => boolean,
): void {
    for (const [index, one] of list.entries()) if (!places.has(one)) places.set(one, index);
    const sorted = list.toSorted(
        (a, b) => rank(b) - rank(a) || (places.get(a) ?? 0) - (places.get(b) ?? 0),
    );
    // What is hidden stays where it is: with a thousand, moving them all takes too long.
    const now = list.filter(isSeen);
    if (sorted.filter(isSeen).some((one, index) => one !== now[index]))
        sorted[0]?.parentElement?.append(...sorted);
}

function sort(palette: HTMLElement, query: string): void {
    const best = new Map<HTMLElement, number>();
    const groups = [...palette.querySelectorAll<HTMLElement>('.tg-menu-group:not([data-found])')];
    for (const group of groups) {
        const items = [...group.querySelectorAll<HTMLElement>('.tg-item')];
        arrange(
            items,
            (item) => rankOf(item, query),
            (item) => !item.hidden,
        );
        best.set(group, Math.max(0, ...items.map((item) => rankOf(item, query))));
    }
    const found = palette.querySelector('[data-found]');
    arrange(
        groups,
        (group) => best.get(group) ?? 0,
        (group) => group.querySelector('.tg-item:not([hidden])') !== null,
    );
    // What the server finds is always the last.
    if (found?.nextElementSibling) found.parentElement?.append(found);
}

function filter(palette: HTMLDialogElement): void {
    const query = fold(inputOf(palette)?.value ?? '');
    const words = wordsOf(query);
    for (const item of palette.querySelectorAll<HTMLElement>('.tg-item:not([data-found-item])')) {
        const text = fold(`${item.textContent} ${item.dataset.words ?? ''}`);
        item.hidden = !words.every((word) => text.includes(word));
    }
    sort(palette, query.trim());
    activate(palette, undefined);
    refresh(palette, Boolean(palette.dataset.src && query));
}

function drawFound(palette: HTMLDialogElement, found: Found[]): void {
    const group = palette.querySelector<HTMLElement>('[data-found]');
    for (const old of palette.querySelectorAll('[data-found-item]')) old.remove();
    found.slice(0, MOST).forEach(({ label, hint, href, value }, index) => {
        const item = document.createElement('div');
        item.className = 'tg-item';
        item.id = `${palette.id}-found-${index}`;
        item.role = 'option';
        item.ariaSelected = 'false';
        item.dataset.foundItem = '';
        if (href) item.dataset.href = String(href);
        item.dataset.value = String(value ?? label);
        for (const [name, text] of [
            ['tg-item-label', label],
            ['tg-palette-hint', hint],
        ]) {
            if (!text) continue;
            const part = document.createElement('span');
            part.className = name ?? '';
            part.textContent = String(text);
            item.append(part);
        }
        group?.append(item);
    });
}

async function ask(palette: HTMLDialogElement): Promise<void> {
    asking.get(palette)?.abort();
    const query = inputOf(palette)?.value.trim() ?? '';
    const empty = palette.querySelector<HTMLElement>('.tg-palette-empty');
    if (empty) empty.textContent = palette.dataset.emptyText ?? '';
    if (!palette.dataset.src || !query) {
        delete palette.dataset.busy;
        drawFound(palette, []);
        refresh(palette);
        return;
    }
    const controller = new AbortController();
    asking.set(palette, controller);
    const { signal } = controller;
    palette.dataset.busy = '';
    await new Promise((go) => setTimeout(go, TYPING_MS));
    if (signal.aborted) return;
    try {
        const found = await askSource(palette.dataset.src, query, signal);
        if (signal.aborted) return;
        drawFound(palette, isFile(palette.dataset.src) ? findIn(found, query) : found);
    } catch {
        if (signal.aborted) return;
        drawFound(palette, []);
        if (empty) empty.textContent = palette.dataset.fail ?? '';
    }
    delete palette.dataset.busy;
    refresh(palette);
}

function choose(palette: HTMLDialogElement, item: HTMLElement, inNewTab: boolean): void {
    const { href, value = '' } = item.dataset;
    if (href) {
        // A link, so that a router of the project sees it, and only an address of the web.
        const link = document.createElement('a');
        link.href = href;
        if (!/^https?:$/.test(link.protocol)) return;
        if (inNewTab) link.target = '_blank';
        else closeDialog(palette);
        document.body.append(link);
        link.click();
        link.remove();
        return;
    }
    closeDialog(palette);
    palette.dispatchEvent(new CustomEvent('tg-select', { bubbles: true, detail: { value } }));
}

if (isFirst('palettes')) {
    document.addEventListener('input', (event) => {
        const palette = paletteOf(event.target);
        if (!palette) return;
        filter(palette);
        void ask(palette);
    });
    document.addEventListener('keydown', (event) => {
        if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey)
            if (/^k$/i.test(event.key) || (event.code === 'KeyK' && !/^[a-z]$/i.test(event.key))) {
                // On a keyboard of other letters, the key that is there.
                const palette = document.querySelector<HTMLDialogElement>(PALETTE);
                // Not over something that has to be finished.
                if (!palette || (!palette.open && document.querySelector('dialog:modal'))) return;
                event.preventDefault();
                if (palette.open) closeDialog(palette);
                else openDialog(palette, document.activeElement as HTMLElement | null);
                return;
            }
        const palette = paletteOf(event.target);
        if (!palette || isComposing(event)) return;
        const items = shownOf(palette);
        const at = items.findIndex((item) => item.dataset.active !== undefined);
        const to = { ArrowDown: at + 1, ArrowUp: at < 0 ? -1 : at - 1 }[event.key];
        if (to !== undefined) {
            event.preventDefault();
            activate(palette, items.at(to % items.length));
        } else if (event.key === 'Enter' && items[at]) {
            event.preventDefault();
            // What the server found before is not what is written now.
            const isOld =
                palette.dataset.busy !== undefined && items[at].dataset.foundItem !== undefined;
            if (!isOld) choose(palette, items[at], event.metaKey || event.ctrlKey);
        }
    });
    document.addEventListener('pointermove', (event) => {
        const item =
            event.target instanceof Element && event.target.closest<HTMLElement>('.tg-item');
        const palette = item && paletteOf(item);
        if (item && palette && item.dataset.active === undefined) activate(palette, item, true);
    });
    document.addEventListener('click', (event) => {
        const item =
            event.target instanceof Element && event.target.closest<HTMLElement>('.tg-item');
        const palette = item && paletteOf(item);
        if (item && palette) choose(palette, item, event.metaKey || event.ctrlKey);
    });
    // It opens empty, with the first one ready.
    document.addEventListener(
        'toggle',
        ({ target }) => {
            const palette = paletteOf(target);
            if (!palette || palette !== target) return;
            const input = inputOf(palette);
            if (!palette.open && input) {
                asking.get(palette)?.abort();
                input.value = '';
                delete palette.dataset.busy;
                drawFound(palette, []);
            }
            filter(palette);
        },
        true,
    );
}
