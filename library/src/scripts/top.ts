/** Which dialog is over the others: the last one that was opened, not the last one of the HTML. */
const opened = new Set<HTMLDialogElement>();
const times = new WeakMap<HTMLDialogElement, number>();

export function noteOpen(dialog: HTMLDialogElement): void {
    // What was taken out of the page stays in memory if it is still here.
    for (const one of opened) if (!one.isConnected) opened.delete(one);
    opened.delete(dialog);
    opened.add(dialog);
    times.set(dialog, performance.now());
}

export function openedAt(dialog: HTMLDialogElement): number {
    return times.get(dialog) ?? Number.NEGATIVE_INFINITY;
}

/** What was open before this script arrived goes first. */
export function inOrder(dialogs: Iterable<HTMLDialogElement>): HTMLDialogElement[] {
    const order = [...opened];
    return [...dialogs].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

export function topModal(): HTMLDialogElement | undefined {
    return inOrder(document.querySelectorAll<HTMLDialogElement>('dialog:modal')).at(-1);
}

if (typeof document !== 'undefined')
    // The ones that a project opens by itself. It does not bubble.
    document.addEventListener(
        'toggle',
        ({ target }) => {
            if (!(target instanceof HTMLDialogElement)) return;
            if (!target.open) opened.delete(target);
            else if (!opened.has(target)) noteOpen(target);
        },
        true,
    );
