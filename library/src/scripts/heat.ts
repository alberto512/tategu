/** Heatmap: with a finger or with the arrows, the figure of a cell is written under it. */
import './tooltip';
import { isFirst } from './once';

const ROOT = '[data-tg-heat]';
const MOVES: Record<string, [across: number, down: number]> = {
    ArrowRight: [1, 0],
    ArrowLeft: [-1, 0],
    ArrowDown: [0, 1],
    ArrowUp: [0, -1],
    Home: [Number.NEGATIVE_INFINITY, 0],
    End: [Number.POSITIVE_INFINITY, 0],
};

const cellOf = (row: Element | undefined, at: number) =>
    row?.querySelectorAll<HTMLElement>('.tg-heat-cell')[at];
const clamp = (value: number, last: number) => Math.min(last, Math.max(0, value));

function show(root: Element, cell?: HTMLElement | null): void {
    const now = root.querySelector('[data-tg-heat-now]');
    root.querySelector('[data-now]')?.removeAttribute('data-now');
    cell?.setAttribute('data-now', '');
    const place = cell?.closest('tr');
    const at = cell ? [...(place?.querySelectorAll('.tg-heat-cell') ?? [])].indexOf(cell) : -1;
    const names = root.querySelectorAll('.tg-heat-column');
    // Without a figure it still says where it is.
    const text =
        cell?.dataset.tgTooltip ??
        [place?.querySelector('th')?.textContent, names[at]?.textContent]
            .filter(Boolean)
            .join(', ');
    if (now) now.textContent = cell ? text : '';
}

if (isFirst('heats')) {
    document.addEventListener('click', ({ target }) => {
        const cell =
            target instanceof Element ? target.closest<HTMLElement>('.tg-heat-cell') : null;
        const root = target instanceof Element ? target.closest(ROOT) : null;
        for (const other of document.querySelectorAll(ROOT)) if (other !== root) show(other);
        if (root) show(root, cell?.closest('table') ? cell : null);
    });
    document.addEventListener('keydown', (event) => {
        const table = event.target;
        const root = table instanceof HTMLTableElement ? table.closest(ROOT) : null;
        const move = MOVES[event.key];
        if (!root || !move || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        const rows = [...root.querySelectorAll('tbody > tr')];
        const now = root.querySelector('[data-now]');
        const row = rows.findIndex((one) => now && one.contains(now));
        const cells = [...(rows[Math.max(row, 0)]?.querySelectorAll('.tg-heat-cell') ?? [])];
        // The first key goes to the first one.
        const at = now ? cells.indexOf(now) : 0;
        const [side, down] = now ? move : [0, 0];
        const across = getComputedStyle(table as Element).direction === 'rtl' ? -side : side;
        show(
            root,
            cellOf(
                rows[clamp(Math.max(row, 0) + down, rows.length - 1)],
                clamp(at + across, cells.length - 1),
            ),
        );
    });
    document.addEventListener('focusout', ({ target }) => {
        const root = target instanceof HTMLTableElement ? target.closest(ROOT) : null;
        if (root) show(root);
    });
}
