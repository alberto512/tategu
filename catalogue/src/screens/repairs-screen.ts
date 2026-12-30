/** What the sample screen does. It is invented: nothing leaves the page. */
import { setButtonState } from 'tategu/scripts/button.ts';
import { copyText } from 'tategu/scripts/copy.ts';
import { closeDialog, isChanged, markSaved } from 'tategu/scripts/dialog.ts';
import { fillForm } from 'tategu/scripts/form.ts';
import { removeRow, showRow } from 'tategu/scripts/list.ts';
import type { MenuSelectDetail } from 'tategu/scripts/menu.ts';
import { toast } from 'tategu/scripts/toast.ts';
import { type Repair, showDate } from './repairs';

const SAVING_MS = 900;
const SAVED_MS = 1600;
/** In the invented workshop it is always the same day. */
const TODAY = '2026-12-22';

function find<T extends Element>(selector: string, from: ParentNode = document): T {
    const element = from.querySelector<T>(selector);
    if (!element) throw new Error(`${selector} is not on the page`);
    return element;
}

const panel = find<HTMLDialogElement>('#repair');
const form = find<HTMLFormElement>('#repair-form');
/** It may arrive after the page. */
const listOf = () => document.querySelector<HTMLElement>('[data-list]');
const save = find<HTMLElement>('[data-save]');
const more = find<HTMLElement>('[popovertarget="repair-more"]');
const discard = find<HTMLElement>('[data-discard]');

/** What was typed and not saved stays with its row until it is saved or cancelled. */
const drafts = new Map<HTMLElement | null, Partial<Repair>>();
let current: HTMLElement | null = null;
let last = 2050;

const read = (row: HTMLElement): Repair => JSON.parse(row.dataset.row ?? '{}');
const typed = () => Object.fromEntries(new FormData(form)) as Partial<Repair>;
/** Its shape, for the new ones: there may be none left. */
let blank: HTMLElement | undefined;
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-row]')];

function write(row: HTMLElement, repair: Repair): void {
    row.dataset.row = JSON.stringify(repair);
    for (const cell of row.querySelectorAll<HTMLElement>('[data-cell]')) {
        const key = cell.dataset.cell as keyof Repair;
        cell.textContent = key === 'due' ? showDate(repair.due) : String(repair[key]);
    }
    find<HTMLElement>('[data-due]', row).toggleAttribute('data-late', repair.due < TODAY);
}

let saying = 0;
function count(): void {
    const visible = rows().filter((row) => !row.hidden).length;
    find('[data-count]').textContent = listOf() ? String(visible) : '';
    // Those of the menu are all of them, whatever is searched.
    for (const one of document.querySelectorAll('a[href*="/repairs"] [data-tg-count]'))
        if (listOf()) one.textContent = String(rows().length);
    find<HTMLElement>('[data-empty]').hidden = !listOf() || visible > 0;
    // Aloud too, when the person stops writing.
    clearTimeout(saying);
    if (!listOf() || visible === rows().length) return;
    saying = window.setTimeout(() => {
        find('[data-said]').textContent = visible === 1 ? '1 repair' : `${visible} repairs`;
    }, 600);
}

function showDrafts(): void {
    for (const row of rows()) find<HTMLElement>('[data-draft]', row).hidden = !drafts.has(row);
}

function keepDraft(): void {
    if (!isChanged(form)) return;
    drafts.set(current, typed());
    showDrafts();
}

function mark(row: HTMLElement | null): void {
    current = row;
    for (const other of rows())
        find('button', other).setAttribute('aria-pressed', String(panel.open && other === row));
}

/** What is not saved is said where it can be saved, or taken back. */
function tellDraft(): void {
    discard.hidden = !isChanged(form);
    name(current ? read(current) : undefined);
}

function name(repair?: Repair): void {
    find('.tg-dialog-title', panel).textContent = repair?.piece ?? 'New repair';
    const what = repair ? `Repair ${repair.id}` : 'It gets a number when it is saved';
    find('.tg-dialog-detail', panel).textContent = isChanged(form)
        ? `${repair ? what : 'New'}, not saved`
        : what;
}

function show(row: HTMLElement | null): void {
    const repair = row ? read(row) : undefined;
    const draft = drafts.get(row);

    fillForm(form, { ...repair });
    for (const [name, written] of Object.entries(draft ?? {}))
        find<HTMLInputElement>(`[name="${name}"]`, form).value = String(written);
    setButtonState(save, 'idle');
    more.hidden = !row;
    current = row;
    tellDraft();
}

function add(repair: Repair, after: HTMLElement | null): HTMLElement {
    const row = blank?.cloneNode(true) as HTMLElement;
    row.hidden = false;
    write(row, repair);
    if (after) after.after(row);
    else listOf()?.append(row);
    count();
    return row;
}

function leave(element: HTMLElement): void {
    delete element.dataset.row;
    count();
    void removeRow(element);
}

function remove(row: HTMLElement): void {
    const repair = read(row);
    keepDraft();
    const draft = drafts.get(row);
    const after = row.nextElementSibling;
    const near = rows().find((other) => other === after) ?? rows().at(-2);
    markSaved(form);
    drafts.delete(row);
    closeDialog(panel);
    // It goes with its row: whoever uses the keyboard goes on in the message.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    leave(row);
    toast({
        text: `${repair.piece} deleted`,
        returnTo: near?.querySelector('button'),
        action: {
            label: 'Undo',
            run: () => {
                // It may still be going.
                row.remove();
                const back = add(repair, null);
                if (after?.isConnected) after.before(back);
                showRow(back);
                // With what was typed and not saved.
                if (draft) drafts.set(back, draft);
                showDrafts();
                find<HTMLElement>('button', back).focus();
            },
        },
    });
}

// Before the panel opens: `command` comes after the click.
document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const row = target?.closest('button')?.closest<HTMLElement>('[data-row]') ?? null;
    if (!row && !target?.closest('[data-new]')) return;
    keepDraft();
    show(row);
    requestAnimationFrame(() => {
        mark(row);
        // A new one starts by being written.
        if (!row) find<HTMLElement>('[name="piece"]', form).focus();
    });
});

panel.addEventListener('close', () => {
    keepDraft();
    mark(null);
});

form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.checkValidity()) return;
    // Now, and not when it is saved: by then the panel may show another one.
    const row = current;
    const values = typed();
    drafts.set(row, values);
    setButtonState(save, 'busy');

    setTimeout(() => {
        const repair = row
            ? { ...read(row), ...values }
            : ({ id: String(++last), job: 'New', ...values } as Repair);
        const saved = row ?? add(repair, null);
        write(saved, repair);
        arrange();
        // What was typed while it was being saved is not saved yet.
        const isSame = JSON.stringify(drafts.get(row)) === JSON.stringify(values);
        if (isSame) drafts.delete(row);
        if (current === row && isSame) markSaved(form);
        showDrafts();
        if (current !== row || !panel.open) return;
        mark(saved);
        more.hidden = false;
        tellDraft();
        setButtonState(save, 'done');
        setTimeout(() => {
            if (current === saved) setButtonState(save, 'idle');
        }, SAVED_MS);
    }, SAVING_MS);
});

/** The order and the search that were chosen, also for what has just been saved. */
function arrange(): void {
    order(listOf()?.dataset.order ?? 'due');
    search();
}

find('#q').addEventListener('input', search);

form.addEventListener('input', tellDraft);
form.addEventListener('change', tellDraft);
discard.addEventListener('click', () => {
    drafts.delete(current);
    show(current);
    showDrafts();
    panel.focus();
});

function search(): void {
    const words = find<HTMLInputElement>('#q').value.trim().toLowerCase();
    for (const row of rows()) {
        const { piece, job, customer } = read(row);
        row.hidden = !`${piece} ${job} ${customer}`.toLowerCase().includes(words);
    }
    count();
}

function order(value: string): void {
    listOf()?.append(
        ...rows().sort((a, b) =>
            value === 'price'
                ? Number(read(b).price) - Number(read(a).price)
                : String(read(a)[value as keyof Repair]).localeCompare(
                      String(read(b)[value as keyof Repair]),
                  ),
        ),
    );
}

document.addEventListener('tg-select', (event) => {
    const item = event.target as HTMLElement;
    const { value } = (event as CustomEvent<MenuSelectDetail>).detail;

    if (item.closest('#order')) {
        const list = listOf();
        if (list) list.dataset.order = value;
        order(value);
    } else if (current && value === 'delete') remove(current);
    else if (current && value === 'copy') {
        const { id } = read(current);
        void copyText(id, panel).then((isDone) =>
            toast(
                isDone
                    ? { text: `Number ${id} copied`, tone: 'ok' }
                    : { text: 'The browser did not let it copy', detail: `The number is ${id}.` },
            ),
        );
    } else if (current && value === 'duplicate') {
        const repair = read(current);
        const row = add({ ...repair, id: String(++last) }, current);
        keepDraft();
        show(row);
        mark(row);
        toast({ text: `This is the copy, number ${last}`, tone: 'ok' });
    }
});

/** The rows are there: now, or when they arrive. */
function start(): boolean {
    const [first] = rows();
    if (!first) return false;
    blank = first.cloneNode(true) as HTMLElement;
    find<HTMLButtonElement>('[data-new]').disabled = false;
    count();
    return true;
}
if (!start())
    new MutationObserver((_changes, observer) => {
        if (start()) observer.disconnect();
    }).observe(document.body, { childList: true, subtree: true });
