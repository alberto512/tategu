/**
 * FileUpload: the files of a native input, one under another.
 *
 * The input has them always, so the form sends them alone. Choosing again adds to
 * what there was, instead of losing it, and what does not fit says which one it is.
 */
import { announce } from './announce';
import { rootsOf, whenAdded } from './face';
import { setFieldError } from './field';
import { refusalOf } from './files';
import { enter, leave } from './leave';
import { isFirst } from './once';

const ROOT = '[data-tg-upload]';
const MB = 1_000_000;

/** What each input had, before the browser changes it for what is chosen now. */
const kept = new WeakMap<HTMLInputElement, File[]>();
/** The file of each row: two may have the same name. */
const fileOf = new WeakMap<Element, File>();

function inputOf(root: Element | null): HTMLInputElement | null {
    return root?.querySelector<HTMLInputElement>('input[type="file"]') ?? null;
}

function isSame(a: File, b: File): boolean {
    return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}

function sizeOf(bytes: number, element: Element): string {
    const lang = element.closest<HTMLElement>('[lang]')?.lang || undefined;
    // 999,6 kB would be written as 1000.
    const isSmall = bytes < MB - 500;
    return new Intl.NumberFormat(lang, {
        style: 'unit',
        unit: isSmall ? 'kilobyte' : 'megabyte',
        maximumFractionDigits: isSmall ? 0 : 1,
    }).format(isSmall ? Math.max(1, Math.round(bytes / 1000)) : bytes / MB);
}

function put(input: HTMLInputElement, files: File[]): void {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    input.files = transfer.files;
    kept.set(input, files);
}

async function takeOut(row: HTMLElement, list: HTMLElement): Promise<void> {
    await leave(row);
    list.hidden = list.childElementCount === 0;
}

function draw(root: HTMLElement): void {
    const input = inputOf(root);
    const list = root.querySelector<HTMLElement>('.tg-files');
    const model = root.querySelector('template')?.content.firstElementChild;
    if (!input || !list || !model) return;
    const files = [...(input.files ?? [])];
    kept.set(input, files);

    // The ones that were there stay as they are, and in the same order.
    const old = [...list.querySelectorAll<HTMLElement>(':scope > :not([data-leaving])')];
    const added: HTMLElement[] = [];
    files.forEach((file, index) => {
        const at = old.findIndex((row) => {
            const known = fileOf.get(row);
            return known !== undefined && isSame(known, file);
        });
        const known = at < 0 ? undefined : old.splice(0, at + 1).at(-1);
        const row = known ?? (model.cloneNode(true) as HTMLElement);
        if (!known) {
            list.append(row);
            added.push(row);
        }
        fileOf.set(row, file);
        const name = row.querySelector<HTMLElement>('[data-name]');
        const size = row.querySelector<HTMLElement>('[data-size]');
        const button = row.querySelector<HTMLElement>('[data-tg-take-out]');
        if (name) name.textContent = file.name;
        if (name) name.title = file.name;
        if (size) size.textContent = sizeOf(file.size, root);
        if (!button) return;
        button.dataset.tgTakeOut = String(index);
        button.dataset.verb ??= button.ariaLabel ?? '';
        button.ariaLabel = `${button.dataset.verb} ${file.name}`;
    });
    if (files.length > 0) list.hidden = false;
    added.forEach(enter);
    for (const row of list.querySelectorAll<HTMLElement>(':scope > :not([data-leaving])')) {
        const file = fileOf.get(row);
        if (!file || !files.some((one) => isSame(one, file)) || old.includes(row))
            void takeOut(row, list);
    }
}

/** Leaves an input of a FileUpload with these files, and no others. */
export function setFiles(input: HTMLInputElement, files: File[]): void {
    put(input, files);
    delete input.dataset.tgKeepError;
    const root = input.closest<HTMLElement>(ROOT);
    if (root) draw(root);
    for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
}

function onChange(root: HTMLElement, input: HTMLInputElement): void {
    const before = input.multiple ? (kept.get(input) ?? []) : [];
    const problems: string[] = [];
    const added = [...(input.files ?? [])].filter((file) => {
        if (before.some((one) => isSame(one, file))) return false;
        const problem = refusalOf(file, input, root);
        if (problem) problems.push(problem);
        return !problem;
    });
    // One that does not fit does not take away the one that there was.
    const isNothing = !input.multiple && added.length === 0;
    put(input, isNothing ? (kept.get(input) ?? []) : [...before, ...added]);
    draw(root);
    const said = problems.join('. ');
    // It stays until something else is chosen: the files that were taken are right.
    if (said) input.dataset.tgKeepError = '';
    else delete input.dataset.tgKeepError;
    // After whoever else listens, that would take it away.
    setTimeout(() => setFieldError(input, said));
    announce(said, input, 'assertive');
}

if (isFirst('uploads')) {
    // The browser may bring them back with the page.
    whenAdded(ROOT, draw);

    document.addEventListener(
        'change',
        (event) => {
            const input = event.target;
            if (!(input instanceof HTMLInputElement)) return;
            const root = input.closest<HTMLElement>(ROOT);
            // Ours, when one was taken out: it is already as it has to be.
            const files = [...(input.files ?? [])];
            const isKnown = kept.get(input)?.every((file, index) => file === files[index]);
            if (root && !(isKnown && kept.get(input)?.length === files.length))
                onChange(root, input);
        },
        true,
    );
    document.addEventListener('click', (event) => {
        const button =
            event.target instanceof Element
                ? event.target.closest<HTMLElement>('[data-tg-take-out]')
                : null;
        const root = button?.closest<HTMLElement>(ROOT);
        const input = inputOf(root ?? null);
        if (!button || !root || !input) return;
        const index = Number(button.dataset.tgTakeOut);
        put(
            input,
            [...(input.files ?? [])].filter((_, at) => at !== index),
        );
        delete input.dataset.tgKeepError;
        draw(root);
        const buttons = root.querySelectorAll<HTMLElement>(
            ':not([data-leaving]) > [data-tg-take-out]',
        );
        (buttons[Math.min(index, buttons.length - 1)] ?? input).focus();
        input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    document.addEventListener('reset', (event) => {
        const form = event.target as HTMLFormElement;
        setTimeout(() => {
            for (const root of rootsOf(form, ROOT)) {
                delete inputOf(root)?.dataset.tgKeepError;
                draw(root);
            }
        });
    });
    // Chromium brings back the files of a page a moment after it.
    window.addEventListener('pageshow', () =>
        setTimeout(() => document.querySelectorAll<HTMLElement>(ROOT).forEach(draw)),
    );

    // Files over the page: every place where they can go says so, and missing it
    // does not take the browser to the file.
    const mark = (event: DragEvent | null) => {
        const over = event?.target instanceof Element ? event.target.closest(ROOT) : null;
        const isReady = Boolean(event);
        for (const root of document.querySelectorAll<HTMLElement>(ROOT)) {
            const isOpen = isReady && !inputOf(root)?.matches(':disabled');
            root.toggleAttribute('data-ready', isOpen);
            root.toggleAttribute('data-over', isOpen && root === over);
        }
    };
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const isPlace = (event: DragEvent) =>
        event.target instanceof HTMLInputElement && event.target.type === 'file';
    // On the window: another place of the page may take them.
    window.addEventListener('dragover', (event) => {
        if (event.defaultPrevented || !hasFiles(event) || !document.querySelector(ROOT)) return;
        mark(event);
        if (isPlace(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
    });
    document.addEventListener('dragleave', (event) => {
        if (!event.relatedTarget) mark(null);
    });
    window.addEventListener('drop', (event) => {
        mark(null);
        if (event.defaultPrevented) return;
        const input = event.target;
        const [first, ...others] = event.dataTransfer?.files ?? [];
        // Several where only one goes: the browser would take none, and say nothing.
        if (isPlace(event) && first && others.length > 0) {
            const one = input as HTMLInputElement;
            const root = one.closest<HTMLElement>(ROOT);
            if (root && !one.multiple && !one.disabled) {
                event.preventDefault();
                const transfer = new DataTransfer();
                transfer.items.add(first);
                one.files = transfer.files;
                one.dispatchEvent(new Event('change', { bubbles: true }));
                return;
            }
        }
        if (hasFiles(event) && document.querySelector(ROOT) && !isPlace(event))
            event.preventDefault();
    });
}
