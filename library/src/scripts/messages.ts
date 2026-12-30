/** Messages: at the last one, and there it stays unless the person went up to read. */

import { stayAtEnd } from './at-end';
import { isComposing } from './composing';
import { whenAdded } from './face';
import { isCalm, timing } from './motion';
import { isFirst } from './once';

function prepare(root: HTMLElement): void {
    const view = root.querySelector<HTMLElement>('.tg-messages-view');
    const list = view?.querySelector('ol');
    const back = root.querySelector<HTMLElement>('.tg-messages-end');
    if (!view || !list || !back) return;
    const { toEnd } = stayAtEnd(view, list, back, (isLong) => {
        // Only what moves is a stop of the keyboard.
        if (isLong) view.tabIndex = 0;
        else view.removeAttribute('tabindex');
    });
    new MutationObserver((records) => {
        const added = records
            .flatMap(({ addedNodes }) => [...addedNodes])
            .filter((one) => one instanceof HTMLElement);
        // What was just written, and not older ones, nor one that takes the place of itself.
        const last = list.lastElementChild;
        const isNew = records.every(({ removedNodes }) => removedNodes.length === 0);
        if (isNew && last?.matches('[data-own]') && added.some((one) => one === last)) toEnd();
        if (isCalm()) return;
        for (const one of added)
            if (one === list.lastElementChild)
                one.animate({ opacity: [0, 1], translate: ['0 0.5rem', 'none'] }, timing('base'));
    }).observe(list, { childList: true });
}

if (isFirst('messages')) {
    whenAdded('[data-tg-messages]', prepare);
    document.addEventListener('keydown', (event) => {
        const { target } = event;
        if (!(target instanceof HTMLTextAreaElement) || event.key !== 'Enter') return;
        const form = target.closest<HTMLFormElement>('form[data-tg-write]');
        if (!form || event.shiftKey || isComposing(event)) return;
        // The keyboard of a phone has no Shift and Enter.
        if (matchMedia('(pointer: coarse)').matches) return;
        event.preventDefault();
        if (target.value.trim()) form.requestSubmit();
    });
}
