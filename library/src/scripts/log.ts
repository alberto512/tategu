/** Log: it follows its end, says how many arrived meanwhile, and is one stop of the keyboard. */
import { announce } from './announce';
import { stayAtEnd } from './at-end';
import { setButtonState } from './button';
import { showCurrent } from './current';
import { whenAdded } from './face';
import { isCalm, timing } from './motion';
import { isFirst } from './once';

const LINE = 'a.tg-log-line';

const wordsOf = (line: Element) =>
    [...(line.querySelector('.tg-log-line') ?? line).children]
        .map((one) => one.textContent?.trim().replace(/\s+/g, ' '))
        .filter(Boolean)
        .join(' ');

/** All that it says, one line for each. */
export const logText = (root: Element) =>
    [...root.querySelectorAll('ol > li')].map((line) => `${wordsOf(line)}\n`).join('');

/** The last line of each one, by its id: when the server draws all of it again, what comes after is new. */
const lasts = new Map<string, string>();

/** What each one does when something is pressed. Not a listener of its own: the document would keep each Log that is drawn again. */
const pressed = new WeakMap<Element, (event: MouseEvent) => void>();

/** The new ones come in from below, and the ones before go up to leave them their place. */
function follow(view: HTMLElement) {
    let going: { from: number; move: Animation } | undefined;
    return (added: HTMLElement[], wasLong: boolean) => {
        const [first, last] = [added[0], added.at(-1)];
        if (!first || !last) return;
        const news = new Set<Element>(added);
        // Drawn from the start: a browser leaves what it does not see yet for later.
        for (const one of added.slice(-60)) one.dataset.tgNew = '';
        setTimeout(() => {
            for (const one of added) delete one.dataset.tgNew;
        }, 1000);
        if (isCalm()) {
            for (const one of added.slice(-60)) one.animate({ opacity: [0, 1] }, timing('fast'));
            return;
        }
        const end = last.offsetTop + last.offsetHeight;
        // Before it was full, only what does not fit pushes.
        const pushed = wasLong ? end - first.offsetTop : view.scrollHeight - view.clientHeight;
        // Some more while the ones before are still on their way: from where they are.
        const rest = going
            ? going.from * (1 - (going.move.effect?.getComputedTiming().progress ?? 1))
            : 0;
        const from = Math.min(Math.max(0, pushed) + rest, view.clientHeight);
        const time = timing('base');
        const lines: HTMLElement[] = [];
        for (let one: Element | null = last; one; one = one.previousElementSibling) {
            if (!(one instanceof HTMLElement)) continue;
            // Further up nobody sees them move.
            if (end - one.offsetTop - one.offsetHeight >= view.clientHeight + from) break;
            lines.push(one);
        }
        going = undefined;
        // Read first and moved after, or each one would place the page again.
        for (const one of lines) {
            const y = news.has(one) ? Math.max(from, 8) : from;
            for (const old of one.getAnimations()) if (old.id === 'tg-log') old.cancel();
            if (y > 0) {
                const move = one.animate({ transform: [`translateY(${y}px)`, 'none'] }, time);
                move.id = 'tg-log';
                if (from > 0) going ??= { from, move };
            }
            if (news.has(one)) one.animate({ opacity: [0, 1] }, time);
        }
    };
}

/** The button that copies one line: it is over the one under the pointer, or the one that has the focus. */
function followLine(root: HTMLElement, view: HTMLElement, list: Element): void {
    const button = root.querySelector<HTMLElement>('[data-tg-log-one]');
    if (!button) return;
    let near: HTMLElement | null = null;
    // Where the pointer was when a key was pressed: the lines that pass under it are not looked at.
    let still = '';
    let last = '';
    const go = (line: Element | null | undefined) => {
        if (line === near || (line && !(line instanceof HTMLElement))) return;
        near?.removeAttribute('data-tg-near');
        near = line ?? null;
        button.toggleAttribute('data-tg-shown', near !== null);
        // It was the other one that was copied.
        setButtonState(button, 'idle');
        if (!near) return;
        near.dataset.tgNear = '';
        button.setAttribute('aria-description', wordsOf(near));
    };
    const lineOf = (target: EventTarget | null) =>
        target instanceof Element ? target.closest('.tg-log-item') : null;
    const isKept = () => button.matches(':focus-visible');
    const where = ({ clientX, clientY }: PointerEvent) => {
        last = `${clientX},${clientY}`;
    };
    root.addEventListener('pointermove', where);
    root.addEventListener('pointerover', (event) => {
        if (event.pointerType !== 'mouse') return;
        where(event);
        if (last === still || button.contains(event.target as Node)) return;
        still = '';
        go(lineOf(event.target));
    });
    root.addEventListener('pointerleave', (event) => {
        if (event.pointerType === 'mouse' && !isKept()) go(null);
    });
    // With a finger there is nothing under the pointer until it is pressed.
    pressed.set(root, ({ target }) => {
        if (button.contains(target as Node)) return;
        go(view.contains(target as Node) ? lineOf(target) : null);
    });
    root.addEventListener('focusin', ({ target }) => {
        if (target !== button) {
            if ((target as Element).matches(':focus-visible')) go(lineOf(target));
            return;
        }
        if (near?.isConnected || !isKept()) return;
        // The last one that is seen.
        const { bottom } = view.getBoundingClientRect();
        go(
            [...list.children].findLast(
                (one) => one.getBoundingClientRect().bottom <= bottom + 1,
            ) ?? list.lastElementChild,
        );
    });
    root.addEventListener('focusout', ({ relatedTarget }) => {
        if (!root.contains(relatedTarget as Node | null) && !root.matches(':hover')) go(null);
    });
    button.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const next = {
            ArrowDown: near?.nextElementSibling,
            ArrowUp: near?.previousElementSibling,
            Home: list.firstElementChild,
            End: list.lastElementChild,
        }[event.key];
        if (!next) return;
        event.preventDefault();
        still = last;
        go(next);
        showCurrent(view, next);
        announce(wordsOf(next), button);
    });
    button.addEventListener(
        'click',
        () => {
            button.dataset.tgCopy = near ? wordsOf(near) : '';
        },
        true,
    );
}

/** One stop in the whole list: the last one that was used, or the last of all. */
function keepOneStop(list: Element, used?: HTMLElement): void {
    if (used) {
        list.querySelector('[data-tg-stop]')?.removeAttribute('data-tg-stop');
        used.dataset.tgStop = '';
    }
    const lines = [...list.querySelectorAll<HTMLElement>(LINE)];
    const stop = list.querySelector('[data-tg-stop]') ?? lines.at(-1);
    for (const one of lines) {
        const index = one === stop ? 0 : -1;
        if (one.getAttribute('tabindex') !== String(index)) one.tabIndex = index;
    }
}

function prepare(root: HTMLElement): void {
    const view = root.querySelector<HTMLElement>('.tg-log-view');
    const list = view?.querySelector('ol');
    const back = root.querySelector<HTMLElement>('.tg-log-end');
    const count = back?.querySelector('[data-tg-count]');
    if (!view || !list || !back || !count) return;
    const max = Number(root.dataset.max);
    const plain = count.textContent;
    let waiting = 0;
    let wasLong = false;
    const arrive = follow(view);
    const keep = () => {
        if (root.id) lasts.set(root.id, list.lastElementChild?.textContent ?? '');
    };
    const say = () => {
        const words = waiting > 0 ? root.dataset.new?.replace('{n}', String(waiting)) : plain;
        if (words && count.textContent !== words) count.textContent = words;
    };
    const { isAtEnd } = stayAtEnd(view, list, back, (isLong) => {
        wasLong = isLong;
        // Its lines are the stop, when they are links.
        if (isLong && !list.querySelector(LINE)) view.tabIndex = 0;
        else if (view !== document.activeElement) view.removeAttribute('tabindex');
        if (!isAtEnd()) return;
        waiting = 0;
        say();
    });
    // Only while nobody reads above, or what is read would go.
    const trim = () => {
        while (max > 0 && list.children.length > max) {
            const first = list.firstElementChild;
            if (!first || first.contains(document.activeElement)) return;
            first.remove();
        }
    };
    keepOneStop(list);
    followLine(root, view, list);
    const known = lasts.get(root.id);
    if (known) {
        const all = [...list.children].filter((one) => one instanceof HTMLElement);
        const at = all.findLastIndex((one) => one.textContent === known);
        if (at >= 0 && isAtEnd())
            arrive(all.slice(at + 1), view.scrollHeight > view.clientHeight + 1);
    }
    keep();
    new MutationObserver((records) => {
        keepOneStop(list);
        keep();
        if (isAtEnd()) {
            trim();
            // At the end, and one after another: not older ones, nor one that takes the place of another.
            const added = records
                .filter(({ removedNodes }) => removedNodes.length === 0)
                .flatMap(({ addedNodes }) => [...addedNodes])
                .filter(
                    (one) => one instanceof HTMLElement && one.parentNode === list,
                ) as HTMLElement[];
            if (added.length > 0 && added.at(-1) === list.lastElementChild) arrive(added, wasLong);
            return;
        }
        const countOf = (nodes: NodeList) =>
            [...nodes].filter((one) => one instanceof HTMLElement).length;
        // One that takes the place of another is not a new one.
        for (const { addedNodes, removedNodes, nextSibling } of records)
            if (!nextSibling) waiting += countOf(addedNodes) - countOf(removedNodes);
        waiting = Math.max(0, waiting);
        say();
    }).observe(list, { childList: true });
}

if (isFirst('log')) {
    whenAdded('[data-tg-log]', prepare);
    document.addEventListener('click', (event) => {
        if ((event as PointerEvent).pointerType === 'mouse' || event.detail === 0) return;
        for (const root of document.querySelectorAll('[data-tg-log]')) pressed.get(root)?.(event);
    });
    // Before CopyButton reads what it copies. It is not kept there: it may be long.
    document.addEventListener(
        'click',
        ({ target }) => {
            const button =
                target instanceof Element
                    ? target.closest<HTMLElement>('[data-tg-log-copy]')
                    : null;
            const root = button?.closest('[data-tg-log]');
            if (!button || !root) return;
            button.dataset.tgCopy = logText(root);
            setTimeout(() => {
                button.dataset.tgCopy = '';
            });
        },
        true,
    );
    document.addEventListener('focusin', ({ target }) => {
        if (!(target instanceof HTMLElement) || !target.matches(LINE)) return;
        const list = target.closest('ol');
        if (list && !target.hasAttribute('data-tg-stop')) keepOneStop(list, target);
    });
    document.addEventListener('keydown', (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const line = event.target instanceof Element ? event.target.closest(LINE) : null;
        const all = line && [...(line.closest('ol')?.querySelectorAll<HTMLElement>(LINE) ?? [])];
        if (!line || !all) return;
        const at = all.indexOf(line as HTMLElement);
        const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: all.length - 1 }[
            event.key
        ];
        if (next === undefined) return;
        event.preventDefault();
        all[next]?.focus();
    });
}
