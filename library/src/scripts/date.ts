/**
 * DatePicker: a text field and a calendar for a native date.
 *
 * Only with a mouse. With a finger, the calendar of the phone is better, and the
 * native input is what is seen. The native input always keeps the value.
 */

import { closeWhenLeft } from './away';
import { isComposing } from './composing';
import { day, format, fromIso, readDay, toIso } from './day';
import { keepEqual, recheck, takeOver, tell, whenAdded } from './face';
import { elementsOf } from './form';
import { isFirst } from './once';
import './quiet';

interface Parts {
    root: HTMLElement;
    native: HTMLInputElement;
    face: HTMLInputElement;
    popup: HTMLElement;
    month: HTMLElement;
    table: HTMLTableElement;
}

const ROOT = '[data-tg-date]';
const WITH_MOUSE = '(hover: hover) and (pointer: fine)';
const DAY_MS = 86_400_000;

const known = new WeakMap<HTMLElement, Parts>();
/** The first day of the month that is seen. */
const seen = new WeakMap<Parts, Date>();

function partsOf(target: EventTarget | null): Parts | undefined {
    const root = target instanceof Element ? target.closest<HTMLElement>(ROOT) : null;
    return root ? known.get(root) : undefined;
}

function move(date: Date, days: number): Date {
    return new Date(date.getTime() + days * DAY_MS);
}
/** The same day of another month, or its last one. */
function moveMonth(date: Date, months: number): Date {
    const last = day(date.getUTCFullYear(), date.getUTCMonth() + months + 1, 0);
    const same = day(
        date.getUTCFullYear(),
        date.getUTCMonth() + months,
        Math.min(date.getUTCDate(), last.getUTCDate()),
    );
    return same;
}
function today(): Date {
    const now = new Date();
    return day(now.getFullYear(), now.getMonth(), now.getDate());
}

function localeOf({ root }: Parts): string {
    return (
        root.dataset.locale ||
        root.closest<HTMLElement>('[lang]')?.lang ||
        navigator.language ||
        'en'
    );
}

/** 0 is Sunday. */
function firstOfWeek(parts: Parts): number {
    const locale = new Intl.Locale(localeOf(parts)) as Intl.Locale & {
        getWeekInfo?: () => { firstDay: number };
        weekInfo?: { firstDay: number };
    };
    const { firstDay = 1 } = locale.getWeekInfo?.() ?? locale.weekInfo ?? {};
    return firstDay % 7;
}

/** In a DateRange, what the other one has. */
function otherOf({ root, native }: Parts): { first: Date | null; other: Date | null } {
    const days = root
        .closest('[data-tg-range]')
        ?.querySelectorAll<HTMLInputElement>('input[type="date"]');
    const [from, to] = days ?? [];
    const other = fromIso((from === native ? to : from)?.value ?? '');
    return { first: to === native ? other : null, other };
}

/**
 * What is written, as a day. Without a year, the nearest to what is chosen or to today.
 * The last day of a DateRange is near the first one, and rather after it than before.
 */
function parse(parts: Parts): Date | null {
    const { native, face } = parts;
    const { first, other } = otherOf(parts);
    return readDay(face.value, {
        locale: localeOf(parts),
        near: first ? move(first, 120) : (fromIso(native.value) ?? other ?? today()),
        min: native.min,
        max: native.max,
    });
}

function show(parts: Parts, iso: string): string {
    const date = fromIso(iso);
    return date ? format(localeOf(parts), date) : '';
}

/** The field says what the native input has. */
function sync(parts: Parts): void {
    const { face, native } = parts;
    face.value = show(parts, native.value);
    face.defaultValue = show(parts, native.defaultValue);
    face.setCustomValidity('');
}

function isAllowed({ native, root }: Parts, iso: string): boolean {
    const isIn = (!native.min || iso >= native.min) && (!native.max || iso <= native.max);
    return isIn && !root.dataset.off?.split(' ').includes(iso);
}

function set(parts: Parts, iso: string): void {
    const isNew = parts.native.value !== iso;
    parts.native.value = iso;
    sync(parts);
    if (isNew) tell(parts.native, parts.face);
}

/** What was written becomes a day, or an error that keeps what was written. */
function commit(parts: Parts): void {
    const { face, native } = parts;
    if (face.value === show(parts, native.value)) return;
    if (face.value.trim() === '') {
        set(parts, '');
        return;
    }
    const date = parse(parts);
    if (date && isAllowed(parts, toIso(date))) {
        set(parts, toIso(date));
        return;
    }
    const wasChosen = native.value !== '';
    native.value = '';
    face.setCustomValidity(face.dataset.tgInvalid || '!');
    if (wasChosen) tell(native, face);
    recheck(face);
}

/** A name for the head of each column: two letters, or one where two are always the same. */
function weekdaysOf(locale: string, start: Date): { long: string; short: string }[] {
    const days = Array.from({ length: 7 }, (_, index) => move(start, index));
    const short = days.map((date) => format(locale, date, { weekday: 'short' }).slice(0, 2));
    const areDifferent = new Set(short).size > 4;
    return days.map((date, index) => ({
        long: format(locale, date, { weekday: 'long' }),
        short: areDifferent ? (short[index] ?? '') : format(locale, date, { weekday: 'narrow' }),
    }));
}

function draw(parts: Parts, focused: Date): void {
    const { table, month, native, root } = parts;
    const locale = localeOf(parts);
    // As its language writes them, and as the name of the month.
    const figures = new Intl.NumberFormat(locale);
    const first = day(focused.getUTCFullYear(), focused.getUTCMonth(), 1);
    const before = seen.get(parts);
    seen.set(parts, first);
    // It is read each time that it is written.
    const name = format(locale, first, { month: 'long', year: 'numeric' });
    if (month.textContent !== name) month.textContent = name;

    const start = move(first, -((first.getUTCDay() - firstOfWeek(parts) + 7) % 7));
    const head = table.tHead?.rows[0];
    const body = table.tBodies[0];
    if (!head || !body) return;
    head.replaceChildren(
        ...weekdaysOf(locale, start).map(({ long, short }) => {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.abbr = long;
            cell.textContent = short;
            return cell;
        }),
    );
    // There is nothing to choose further than its limits.
    const edges = { '-1': toIso(move(first, -1)), '1': toIso(moveMonth(first, 1)) };
    for (const button of root.querySelectorAll<HTMLElement>('[data-tg-go]')) {
        const edge = edges[button.dataset.tgGo === '1' ? '1' : '-1'];
        const { min, max } = native;
        const isEnd = button.dataset.tgGo === '1' ? max && edge > max : min && edge < min;
        button.ariaDisabled = isEnd ? 'true' : null;
    }
    const now = toIso(today());
    // In a DateRange, the days between the two are seen in both calendars.
    const range = [
        ...(root
            .closest('[data-tg-range]')
            ?.querySelectorAll<HTMLInputElement>('input[type="date"]') ?? []),
    ];
    const [from = '', to = ''] = range.map(({ value }) => value);
    const least = range[1] === native ? from : '';
    // Always six weeks: it never changes its height.
    body.replaceChildren(
        ...Array.from({ length: 6 }, (_, week) => {
            const row = document.createElement('tr');
            row.append(
                ...Array.from({ length: 7 }, (_, index) => {
                    const date = move(start, week * 7 + index);
                    const iso = toIso(date);
                    const cell = document.createElement('td');
                    cell.role = 'gridcell';
                    cell.ariaSelected = String(iso === native.value);
                    if (from && to && iso >= from && iso <= to)
                        cell.dataset.between = iso === from ? 'from' : iso === to ? 'to' : '';
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'tg-day';
                    button.dataset.date = iso;
                    button.textContent = figures.format(date.getUTCDate());
                    button.ariaLabel = format(locale, date, { dateStyle: 'full' });
                    button.tabIndex = iso === toIso(focused) ? 0 : -1;
                    if (date.getUTCMonth() !== first.getUTCMonth()) button.dataset.other = '';
                    if (iso === now) button.ariaCurrent = 'date';
                    if (!isAllowed(parts, iso) || iso < least) button.ariaDisabled = 'true';
                    cell.append(button);
                    return cell;
                }),
            );
            return row;
        }),
    );
    delete body.dataset.from;
    if (before && before.getTime() !== first.getTime()) {
        // Read, so that the same animation starts again.
        void body.offsetWidth;
        body.dataset.from = before < first ? '1' : '-1';
    }
}

function focusDay(parts: Parts, date: Date): void {
    draw(parts, date);
    parts.table
        .querySelector<HTMLElement>(`[data-date="${toIso(date)}"]`)
        ?.focus({ preventScroll: true });
}

function onKeydown(event: KeyboardEvent): void {
    const parts = partsOf(event.target);
    if (!parts || !(event.target instanceof HTMLElement)) return;
    if (event.key === 'Escape' && parts.popup.contains(event.target)) {
        // Safari does not give it back when it was opened with the mouse.
        setTimeout(() => {
            if (document.activeElement === document.body) parts.face.focus();
        });
        return;
    }
    if (event.target === parts.face) {
        if (event.key === 'ArrowDown') {
            if (parts.face.readOnly) return;
            event.preventDefault();
            commit(parts);
            parts.popup.showPopover();
        } else if (event.key === 'Enter' && !isComposing(event)) commit(parts);
        return;
    }
    const date = fromIso(event.target.dataset.date ?? '');
    if (!date) return;
    const after = getComputedStyle(parts.table).direction === 'rtl' ? -1 : 1;
    const weekday = (date.getUTCDay() - firstOfWeek(parts) + 7) % 7;
    const next = {
        ArrowRight: () => move(date, after),
        ArrowLeft: () => move(date, -after),
        ArrowDown: () => move(date, 7),
        ArrowUp: () => move(date, -7),
        Home: () => move(date, -weekday),
        End: () => move(date, 6 - weekday),
        PageDown: () => moveMonth(date, event.shiftKey ? 12 : 1),
        PageUp: () => moveMonth(date, event.shiftKey ? -12 : -1),
    }[event.key];
    if (!next) return;
    event.preventDefault();
    focusDay(parts, next());
}

function setUp(root: HTMLElement): void {
    const native = root.querySelector<HTMLInputElement>('input[type="date"]');
    const face = root.querySelector<HTMLInputElement>('[data-tg-face]');
    const popup = root.querySelector<HTMLElement>('[data-tg-calendar]');
    const month = root.querySelector<HTMLElement>('[data-tg-month]');
    const table = root.querySelector('table');
    const button = root.querySelector<HTMLButtonElement>('[data-tg-date-open]');
    if (!native || !face || !popup || !month || !table || !button) return;
    if (!matchMedia(WITH_MOUSE).matches) return;
    const parts = { root, native, face, popup, month, table };
    known.set(root, parts);
    takeOver(native, face);
    // Only what is seen is checked. Safari says that a date that was emptied is wrong, and
    // it would stop the form without saying it: one that is only read is never checked.
    const isFixed = native.readOnly;
    face.readOnly = isFixed;
    native.readOnly = true;
    const follow = () => {
        button.disabled = native.disabled || isFixed;
    };
    follow();
    new MutationObserver(follow).observe(native, { attributeFilter: ['disabled'] });
    button.hidden = false;
    sync(parts);
}

if (isFirst('dates')) {
    closeWhenLeft('[data-tg-calendar]');
    whenAdded(ROOT, setUp);

    document.addEventListener('keydown', onKeydown);
    // An error goes as soon as what is written is a day.
    document.addEventListener('tg-face-input', (event) => {
        const parts = partsOf(event.target);
        if (!parts || event.target !== parts.face) return;
        const date = parse(parts);
        const isRight = date && isAllowed(parts, toIso(date));
        if (!isRight && parts.face.value.trim() !== '') return;
        parts.face.setCustomValidity('');
        recheck(parts.face);
    });
    // Before the field is checked, that is when it is left.
    document.addEventListener('tg-face-change', (event) => {
        const parts = partsOf(event.target);
        if (parts && event.target === parts.face) commit(parts);
    });
    // With a finger it is the calendar of the phone, that shows also the days that are taken.
    const checkTaken = (one: Element | EventTarget | null) => {
        if (!(one instanceof HTMLInputElement) || one.type !== 'date') return;
        const root = one.closest<HTMLElement>(`${ROOT}[data-off]`);
        if (!root || known.has(root)) return;
        one.setCustomValidity(root.dataset.off?.split(' ').includes(one.value) ? '!' : '');
    };
    document.addEventListener('change', ({ target }) => checkTaken(target), true);
    document.addEventListener('reset', ({ target }) =>
        setTimeout(() => elementsOf(target as HTMLFormElement).forEach(checkTaken)),
    );
    // A script that chooses.
    document.addEventListener(
        'change',
        (event) => {
            const parts = partsOf(event.target);
            if (!parts || event.target !== parts.native || parts.face.validity.customError) return;
            sync(parts);
            recheck(parts.face);
        },
        true,
    );
    const withParts = (run: (parts: Parts) => void) => (root: HTMLElement) => {
        const parts = known.get(root);
        if (parts) run(parts);
    };
    keepEqual(ROOT, withParts(sync), withParts(commit));

    // It does not bubble.
    document.addEventListener(
        'beforetoggle',
        (event) => {
            const parts = partsOf(event.target);
            if (!parts || event.target !== parts.popup) return;
            if ((event as ToggleEvent).newState !== 'open') return;
            commit(parts);
            seen.delete(parts);
            const { min, max, value } = parts.native;
            const now = toIso(today());
            const { first, other } = otherOf(parts);
            const start =
                // Before the first one there is nothing to choose.
                (first && value < toIso(first) ? '' : value) ||
                (other && toIso(other)) ||
                (min && now < min ? min : max && now > max ? max : now);
            draw(parts, fromIso(start) ?? today());
            requestAnimationFrame(() => {
                const box = (parts.face.closest('.tg-box') ?? parts.face).getBoundingClientRect();
                const isAbove = parts.popup.offsetTop < box.top;
                parts.popup.dataset.side = isAbove ? 'top' : 'bottom';
                // It was turned to the other side: it grows from there.
                const isTurned = parts.popup.offsetLeft < box.left - 1;
                parts.popup.toggleAttribute('data-turned', isTurned);
                parts.table
                    .querySelector<HTMLElement>('.tg-day[tabindex="0"]')
                    ?.focus({ preventScroll: true });
            });
        },
        true,
    );
    document.addEventListener('click', (event) => {
        const parts = partsOf(event.target);
        if (!parts || !(event.target instanceof Element)) return;
        const go = event.target.closest<HTMLElement>('[data-tg-go]');
        const chosen = event.target.closest<HTMLElement>('.tg-day');
        if (go?.ariaDisabled === 'true') return;
        if (go) draw(parts, moveMonth(seen.get(parts) ?? today(), Number(go.dataset.tgGo)));
        else if (chosen && chosen.ariaDisabled !== 'true') {
            parts.popup.hidePopover();
            set(parts, chosen.dataset.date ?? '');
            parts.face.focus({ preventScroll: true });
            // For a DateRange, that goes on to the second one.
            parts.native.dispatchEvent(new CustomEvent('tg-day-chosen', { bubbles: true }));
        }
    });
}
