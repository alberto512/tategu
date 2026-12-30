/**
 * Tables: the rows ordered in the page, and a table wider than its place that can
 * be moved with the keyboard.
 */
import { whenAdded } from './face';
import { plainDigits, readNumber } from './number';
import { isFirst } from './once';

export interface SortDetail {
    /** From 0. */
    column: number;
    direction: 'up' | 'down';
}

const SCROLL = '[data-tg-table] > .tg-table-scroll';

/** "1.200,50 €" is a number too. */
function numberIn(row: HTMLTableRowElement, column: number): number | null {
    const { value } = row.cells[column]?.dataset ?? {};
    if (value) return Number.isFinite(Number(value)) ? Number(value) : null;
    const text = plainDigits(textIn(row, column)).replace(/[^\d.,٫٬'’−-]|[.,](?!\d)/g, '');
    return readNumber(text, document.documentElement.lang);
}

function textIn(row: HTMLTableRowElement, column: number): string {
    const cell = row.cells[column];
    return cell?.dataset.value ?? cell?.textContent?.trim() ?? '';
}

function sortBy(button: HTMLElement): void {
    const head = button.closest('th');
    const table = button.closest('table');
    if (!head || !table) return;
    const column = head.cellIndex;
    const direction = head.getAttribute('aria-sort') === 'ascending' ? 'down' : 'up';
    for (const other of table.querySelectorAll('th[aria-sort]')) other.removeAttribute('aria-sort');
    head.setAttribute('aria-sort', direction === 'up' ? 'ascending' : 'descending');

    const compare = new Intl.Collator(document.documentElement.lang || undefined, {
        numeric: true,
        sensitivity: 'base',
    }).compare;
    const isNumber = button.dataset.tgSort === 'number';
    const sign = direction === 'up' ? 1 : -1;
    // Each TableGroup by itself, under its title.
    for (const body of table.tBodies) {
        const rows = [...body.rows]
            .filter((row) => !row.querySelector(':scope > [scope="rowgroup"]'))
            .map((row) => ({
                row,
                value: isNumber ? numberIn(row, column) : textIn(row, column) || null,
            }));
        rows.sort((a, b) => {
            // What has no value is always at the end.
            if (a.value === null || b.value === null)
                return Number(a.value === null) - Number(b.value === null);
            return (
                sign *
                (isNumber
                    ? Number(a.value) - Number(b.value)
                    : compare(String(a.value), String(b.value)))
            );
        });
        body.append(...rows.map(({ row }) => row));
    }
    table.dispatchEvent(
        new CustomEvent<SortDetail>('tg-sort', { bubbles: true, detail: { column, direction } }),
    );
}

if (isFirst('tables')) {
    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element ? event.target.closest('[data-tg-sort]') : null;
        if (button instanceof HTMLElement) sortBy(button);
    });

    // One that has to be moved can be reached: only then is it a stop of the keyboard.
    const sizes = new ResizeObserver((entries) => {
        for (const { target } of entries) {
            if (!(target instanceof HTMLElement)) continue;
            const isWhole = target.scrollWidth <= target.clientWidth;
            target.toggleAttribute('data-whole', isWhole);
            if (isWhole) target.removeAttribute('tabindex');
            else target.tabIndex = 0;
        }
    });
    // Its head has reached the top of the window, or of what moves, and the rows go under it.
    const watched = new WeakMap<Element, IntersectionObserver>();
    const headsOf = (root: Element) => {
        const heads =
            watched.get(root) ??
            new IntersectionObserver(
                (entries) => {
                    for (const { target, isIntersecting } of entries)
                        target
                            .closest('.tg-table-scroll')
                            ?.toggleAttribute('data-stuck', isIntersecting);
                },
                {
                    root: root === document.documentElement ? null : root,
                    // Only its upper edge, and a little more: a table may start at half a pixel.
                    rootMargin: '1px 0px -99.5% 0px',
                },
            );
        watched.set(root, heads);
        return heads;
    };
    const rootOf = (from: Element) => {
        let up = from.parentElement;
        while (up && !/auto|scroll/.test(getComputedStyle(up).overflowY)) up = up.parentElement;
        return up && up !== document.body ? up : document.documentElement;
    };
    whenAdded(SCROLL, (scroll) => {
        sizes.observe(scroll);
        const head = scroll.querySelector('thead');
        if (head) headsOf(rootOf(scroll)).observe(head);
    });
}
