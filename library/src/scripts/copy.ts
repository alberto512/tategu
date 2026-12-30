/** Copies the value of the button, and says it in the button itself. */
import { announce } from './announce';
import { setButtonState } from './button';
import { isFirst } from './once';
import { showTooltip } from './tooltip';

const COPIED_MS = 1600;
const timers = new WeakMap<HTMLElement, number>();

/** Without permission, or in a page that is not secure, the old way still works. */
function copyOld(text: string, near: Element): boolean {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    (near.closest('dialog') ?? document.body).append(area);
    area.select();
    const isDone = document.execCommand('copy');
    area.remove();
    return isDone;
}

/** Copies a text, from any place. `false` when the browser did not let it. */
export async function copyText(text: string, near: Element = document.body): Promise<boolean> {
    const isDone = await navigator.clipboard?.writeText(text).then(
        () => true,
        () => false,
    );
    if (isDone) return true;
    const focused = document.activeElement;
    const isDoneOld = copyOld(text, near);
    if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
    return isDoneOld;
}

async function copy(button: HTMLElement): Promise<void> {
    const isDone = await copyText(button.dataset.tgCopy ?? '', button);
    // Safari does not give the focus to a button that is pressed.
    button.focus({ preventScroll: true });
    if (!isDone) {
        const { tgCopyFailed = '' } = button.dataset;
        announce(tgCopyFailed, button, 'assertive');
        showTooltip(button, tgCopyFailed);
        return;
    }
    setButtonState(button, 'done');
    if (button.ariaLabel) announce(button.dataset.tgCopied ?? '', button);
    clearTimeout(timers.get(button));
    timers.set(
        button,
        window.setTimeout(() => setButtonState(button, 'idle'), COPIED_MS),
    );
}

if (isFirst('copying')) {
    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element && event.target.closest<HTMLElement>('[data-tg-copy]');
        if (button) void copy(button);
    });
}
