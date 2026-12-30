/** Fields that are only asked with some answers to another control of the same form. */
import { whenAdded } from './face';
import { elementsOf } from './form';
import { isCalm, timing } from './motion';
import { isFirst } from './once';

const FIELDS = '[data-tg-when]';
/** What is opening or closing. */
const moves = new WeakMap<HTMLElement, Animation[]>();

/** It is said in its own attribute: `disabled` may also be of the project. */
const isAsked = (fields: HTMLElement) => fields.dataset.tgAsked !== undefined;

/** What a control answers now, or nothing when there is none with that name. */
function answersOf(form: HTMLFormElement, name: string): string[] | null {
    const controls = elementsOf(form).filter(
        (control) => control.getAttribute('name') === name,
    ) as HTMLInputElement[];
    if (controls.length === 0) return null;
    return controls.flatMap((control) => {
        // It is not asked either.
        if (control.closest(`${FIELDS}:not([data-tg-asked])`)) return [];
        if (control instanceof HTMLSelectElement)
            return [...control.selectedOptions].map(({ value }) => value);
        const isOption = control.type === 'checkbox' || control.type === 'radio';
        return isOption && !control.checked ? [] : [control.value];
    });
}

/** The one that is seen after it. */
function nextOf(fields: HTMLElement): HTMLElement | null {
    let next = fields.nextElementSibling;
    while (next && !next.checkVisibility()) next = next.nextElementSibling;
    return next as HTMLElement | null;
}

function move(fields: HTMLElement, options: KeyframeAnimationOptions): Animation[] {
    if (isCalm()) return [fields.animate({ opacity: [0, 1] }, options)];
    const { height, marginTop, marginBottom } = getComputedStyle(fields);
    const all = [
        fields.animate(
            {
                opacity: [0, 1],
                height: ['0px', height],
                marginTop: ['0px', marginTop],
                marginBottom: ['0px', marginBottom],
                overflow: ['clip', 'clip'],
            },
            options,
        ),
    ];
    // A grid already has the space for it: what comes after takes it back little by little.
    const gap = Number.parseFloat(getComputedStyle(fields.parentElement ?? fields).rowGap);
    const next = nextOf(fields);
    if (gap && next) {
        const margin = Number.parseFloat(getComputedStyle(next).marginTop);
        all.push(next.animate({ marginTop: [`${margin - gap}px`, `${margin}px`] }, options));
    }
    return all;
}

function stop(fields: HTMLElement): void {
    for (const one of moves.get(fields) ?? []) one.cancel();
    moves.delete(fields);
}

function show(fields: HTMLFieldSetElement, isMoving: boolean): void {
    stop(fields);
    fields.dataset.tgAsked = '';
    fields.disabled = fields.dataset.tgDisabled !== undefined;
    fields.hidden = false;
    if (isMoving) moves.set(fields, move(fields, timing('base')));
}

function hide(fields: HTMLFieldSetElement, isMoving: boolean): void {
    stop(fields);
    // From this moment it is not sent, nor stops the form because something is missing in it.
    delete fields.dataset.tgAsked;
    fields.disabled = true;
    if (!isMoving) {
        fields.hidden = true;
        return;
    }
    const all = move(fields, {
        ...timing('fast', 'exit'),
        direction: 'reverse',
        fill: 'forwards',
    });
    moves.set(fields, all);
    if (all[0])
        all[0].onfinish = () => {
            fields.hidden = true;
            stop(fields);
        };
}

function look(fields: HTMLFieldSetElement, isMoving = false): void {
    const { tgWhen = '', tgIs = '[]' } = fields.dataset;
    const answers = fields.form && answersOf(fields.form, tgWhen);
    if (!answers) return;
    const isWanted = (JSON.parse(tgIs) as string[]).some((one) => answers.includes(one));
    if (isWanted === isAsked(fields)) return;
    if (isWanted) show(fields, isMoving);
    else hide(fields, isMoving);
}

/** In the order of the page: what one of them answers may decide the next. They may be out of the form. */
function lookAll(form?: HTMLFormElement | null, isMoving = false): void {
    for (const fields of document.querySelectorAll<HTMLFieldSetElement>(FIELDS))
        if (!form || fields.form === form) look(fields, isMoving);
}

if (isFirst('when')) {
    // Before whoever asks what the form has now, such as a SaveBar.
    document.addEventListener(
        'change',
        ({ target }) => {
            if (target instanceof Element && target.matches('input, select, textarea'))
                lookAll((target as HTMLInputElement).form, true);
        },
        true,
    );
    document.addEventListener('reset', () => setTimeout(lookAll));
    window.addEventListener('pageshow', () => setTimeout(lookAll));
    whenAdded(FIELDS, (fields) => look(fields as HTMLFieldSetElement));
}
