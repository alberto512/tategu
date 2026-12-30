import './quiet';

const EDGE = 8;

/** Whole on the screen: beside a button in the middle of a phone there is no side with room. */
export function keepInside(menu: HTMLElement): void {
    const { offsetLeft: left, offsetWidth: width } = menu;
    const most = document.documentElement.clientWidth - EDGE - width;
    const shift = Math.max(EDGE, Math.min(left, most)) - left;
    menu.style.setProperty('--tg-shift', `${left < EDGE || left > most ? shift : 0}px`);
}

/** The side that the browser chose, so that the menu grows from its button. */
export function markSide(menu: HTMLElement, trigger: HTMLElement | null): void {
    keepInside(menu);
    if (!trigger) return;

    const from = trigger.getBoundingClientRect();
    // Not getBoundingClientRect: it is still small, as it starts to grow.
    const isAbove = menu.offsetTop + menu.offsetHeight / 2 < from.top + from.height / 2;
    const isEnd = menu.offsetLeft + menu.offsetWidth / 2 < from.left + from.width / 2;

    menu.dataset.side = isAbove ? 'top' : 'bottom';
    menu.dataset.align = isEnd ? 'end' : 'start';
}
