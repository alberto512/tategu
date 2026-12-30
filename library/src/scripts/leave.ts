import { isCalm, timing } from './motion';

/** Further down nobody sees them move. */
const ROWS_MAX = 60;

/** A row of a table cannot get lower: the ones under it go up, and its columns to their new place. */
function closeRow(row: HTMLTableRowElement): void {
    const table = row.closest('table');
    const cells = [...(table?.rows ?? [])]
        .filter((one) => one !== row)
        .slice(0, ROWS_MAX)
        .flatMap((one) => [...one.cells]);
    const before = cells.map((cell) => cell.getBoundingClientRect());
    row.remove();
    const after = cells.map((cell) => cell.getBoundingClientRect());
    cells.forEach((cell, index) => {
        const [from, to] = [before[index], after[index]];
        if (!from || !to || (from.top === to.top && from.left === to.left)) return;
        cell.animate(
            {
                transform: [`translate(${from.left - to.left}px, ${from.top - to.top}px)`, 'none'],
            },
            timing('fast'),
        );
    });
}

/** A dialog that is closing is still over it: what is taken out would go where nobody sees it. */
function coveredFor(): number {
    const ends = [...document.querySelectorAll<HTMLElement>('.tg-dialog:not([open])')]
        .flatMap((dialog) => dialog.getAnimations())
        .map(
            ({ effect, currentTime }) =>
                Number(effect?.getComputedTiming().endTime ?? 0) - Number(currentTime ?? 0),
        );
    return Math.min(320, Math.max(0, ...ends));
}

/** How each one that is going gets back to what it was. */
const stays = new WeakMap<HTMLElement, () => void>();

/** It was going, and it stays. */
export function stay(element: HTMLElement): void {
    stays.get(element)?.();
}

/**
 * What is taken out fades, and then the gap that it leaves closes. Once it is out of the
 * page it is as it was: whoever kept it can put it back. It answers `false` when it did not go.
 */
export async function leave(element: HTMLElement): Promise<boolean> {
    if (element.dataset.leaving !== undefined) return false;
    element.dataset.leaving = '';
    element.inert = true;
    // From now on it is not sent, nor stops a form because something is missing in it.
    const controls = [
        ...element.querySelectorAll<HTMLInputElement>(
            ':is(input, select, textarea, button):not(:disabled)',
        ),
    ];
    for (const control of controls) control.disabled = true;
    const { overflow, minHeight } = element.style;
    const moves = [
        element.animate(
            { opacity: 0 },
            {
                ...timing('fast', 'exit'),
                delay: coveredFor(),
                duration: 120,
                fill: 'forwards',
            },
        ),
    ];
    let isStaying = false;
    const wake = () => {
        stays.delete(element);
        for (const move of moves) move.cancel();
        for (const control of controls) control.disabled = false;
        element.style.overflow = overflow;
        element.style.minHeight = minHeight;
        element.inert = false;
        delete element.dataset.leaving;
    };
    stays.set(element, () => {
        isStaying = true;
        wake();
    });
    // It fails when it is stopped.
    await moves[0]?.finished.catch(() => {});
    if (isStaying) return false;
    if (!isCalm()) {
        if (element instanceof HTMLTableRowElement) closeRow(element);
        else {
            element.style.overflow = 'hidden';
            element.style.minHeight = '0';
            const { paddingTop, paddingBottom } = getComputedStyle(element);
            const close = element.animate(
                {
                    height: [`${element.offsetHeight}px`, '0px'],
                    paddingTop: [paddingTop, '0px'],
                    paddingBottom: [paddingBottom, '0px'],
                },
                timing('fast'),
            );
            moves.push(close);
            await close.finished.catch(() => {});
            if (isStaying) return false;
        }
    }
    element.remove();
    wake();
    return true;
}

/** What is added, or comes back, opens its place while it appears: the opposite of `leave`. */
export function enter(element: HTMLElement): void {
    if (isCalm()) return;
    element.animate({ opacity: [0, 1] }, timing('fast'));
    if (element instanceof HTMLTableRowElement) return;
    const { height, marginTop, paddingTop, paddingBottom } = getComputedStyle(element);
    element.animate(
        {
            height: ['0px', height],
            minHeight: ['0px', '0px'],
            marginTop: ['0px', marginTop],
            paddingTop: ['0px', paddingTop],
            paddingBottom: ['0px', paddingBottom],
            overflow: ['clip', 'clip'],
        },
        timing('base'),
    );
}
