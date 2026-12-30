/**
 * Patient errors: a control is checked when it is left, never while it is typed
 * in for the first time. Once it has an error, that goes as soon as it is right.
 */
import { announce } from './announce';
import { elementsOf } from './form';
import { enter } from './leave';
import { isCalm, timing } from './motion';
import { readNumber } from './number';
import { isFirst } from './once';

/** Its most height, and its insets and margins. */
const LIST_MAX_PX = 384;
const LIST_EDGES_PX = 20;
/** Lower than this it does not open under its field. */
const LIST_LEAST_PX = 122;

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function controlOf(target: EventTarget | null): Control | null {
    return target instanceof HTMLElement && target.matches('[data-tg-control]')
        ? (target as Control)
        : null;
}

/** Several controls may share one error, as the options of a RadioGroup: then it is of the group. */
function ownerOf(control: HTMLElement): HTMLElement {
    const group = control.dataset.tgControl;
    return (group && document.getElementById(group)) || control;
}

function isInvalid(control: Control): boolean {
    return ownerOf(control).ariaInvalid === 'true';
}

function isTicked(control: Control): boolean {
    return control instanceof HTMLInputElement && /^(checkbox|radio)$/.test(control.type);
}

/** Its error, if it has one. */
function errorOf(control: Control): string {
    const { id } = ownerOf(control);
    return (
        document
            .getElementById(`${control.dataset.tgOwner ?? id}-error`)
            ?.querySelector('[data-tg-error-text]')?.textContent ?? ''
    );
}

/** Shows an error under a control, or takes it away with an empty message. */
export function setFieldError(control: HTMLElement, message: string): void {
    // A DatePicker or a Combobox: what is seen is another one.
    const face = control.dataset.tgFacedBy;
    const seen = (face && document.getElementById(face)) || control;
    const owner = ownerOf(seen);
    const error = document.getElementById(`${seen.dataset.tgOwner ?? owner.id}-error`);
    const text = error?.querySelector('[data-tg-error-text]');
    if (!error || !text) return;

    // Emptied too: a description is read even when it is hidden.
    text.textContent = message;
    owner.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (error.hidden === !message) return;
    const height = error.offsetHeight + Number.parseFloat(getComputedStyle(error).marginTop);
    error.hidden = !message;
    // What is under it, or a dialog in the middle, gives way little by little.
    if (message) enter(error);
    else if (!isCalm())
        error.parentElement?.animate({ paddingBottom: [`${height}px`, '0px'] }, timing('fast'));
}

function check(control: Control): void {
    // It is about something that was not taken: only the next answer takes it away.
    if (control.dataset.tgKeepError !== undefined && control.validity.valid) return;
    const message = control.validity.valid
        ? ''
        : control.dataset.tgInvalid || control.validationMessage;
    setFieldError(control, message);
}

/** It was left with an error: whoever does not see it is already in the next field. */
function checkLeft(control: Control): void {
    const wasInvalid = isInvalid(control);
    check(control);
    if (wasInvalid || !isInvalid(control)) return;
    const name = document.getElementById(
        `${control.dataset.tgOwner ?? ownerOf(control).id}-label`,
    )?.textContent;
    announce([name?.trim(), errorOf(control)].filter(Boolean).join(': '), control);
}

/** A number is written in a text field, which has no limits of its own. */
function checkLimits(control: Control): void {
    const { tgMin, tgMax, tgStep } = control.dataset;
    if (!tgMin && !tgMax && !tgStep) return;
    const number = readNumber(control.value, document.documentElement.lang);
    const steps = tgStep ? ((number ?? 0) - Number(tgMin ?? 0)) / Number(tgStep) : 0;
    const isOut =
        number !== null &&
        ((tgMin && number < Number(tgMin)) ||
            (tgMax && number > Number(tgMax)) ||
            Math.abs(steps - Math.round(steps)) > 1e-6);
    control.setCustomValidity(isOut ? 'out of its limits' : '');
}

/** A question with several answers that needs at least one: the browser has no such rule. */
function checkLeast(group: HTMLElement): HTMLInputElement | undefined {
    const options = [...group.querySelectorAll<HTMLInputElement>('input:not(:disabled)')];
    const [first] = options;
    first?.setCustomValidity(options.some(({ checked }) => checked) ? '' : 'required');
    return first;
}

function controlsOf(form: HTMLFormElement): Control[] {
    return elementsOf(form)
        .map(controlOf)
        .filter((control) => control !== null);
}

function empty(control?: HTMLInputElement | null): void {
    if (!control) return;
    control.value = '';
    control.dispatchEvent(new InputEvent('input', { bubbles: true }));
    control.focus();
}

function togglePassword(button: HTMLElement, isShown?: boolean): void {
    const control = document.getElementById(button.getAttribute('aria-controls') ?? '');
    if (!(control instanceof HTMLInputElement)) return;
    const show = isShown ?? control.type === 'password';
    if (show === (control.type === 'text')) return;
    control.type = show ? 'text' : 'password';
    button.toggleAttribute('data-shown', show);
    const label = button.ariaLabel ?? '';
    button.ariaLabel = button.dataset.tgPassword ?? '';
    button.dataset.tgPassword = label;
}

/** Left by pressing something else. */
const waiting = new Set<Control>();
let isPressing = false;

/** An error moves what is under it: not while the button that is being pressed is there. */
function checkLater(control: Control): void {
    if (isPressing) waiting.add(control);
    else checkLeft(control);
}

function release(): void {
    // A finger sends its click a moment later.
    setTimeout(() => {
        isPressing = false;
        for (const control of waiting) if (document.activeElement !== control) checkLeft(control);
        waiting.clear();
    }, 60);
}

if (isFirst('fields')) {
    document.addEventListener(
        'pointerdown',
        () => {
            isPressing = true;
        },
        true,
    );
    for (const type of ['pointerup', 'pointercancel', 'dragend'])
        document.addEventListener(type, release, true);

    document.addEventListener('focusout', (event) => {
        const control = controlOf(event.target);
        if (!control) return;
        // Left empty, or not ticked: it is not an error until the form is sent.
        const isAnswered =
            !isTicked(control) && (control.value !== '' || control.validity.badInput);
        // What the server said stays until it is written again.
        if (!control.validity.valid && (isAnswered || isInvalid(control))) checkLater(control);
    });
    for (const type of ['input', 'change', 'tg-check'])
        document.addEventListener(type, (event) => {
            const control = controlOf(event.target);
            if (!control) return;
            checkLimits(control);
            const group = ownerOf(control);
            const least = group.matches('[data-tg-least]') ? checkLeast(group) : null;
            if (isInvalid(control)) check(least ?? control);
        });
    // Before what is pressed can send the form, also with what was added later.
    for (const type of ['pointerdown', 'keydown', 'click'])
        document.addEventListener(
            type,
            () => {
                for (const group of document.querySelectorAll<HTMLElement>('[data-tg-least]'))
                    checkLeast(group);
                for (const control of document.querySelectorAll<HTMLInputElement>(
                    '[data-tg-min], [data-tg-max], [data-tg-step]',
                ))
                    checkLimits(control);
            },
            true,
        );
    // The browser's own bubble would repeat the message.
    document.addEventListener(
        'invalid',
        (event) => {
            const control = controlOf(event.target);
            if (!control) return;
            event.preventDefault();
            check(control);
            const first =
                control.form &&
                elementsOf(control.form).find(
                    (one) =>
                        !one.matches(':disabled') && (one as Control).validity?.valid === false,
                );
            if (first === control) control.focus();
        },
        true,
    );
    document.addEventListener('reset', (event) => {
        for (const control of controlsOf(event.target as HTMLFormElement))
            setFieldError(control, '');
    });

    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element &&
            event.target.closest<HTMLElement>('[data-tg-password]');
        if (button) togglePassword(button);

        const clear = event.target instanceof Element && event.target.closest('[data-tg-clear]');
        if (clear) empty(clear.closest('.tg-box')?.querySelector('input'));
    });
    // Its list grows from it, also when it only fits over it. Nothing in CSS says so.
    for (const type of ['pointerdown', 'keydown'])
        document.addEventListener(type, (event) => {
            const control = controlOf(event.target);
            if (!(control instanceof HTMLSelectElement)) return;
            const { top, bottom, height } = control.getBoundingClientRect();
            const rows = control.querySelectorAll('option:not([hidden]), optgroup').length;
            const list = Math.min(rows * height + LIST_EDGES_PX, LIST_MAX_PX);
            const under = innerHeight - bottom;
            // As its `position-try-fallbacks`: over it when all of it fits there, or when there is almost nothing under it.
            control.toggleAttribute(
                'data-up',
                under < list && (top >= list || under < LIST_LEAST_PX),
            );
        });
    // Safari says that a list chosen with the mouse has the focus of the keyboard.
    document.addEventListener('pointerdown', (event) => {
        const control = controlOf(event.target);
        if (control instanceof HTMLSelectElement) control.dataset.pressed = '';
    });
    for (const type of ['keydown', 'focusout'])
        document.addEventListener(type, (event) => {
            const control = controlOf(event.target);
            if (control instanceof HTMLSelectElement) delete control.dataset.pressed;
        });
    // All of the box is the control: its icon, its suffix and its edge too.
    document.addEventListener('mousedown', (event) => {
        const box = event.target instanceof Element ? event.target.closest('.tg-box') : null;
        if (!box || (event.target as Element).closest('button, a, .tg-control')) return;
        event.preventDefault();
        box.querySelector<HTMLElement>('.tg-control')?.focus();
    });
    // Escape empties a search before it closes what is around it.
    document.addEventListener(
        'keydown',
        (event) => {
            const search = event.target;
            if (event.key !== 'Escape' || !(search instanceof HTMLInputElement)) return;
            if (search.type !== 'search' || search.value === '') return;
            if (!search.matches('[data-tg-control]')) return;
            event.preventDefault();
            event.stopPropagation();
            empty(search);
        },
        true,
    );
    // Sent as a password again, or the browser would remember it as a common text.
    document.addEventListener('submit', (event) => {
        for (const control of controlsOf(event.target as HTMLFormElement)) {
            const button = control.parentElement?.querySelector<HTMLElement>('[data-tg-password]');
            if (button) togglePassword(button, false);
        }
    });
}
