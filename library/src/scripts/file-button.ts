/**
 * FileButton: its button opens the files of the system, and what is chosen is sent at once.
 *
 * The button is the one that sends the form, so it says alone that it is busy, and without
 * this script the native input is there and it still sends it.
 */
import { announce } from './announce';
import { whenAdded } from './face';
import { refusalOf } from './files';
import { isFirst } from './once';

const ROOT = '[data-tg-file-button]';

function rootOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof Element ? target.closest<HTMLElement>(ROOT) : null;
}

function say(root: HTMLElement, message: string): void {
    const error = root.querySelector<HTMLElement>('.tg-field-error');
    const text = error?.querySelector('[data-tg-error-text]');
    if (!error || !text) return;
    text.textContent = message;
    error.hidden = !message;
    announce(message, root, 'assertive');
}

if (isFirst('fileButtons')) {
    whenAdded(ROOT, (root) => {
        root.dataset.ready = '';
    });
    document.addEventListener('click', (event) => {
        const root = rootOf(event.target);
        const input = root?.querySelector<HTMLInputElement>('input[type="file"]');
        if (!root || !input || event.defaultPrevented) return;
        if (!(event.target as Element).closest('.tg-button')) return;
        event.preventDefault();
        // Empty, or the same file after an error would change nothing.
        input.value = '';
        input.click();
    });
    document.addEventListener('change', (event) => {
        const root = rootOf(event.target);
        const input = event.target;
        if (!root || !(input instanceof HTMLInputElement) || !input.files?.length) return;
        const problems = [...input.files].map((file) => refusalOf(file, input, root));
        const said = problems.filter(Boolean).join('. ');
        say(root, said);
        // All of them or none: half of an import is worse than none.
        if (said) input.value = '';
        else input.form?.requestSubmit(root.querySelector<HTMLElement>('.tg-button'));
    });
}
