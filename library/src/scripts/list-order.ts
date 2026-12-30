/** List with `moveLabel`: its rows are put in order with a handle. */
import { whenAdded } from './face';
import { listenHandles } from './handle';
import { isFirst } from './once';
import { type MoveDetail, type Ordering, tellMove } from './order';

export type { MoveDetail };

const ROOT = '[data-tg-order]';

const rowsOf = (list: HTMLElement) => [
    ...list.querySelectorAll<HTMLElement>(':scope > .tg-row:not([data-leaving])'),
];

const orderOf = (root: HTMLElement): Ordering => {
    const ordering: Ordering = {
        root,
        lists: [root],
        itemsOf: rowsOf,
        onDrop: (item, from) => tellMove(item, from, ordering),
    };
    return ordering;
};

/** Found once for each list: it is after its rows, and with a thousand each one would go over all. */
const models = new WeakMap<HTMLElement, HTMLTemplateElement>();

function modelOf(list: HTMLElement): HTMLTemplateElement | null {
    const known = models.get(list);
    if (known?.parentElement === list) return known;
    const model = list.querySelector<HTMLTemplateElement>(':scope > template[data-tg-handle]');
    if (model) models.set(list, model);
    return model;
}

/** Without this script the handles would do nothing, so it adds them. */
function dress(row: HTMLElement): void {
    const list = row.closest<HTMLElement>(ROOT);
    const model = list && modelOf(list);
    if (!model || row.parentElement !== list || row.querySelector('[data-tg-move]')) return;
    row.append(model.content.cloneNode(true));
    const handle = row.querySelector<HTMLElement>('[data-tg-move]');
    const name = row.querySelector('.tg-row-title')?.textContent?.trim();
    if (handle && name) handle.ariaLabel = `${handle.ariaLabel}: ${name}`;
}

if (isFirst('listOrders')) {
    whenAdded(`${ROOT} > .tg-row`, dress);
    listenHandles((handle) => {
        const row = handle.closest<HTMLElement>('.tg-row');
        const root = row?.closest<HTMLElement>(ROOT);
        return root && row ? { item: row, ordering: orderOf(root) } : null;
    });
}
