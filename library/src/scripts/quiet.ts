/**
 * What was opened with the pointer and closed with Escape gives the focus back to its button,
 * and the browser would draw its ring: it looks as if it were chosen. The ring waits for the
 * next key of who does use the keyboard.
 */
import { isFirst } from './once';

const EDITABLE = 'input, textarea, select, [contenteditable]';
/** They say nothing about how somebody moves. */
const OTHER_KEYS = ['Escape', 'Shift', 'Control', 'Alt', 'Meta'];

let isByHand = false;

if (isFirst('quiet')) {
    document.addEventListener(
        'pointerdown',
        () => {
            isByHand = true;
        },
        true,
    );
    document.addEventListener(
        'keydown',
        ({ key, target }) => {
            if (OTHER_KEYS.includes(key)) return;
            // To write in a field is not to go around with the keyboard.
            if (key !== 'Tab' && target instanceof Element && target.matches(EDITABLE)) return;
            isByHand = false;
            if (target instanceof HTMLElement) delete target.dataset.tgQuiet;
        },
        true,
    );
    document.addEventListener('focusin', ({ target }) => {
        if (!isByHand || !(target instanceof HTMLElement) || target.matches(EDITABLE)) return;
        // Not only when the ring is there: Chrome draws it a moment later.
        target.dataset.tgQuiet = '';
    });
    document.addEventListener('focusout', ({ target }) => {
        if (target instanceof HTMLElement) delete target.dataset.tgQuiet;
    });
}
