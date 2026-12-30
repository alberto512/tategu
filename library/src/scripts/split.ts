/**
 * SplitView: its list stays where it was from one page to the next, and the row that is chosen
 * is in sight, also when it is far down.
 */
import { showCurrent } from './current';
import { whenAdded } from './face';
import { isFirst } from './once';

const LIST = '.tg-split-list';
/** In this tab, and for the list of this address. */
const keyOf = (split: HTMLElement) => `tg-split ${split.dataset.tgSplit}`;

/** A browser that keeps nothing refuses it with an error. */
function keep(split: HTMLElement, top?: number): number {
    try {
        if (top !== undefined) sessionStorage.setItem(keyOf(split), String(top));
        return Number(sessionStorage.getItem(keyOf(split)));
    } catch {
        return 0;
    }
}

if (isFirst('splits')) {
    whenAdded('[data-tg-split]', (split) => {
        const list = split.querySelector<HTMLElement>(LIST);
        if (!list) return;
        list.scrollTop = keep(split);
        showCurrent(list, list.querySelector('[aria-current]:not([aria-current="false"])'));
    });
    // Before its row takes the person to another page.
    document.addEventListener(
        'click',
        ({ target }) => {
            const list = target instanceof Element ? target.closest<HTMLElement>(LIST) : null;
            const split = list?.closest<HTMLElement>('[data-tg-split]');
            if (list && split) keep(split, list.scrollTop);
        },
        true,
    );
}
