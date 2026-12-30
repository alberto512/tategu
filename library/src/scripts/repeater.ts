/** Repeater: adds a line, takes one out, and puts them in order with its handle. */
import { whenAdded } from './face';
import { listenHandles } from './handle';
import { enter, leave, stay } from './leave';
import { isFirst } from './once';
import type { Ordering } from './order';

export interface RemoveDetail {
    /** Puts it back where it was. */
    restore: () => void;
}

const ROOT = '[data-tg-repeater]';
const LINE = '.tg-repeater-line';
const FIRST =
    'input:not([type="hidden"], [hidden], :disabled), select:not([hidden], :disabled), textarea';
/** The lines that it had when it was drawn or saved, for a form that starts again. */
const saved = new WeakMap<HTMLElement, Element[]>();

/** The ones that were taken out: what was sent may still have them. */
const out = new WeakMap<HTMLElement, Set<HTMLElement>>();

const linesOf = (root: Element) => root.querySelector<HTMLElement>('[data-tg-lines]');
const all = (root: Element) =>
    [...(linesOf(root)?.children ?? [])].filter(
        (line) => (line as HTMLElement).dataset.leaving === undefined,
    ) as HTMLElement[];

/** The handle and the cross: without this script they would do nothing, so it adds them. */
function dress(root: HTMLElement, line: HTMLElement): void {
    if (line.querySelector(':scope > [data-tg-remove]')) return;
    const tools = root.querySelector<HTMLTemplateElement>('template[data-tg-tools]');
    if (!tools) return;
    const made = tools.content.cloneNode(true) as DocumentFragment;
    const [move, remove] = ['move', 'remove'].map((one) => made.querySelector(`[data-tg-${one}]`));
    if (move) line.prepend(move);
    if (remove) line.append(remove);
}

function sync(root: HTMLElement): void {
    const lines = all(root);
    const { min = '0', max } = root.dataset;
    const add = root.querySelector<HTMLElement>('[data-tg-add]');
    if (add) add.hidden = Boolean(max) && lines.length >= Number(max);
    if (add) delete add.dataset.waits;
    lines.forEach((line, index) => {
        dress(root, line);
        // Its fields are called the same in each line.
        const fields = line.querySelector(':scope > .tg-repeater-fields');
        if (fields) fields.ariaLabel = `${root.ariaLabel}: ${index + 1}`;
        // Not `disabled`: the focus would be lost when the last one that can go has gone.
        const remove = line.querySelector<HTMLElement>(':scope > [data-tg-remove]');
        if (remove) remove.ariaDisabled = lines.length <= Number(min) ? 'true' : null;
        // Which one it is, for who hears only the button.
        for (const button of line.querySelectorAll<HTMLElement>(':scope > button')) {
            button.dataset.name ??= button.ariaLabel ?? '';
            button.ariaLabel = `${button.dataset.name}: ${index + 1}`;
        }
    });
    const old = saved.get(root) ?? [];
    root.toggleAttribute(
        'data-tg-changed',
        old.length !== lines.length || old.some((line, index) => line !== lines[index]),
    );
}

function tell(root: HTMLElement): void {
    sync(root);
    for (const type of ['input', 'change'])
        linesOf(root)?.dispatchEvent(new Event(type, { bubbles: true }));
}

/** Everything in it, also in the templates that it has. */
const inside = (node: ParentNode): Element[] =>
    [...node.querySelectorAll('*')].flatMap((one) =>
        one instanceof HTMLTemplateElement ? [one, ...inside(one.content)] : [one],
    );

/** `lines[new].text` becomes `lines[7].text`, in every attribute that says it. An `id` such as
 * `more-new` becomes `more-7`, and so does what names it. */
function name(node: ParentNode, key: string): void {
    const elements = inside(node);
    const ids = new Map<string, string>();
    for (const { id } of elements) {
        const made = id.replace(/(?<![\p{L}\d])new(?![\p{L}\d])/gu, key);
        if (made !== id) ids.set(id, made).set(`#${id}`, `#${made}`);
    }
    for (const element of elements)
        for (const { name: attribute, value } of [...element.attributes]) {
            const made =
                attribute === 'class' || attribute === 'value'
                    ? value
                    : value
                          .split(' ')
                          .map((one) => ids.get(one) ?? one)
                          .join(' ');
            const named = made.replaceAll('[new]', `[${key}]`);
            if (named !== value) element.setAttribute(attribute, named);
        }
}

function add(root: HTMLElement): void {
    const template = root.querySelector<HTMLTemplateElement>('template[data-tg-line]');
    const lines = linesOf(root);
    if (!template || !lines) return;
    const key = Number(root.dataset.next);
    root.dataset.next = String(key + 1);
    const made = document.importNode(template.content, true);
    name(made, String(key));
    const line = made.querySelector<HTMLElement>(LINE);
    if (!line) return;
    lines.append(line);
    tell(root);
    line.querySelector<HTMLElement>(FIRST)?.focus();
    enter(line);
}

async function remove(root: HTMLElement, line: HTMLElement): Promise<void> {
    const lines = all(root);
    if (lines.length <= Number(root.dataset.min)) return;
    const at = lines.indexOf(line);
    const next = lines[at + 1] ?? lines[at - 1];
    (
        next?.querySelector<HTMLElement>(':scope > [data-tg-remove]') ??
        root.querySelector<HTMLElement>('[data-tg-add]')
    )?.focus({ preventScroll: true });
    const gone = leave(line);
    const restore = () => {
        const now = all(root);
        // Another one was added in its place.
        if (now.length >= Number(root.dataset.max ?? Number.POSITIVE_INFINITY)) return;
        out.get(root)?.delete(line);
        const next = lines.slice(at + 1).find((one) => now.includes(one)) ?? null;
        linesOf(root)?.insertBefore(line, next);
        tell(root);
        line.querySelector<HTMLElement>(FIRST)?.focus();
        enter(line);
    };
    // Discarded meanwhile.
    if (!(await gone)) return;
    out.set(root, (out.get(root) ?? new Set()).add(line));
    tell(root);
    root.dispatchEvent(
        new CustomEvent<RemoveDetail>('tg-remove', { bubbles: true, detail: { restore } }),
    );
}

/** The lines that were sent, in their order: the ones of now may be others. */
function sentOf(root: HTMLElement, sent: FormData): HTMLElement[] {
    const keys = [...sent.keys()];
    const namesOf = (line: HTMLElement) =>
        [...line.querySelectorAll<HTMLInputElement>('[name]')].map((one) => one.name);
    const placeOf = (line: HTMLElement) => {
        const names = namesOf(line);
        return keys.findIndex((key) => names.includes(key));
    };
    const gone = [...(out.get(root) ?? [])].filter((line) => placeOf(line) >= 0);
    return (
        [...all(root), ...gone]
            // One without names is never sent: it is as it is seen.
            .filter((line) => placeOf(line) >= 0 || namesOf(line).length === 0)
            .sort((a, b) => placeOf(a) - placeOf(b))
    );
}

const orderOf = (root: HTMLElement): Ordering => ({
    root,
    lists: [linesOf(root)].filter((one) => one !== null),
    itemsOf: () => all(root),
    onDrop: () => tell(root),
});

if (isFirst('repeaters')) {
    whenAdded(ROOT, (root) => {
        saved.set(root, all(root));
        sync(root);
    });
    document.addEventListener('click', ({ target }) => {
        const button = target instanceof Element ? target.closest('button') : null;
        const root = button?.closest<HTMLElement>(ROOT);
        if (!root) return;
        if (button?.matches('[data-tg-add]')) add(root);
        const line = button?.matches('[data-tg-remove]') && button.closest<HTMLElement>(LINE);
        if (line) void remove(root, line);
    });
    listenHandles((handle) => {
        const root = handle.closest<HTMLElement>(ROOT);
        const line = handle.closest<HTMLElement>(LINE);
        return root && line ? { item: line, ordering: orderOf(root) } : null;
    });
    // Before SaveBar, that asks if something is left.
    document.addEventListener(
        'tg-saved',
        (event) => {
            const { target, detail } = event as CustomEvent<FormData | undefined>;
            for (const root of (target as Element).querySelectorAll<HTMLElement>(ROOT)) {
                saved.set(root, detail ? sentOf(root, detail) : all(root));
                sync(root);
            }
        },
        true,
    );
    document.addEventListener(
        'reset',
        ({ target }) => {
            for (const root of (target as Element).querySelectorAll<HTMLElement>(ROOT)) {
                const lines = (saved.get(root) ?? []) as HTMLElement[];
                lines.forEach(stay);
                linesOf(root)?.replaceChildren(...lines);
                sync(root);
            }
        },
        true,
    );
}
