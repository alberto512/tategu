/**
 * A `<details>` that closes as slowly as it opens. The browser hides what is inside at once, and
 * only some of them wait for the movement: Safari does not. Here it stays open until it has
 * ended, also when it closes because another one with its `name` opens.
 */
import { isFirst } from './once';

const MARK = 'data-tg-details';
/** The ones that are closing. A new object each time, to know whether it is still the same one. */
const closing = new WeakMap<HTMLDetailsElement, object>();
const names = new WeakMap<HTMLDetailsElement, string>();

function giveNameBack(one: HTMLDetailsElement): void {
    const name = names.get(one);
    names.delete(one);
    if (name) one.setAttribute('name', name);
}

async function close(one: HTMLDetailsElement): Promise<void> {
    const turn = {};
    closing.set(one, turn);
    // With it, the browser would close this one as soon as another one opens.
    if (one.hasAttribute('name')) names.set(one, one.name);
    one.removeAttribute('name');
    one.setAttribute('data-tg-closing', '');
    // The arrow takes the same time, and unlike what is inside every browser gives its movement.
    const moving = one.querySelector(':scope > summary > svg')?.getAnimations() ?? [];
    await Promise.allSettled(moving.map((animation) => animation.finished));
    if (closing.get(one) !== turn) return;
    closing.delete(one);
    one.open = false;
    one.removeAttribute('data-tg-closing');
    giveNameBack(one);
}

function closeOthers(one: HTMLDetailsElement, name: string | undefined): void {
    if (!name) return;
    for (const other of document.querySelectorAll<HTMLDetailsElement>(`details[open][${MARK}]`))
        if (other !== one && other.name === name) void close(other);
}

if (isFirst('details')) {
    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || !(event.target instanceof Element)) return;
        const line = event.target.closest('summary');
        const one = line?.parentElement;
        if (!(one instanceof HTMLDetailsElement) || !one.hasAttribute(MARK)) return;
        // What is pressed inside of the line does not open it.
        if (event.target.closest('a, button, input, select, textarea, label, summary') !== line)
            return;
        if (!one.open) {
            closeOthers(one, one.name);
            return;
        }
        event.preventDefault();
        if (!closing.has(one)) {
            void close(one);
            return;
        }
        // Pressed again before it ends: it goes back from where it is.
        closing.delete(one);
        closeOthers(one, names.get(one));
        one.removeAttribute('data-tg-closing');
        giveNameBack(one);
    });
}
