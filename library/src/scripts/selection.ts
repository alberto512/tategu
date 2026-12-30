/** SelectionBar and Pick: how many are chosen, all of them, none, and from one to another. */
import { announce } from './announce';
import { whenAdded } from './face';
import { isFirst } from './once';

const PICK = '[data-tg-pick]';
const BAR = '[data-tg-selection]';
/** The last one that was pressed, for Shift. */
let last: HTMLInputElement | null = null;
let isShift = false;

const placeOf = (bar: HTMLElement) => document.getElementById(bar.dataset.tgSelection ?? '');
const picksOf = (place: Element | null) =>
    [...(place?.querySelectorAll<HTMLInputElement>(PICK) ?? [])].filter(
        // The ones of rows that a search has hidden are not touched.
        (pick) => !pick.disabled && pick.checkVisibility(),
    );

/** The chosen ones that Filters took away with their rows. A form sends them too. */
const awayOf = (bar: HTMLElement) => [
    ...bar.querySelectorAll<HTMLInputElement>('[data-tg-selection-away]'),
];
const checkedOf = (bar: HTMLElement) => [
    ...(placeOf(bar)?.querySelectorAll<HTMLInputElement>(`${PICK}:checked`) ?? []),
];

/** The values of all the chosen ones, also of the ones that a filter does not show now. */
export function chosenOf(bar: HTMLElement): string[] {
    return [...checkedOf(bar), ...awayOf(bar)].map(({ value }) => value);
}

/** Filters has changed the rows: what was chosen goes on being chosen, seen or not. */
function keep(bar: HTMLElement, { target, removedNodes }: MutationRecord): void {
    const place = placeOf(bar);
    if (!place || !(target instanceof Element) || !target.matches('[data-tg-results]')) return;
    if (!target.contains(place) && !place.contains(target)) return;
    const gone = [...removedNodes].flatMap((node) => {
        if (!(node instanceof Element)) return [];
        // The list itself may be one of the things that were changed.
        const old = place.contains(target)
            ? node
            : [node, ...node.querySelectorAll('[id]')].find(({ id }) => id === place.id);
        return [...(old?.querySelectorAll<HTMLInputElement>(`${PICK}:checked`) ?? [])];
    });
    for (const { name, value } of gone) {
        const away = document.createElement('input');
        away.type = 'hidden';
        away.dataset.tgSelectionAway = '';
        Object.assign(away, { name, value });
        bar.append(away);
    }
    for (const away of awayOf(bar)) {
        const back = [...place.querySelectorAll<HTMLInputElement>(PICK)].find(
            ({ name, value }) => name === away.name && value === away.value,
        );
        if (!back) continue;
        back.checked = true;
        away.remove();
    }
}

function sync(bar: HTMLElement): void {
    const place = placeOf(bar);
    const picks = picksOf(place);
    const away = awayOf(bar).length;
    const chosen = checkedOf(bar).length + away;
    const write = (words: string | undefined, many: number) =>
        (words ?? '{n}').replace('{n}', String(many));
    const text = [
        write(bar.dataset.text, chosen),
        ...(away && bar.dataset.away ? [write(bar.dataset.away, away)] : []),
    ].join(', ');
    const count = bar.querySelector('[data-tg-selection-count]');
    const all = bar.querySelector<HTMLElement>('[data-tg-selection-all]');
    if (count && chosen && (bar.hidden || count.textContent !== text)) {
        count.textContent = text;
        announce(text, bar);
    }
    if (all) all.hidden = picks.every(({ checked }) => checked);
    // The focus does not fall into nothing when the bar goes.
    if (!chosen && bar.contains(document.activeElement)) {
        const next = last?.isConnected ? last : picks[0];
        if (!next && place) place.tabIndex = -1;
        // The page stays where it is.
        (next ?? place)?.focus({ preventScroll: true });
    }
    bar.hidden = chosen === 0;
}

function set(picks: HTMLInputElement[], checked: boolean): void {
    const changed = picks.filter((pick) => pick.checked !== checked);
    for (const pick of changed) pick.checked = checked;
    // Once: whoever listens reads all of them.
    for (const type of ['input', 'change'])
        changed.at(-1)?.dispatchEvent(new Event(type, { bubbles: true }));
}

/** Takes them all out, when what was done with them has ended. */
export function clearSelection(bar: HTMLElement): void {
    for (const away of awayOf(bar)) away.remove();
    set(checkedOf(bar), false);
    sync(bar);
}

if (isFirst('selections')) {
    const syncAll = () => document.querySelectorAll<HTMLElement>(BAR).forEach(sync);
    whenAdded(BAR, sync);
    window.addEventListener('pageshow', () => setTimeout(syncAll));
    document.addEventListener('reset', ({ target }) => {
        for (const bar of document.querySelectorAll<HTMLElement>(BAR))
            if (bar.closest('form') === target) for (const away of awayOf(bar)) away.remove();
        setTimeout(syncAll);
    });
    // A row that is added, or one that was chosen and is taken out.
    new MutationObserver((records) => {
        const isPick = ({ addedNodes, removedNodes }: MutationRecord) =>
            [...addedNodes, ...removedNodes].some(hasPick);
        if (!records.some(isPick)) return;
        for (const bar of document.querySelectorAll<HTMLElement>(BAR))
            for (const record of records) keep(bar, record);
        syncAll();
    }).observe(document, { childList: true, subtree: true });

    document.addEventListener(
        'click',
        (event) => {
            const { target, shiftKey } = event;
            if (!(target instanceof Element)) return;
            const label = target.closest('.tg-pick');
            if (label && !target.matches(PICK) && shiftKey) {
                // The label would send it without the key, and in Firefox not at all.
                event.preventDefault();
                isShift = true;
                label.querySelector<HTMLElement>(PICK)?.click();
                isShift = false;
                return;
            }
            if (target.matches(PICK)) {
                const pick = target as HTMLInputElement;
                const place = [...document.querySelectorAll<HTMLElement>(BAR)]
                    .map(placeOf)
                    .find((one) => one?.contains(pick));
                const picks = picksOf(place ?? null);
                const from = last ? picks.indexOf(last) : -1;
                const to = picks.indexOf(pick);
                if ((shiftKey || isShift) && from >= 0 && to >= 0)
                    for (const one of picks.slice(Math.min(from, to), Math.max(from, to) + 1))
                        one.checked = pick.checked;
                last = pick;
            }
            const bar = target.closest<HTMLElement>(BAR);
            if (bar && target.closest('[data-tg-selection-clear]')) clearSelection(bar);
            if (bar && target.closest('[data-tg-selection-all]')) {
                set(picksOf(placeOf(bar)), true);
                bar.querySelector<HTMLElement>('[data-tg-selection-clear]')?.focus();
            }
        },
        true,
    );
    // Escape, when it is not for something that is open.
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        if (document.querySelector('dialog[open], :popover-open:not(.tg-toasts, .tg-tooltip)'))
            return;
        const { target } = event;
        const isWriting =
            target instanceof HTMLTextAreaElement ||
            (target instanceof HTMLInputElement && target.type !== 'checkbox');
        if (!isWriting)
            document.querySelectorAll<HTMLElement>(`${BAR}:not([hidden])`).forEach(clearSelection);
    });
    // Shift would choose the text between the two.
    document.addEventListener('mousedown', (event) => {
        const isPick = event.target instanceof Element && event.target.closest('.tg-pick');
        if (event.shiftKey && isPick) event.preventDefault();
    });
    document.addEventListener('change', ({ target }) => {
        if (target instanceof Element && target.matches(PICK)) syncAll();
    });
}

function hasPick(node: Node): boolean {
    return node instanceof Element && (node.matches(PICK) || node.querySelector(PICK) !== null);
}
