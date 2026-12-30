/** What grows at its end: it stays at the last one, unless the person went up to read. */
import { pointedBy } from './hash';
import { isCalm } from './motion';

/** This near the end is at the end. */
const NEAR = 48;
/** And this far, there is a way back. */
const FAR = 160;
/** How long somebody who went up a little has to rest to be at the end again. */
const REST_MS = 400;

const farOf = (view: HTMLElement) => view.scrollHeight - view.clientHeight - view.scrollTop;

export interface AtEnd {
    toEnd(isSoft?: boolean): void;
    /** If it follows what arrives. */
    isAtEnd(): boolean;
}

/** `back` is what is seen when the end is far, and `look` runs each time that something changes. */
export function stayAtEnd(
    view: HTMLElement,
    list: HTMLElement,
    back: HTMLElement,
    look?: (isLong: boolean) => void,
): AtEnd {
    // A link to one of them goes to it.
    let isAtEnd = !list.contains(pointedBy(location.hash));
    // Drawn again by `refreshParts`, where the person was reading.
    if (view.scrollTop > 0 && farOf(view) > NEAR) isAtEnd = false;
    /** At the end the browser holds nothing: what goes at the top would look like a person who leaves. */
    const follow = (is: boolean) => {
        isAtEnd = is;
        if (is) view.style.setProperty('overflow-anchor', 'none');
        else view.style.removeProperty('overflow-anchor');
    };
    let last = view.scrollTop;
    const toEnd = (isSoft = false) => {
        follow(true);
        view.scrollTo({
            top: view.scrollHeight,
            behavior: isSoft && !isCalm() ? 'smooth' : 'instant',
        });
        // The person may go up before the event of this one arrives.
        last = view.scrollTop;
    };
    /** Where the first ones are: one of them may go when the older ones arrive. Not a button or a day. */
    let held: [Element, number][] = [];
    /** Without how far it still is, when it is coming in. */
    const placeOf = (one: Element) =>
        one.getBoundingClientRect().top -
        new DOMMatrixReadOnly(getComputedStyle(one).transform).m42 -
        view.getBoundingClientRect().top +
        view.scrollTop;
    const hold = () => {
        held = [];
        for (const one of list.children) {
            if (one.matches('.tg-message, .tg-log-item')) held.push([one, placeOf(one)]);
            if (held.length === 4) return;
        }
    };
    const lookAll = () => {
        const isLong = view.scrollHeight > view.clientHeight + 1;
        const isGone = !isLong || farOf(view) < FAR;
        look?.(isLong);
        // Its button had the focus: it goes to what it moved.
        if (isGone && back.contains(document.activeElement)) view.focus({ preventScroll: true });
        back.hidden = isGone;
        hold();
    };
    // A picture that arrives, the keyboard of a phone, a text that grows.
    const sizes = new ResizeObserver(() => {
        if (isAtEnd) toEnd();
        lookAll();
    });
    sizes.observe(view);
    // Also what goes before the list, such as a message.
    for (const one of view.children) sizes.observe(one);
    let rest = 0;
    /** It goes up. If it rests nearly at the end, a little later it is at the end again. */
    const leave = () => {
        if (view.scrollHeight <= view.clientHeight + 1) return;
        follow(false);
        clearTimeout(rest);
        rest = window.setTimeout(() => {
            if (farOf(view) <= NEAR) follow(true);
        }, REST_MS);
    };
    view.addEventListener(
        'scroll',
        () => {
            const top = view.scrollTop;
            // Any step up is the person who leaves: when lines arrive all the time, the next one
            // would bring them back before they are far. Down, it may be on its way to the end.
            if (top < last && farOf(view) > 1) leave();
            else if (top > last && farOf(view) <= NEAR) follow(true);
            last = top;
            lookAll();
        },
        { passive: true },
    );
    // Before it has moved, and also when what arrives moves it down more than they go up.
    view.addEventListener(
        'wheel',
        ({ deltaY, ctrlKey }) => {
            if (deltaY < 0 && !ctrlKey) leave();
        },
        { passive: true },
    );
    view.addEventListener('keydown', ({ key }) => {
        if (['ArrowUp', 'PageUp', 'Home'].includes(key)) leave();
    });
    back.addEventListener('click', () => toEnd(true));
    // Older ones that are put before the first: what is being read stays where it is. The
    // browser does it alone, but not from the very top, which is where they are asked for.
    let first = list.firstElementChild;
    new MutationObserver(() => {
        const was = first;
        first = list.firstElementChild;
        const kept = held.find(([one]) => one.parentNode === list);
        if (!kept || isAtEnd || (was === first && last > 1)) return;
        view.style.setProperty('overflow-anchor', 'none');
        view.scrollTop = last + placeOf(kept[0]) - kept[1];
        last = view.scrollTop;
        hold();
        requestAnimationFrame(() => follow(isAtEnd));
    }).observe(list, { childList: true });
    return { toEnd, isAtEnd: () => isAtEnd };
}
