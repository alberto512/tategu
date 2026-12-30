import { enter, leave } from './leave';

/** Takes a row out of its List, or of the body of a Table. The focus goes to the next one, or to the last, or to the list when it is empty. It answers with what puts it back in its place, to undo it. */
export async function removeRow(row: HTMLElement): Promise<() => void> {
    const { parentElement: list } = row;
    const all = [...(list?.children ?? [])];
    const after = all.slice(all.indexOf(row) + 1);
    if (row.contains(document.activeElement)) {
        const at = all.indexOf(row);
        const next = [...all.slice(at + 1), ...all.slice(0, at).reverse()].find(
            (one) => !one.matches('[data-leaving], script'),
        );
        const place = next?.querySelector<HTMLElement>('.tg-press, a, button') ?? row.parentElement;
        if (place === row.parentElement) row.parentElement?.setAttribute('tabindex', '-1');
        place?.focus({ preventScroll: true });
    }
    await leave(row);
    return () => {
        // Before the first of the next ones that is still there: they may have gone too.
        list?.insertBefore(row, after.find((one) => one.parentElement === list) ?? null);
        showRow(row);
    };
}

/** Opens the place of a row that has just been added, or put back. */
export function showRow(row: HTMLElement): void {
    enter(row);
}
