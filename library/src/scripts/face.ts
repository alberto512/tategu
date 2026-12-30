/**
 * A native control that keeps its value, its name and its place in the form, and a
 * text field that is seen instead of it. Combobox and DatePicker. Without this script,
 * the native one is there and works.
 */
import { elementsOf } from './form';
import { isFirst } from './once';

const FACE = '[data-tg-face]';

/** What ties a control to its label, its help and its error, and what is checked. */
const MOVED = [
    'required',
    'autofocus',
    'aria-describedby',
    'aria-invalid',
    'data-tg-control',
    'data-tg-invalid',
];

/** The text field takes the place of the native control. */
export function takeOver(native: HTMLInputElement | HTMLSelectElement, face: HTMLInputElement) {
    const isStart = native.autofocus || native === document.activeElement;
    for (const name of MOVED) {
        const value = native.getAttribute(name);
        if (value === null) continue;
        native.removeAttribute(name);
        face.setAttribute(name, value);
    }
    // The native one keeps its id and its name: it is the one that a script looks for.
    face.id = `${native.id}-text`;
    face.dataset.tgOwner = native.id;
    native.dataset.tgFacedBy = face.id;
    for (const label of native.labels ?? []) label.htmlFor = face.id;
    const form = native.getAttribute('form');
    if (form !== null) face.setAttribute('form', form);
    const follow = () => {
        face.disabled = native.disabled;
    };
    follow();
    new MutationObserver(follow).observe(native, { attributeFilter: ['disabled'] });
    face.hidden = false;
    native.hidden = true;
    // Firefox and Safari still say the native one for a moment, although it is hidden.
    const isFree = [null, document.body, native].includes(document.activeElement as HTMLElement);
    if (isStart && isFree) face.focus();
}

/** What is wrong in the field may be right now. */
export function recheck(face: HTMLInputElement): void {
    face.dispatchEvent(new CustomEvent('tg-check', { bubbles: true }));
}

/** As the browser does when somebody chooses. Then what is seen is checked again. */
export function tell(native: HTMLElement, face: HTMLInputElement): void {
    for (const type of ['input', 'change'])
        native.dispatchEvent(new Event(type, { bubbles: true }));
    recheck(face);
}

/** The controls of a form that are inside `selector`, also from another part of the page. */
export function rootsOf(form: HTMLFormElement, selector: string): HTMLElement[] {
    const roots = elementsOf(form).map((control) => control.closest<HTMLElement>(selector));
    return [...new Set(roots)].filter((root) => root !== null);
}

/**
 * Keeps what is seen equal to what is sent: when the form starts again, when the browser
 * brings back a page with what it had, and just before it is sent.
 */
export function keepEqual(
    selector: string,
    sync: (root: HTMLElement) => void,
    commit: (root: HTMLElement) => void,
): void {
    document.addEventListener('reset', (event) => {
        const form = event.target as HTMLFormElement;
        setTimeout(() => rootsOf(form, selector).forEach(sync));
    });
    window.addEventListener('pageshow', () => {
        const all = () => document.querySelectorAll<HTMLElement>(selector).forEach(sync);
        all();
        // Chromium brings back the controls a moment later.
        setTimeout(all);
    });
    document.addEventListener(
        'submit',
        (event) => {
            const form = event.target as HTMLFormElement;
            for (const root of rootsOf(form, selector)) commit(root);
            if (form.noValidate || event.submitter?.hasAttribute('formnovalidate')) return;
            if (rootsOf(form, selector).every((root) => isRight(root))) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            form.reportValidity();
        },
        true,
    );
}

function isRight(root: HTMLElement): boolean {
    const face = root.querySelector<HTMLInputElement>(FACE);
    // What cannot be written now is not sent either.
    return !face || face.matches(':disabled') || face.validity.valid;
}

if (isFirst('faces')) {
    // Whoever listens to the form hears the native control, and not each letter of its face.
    for (const type of ['input', 'change'])
        document.addEventListener(
            type,
            (event) => {
                if (!(event.target instanceof HTMLInputElement) || !event.target.matches(FACE))
                    return;
                event.stopImmediatePropagation();
                event.target.dispatchEvent(new CustomEvent(`tg-face-${type}`, { bubbles: true }));
            },
            true,
        );
}

type Watch = { selector: string; run: (element: HTMLElement) => void; seen: WeakSet<Element> };
const watches: Watch[] = [];

function look(from: ParentNode, { selector, run, seen }: Watch): void {
    const found = [...from.querySelectorAll<HTMLElement>(selector)];
    if (from instanceof HTMLElement && from.matches(selector)) found.unshift(from);
    for (const element of found) {
        if (seen.has(element)) continue;
        seen.add(element);
        run(element);
    }
}

/** Now, and with what is added later. One observer for all, that looks only at what is new. */
export function whenAdded(selector: string, run: (element: HTMLElement) => void): void {
    const watch: Watch = { selector, run, seen: new WeakSet() };
    if (watches.push(watch) === 1)
        new MutationObserver((records) => {
            for (const { addedNodes } of records)
                for (const node of addedNodes)
                    if (node instanceof Element && node.isConnected)
                        for (const one of watches) look(node, one);
        }).observe(document, { childList: true, subtree: true });
    look(document, watch);
}
