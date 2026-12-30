/** The controls of a form, also when one of them is called `elements`. */
export function elementsOf(form: HTMLFormElement): Element[] {
    const read = Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'elements')?.get;
    return [...(read?.call(form) ?? [])];
}

/** The files that were sent already. */
export const sentFiles = new WeakMap<Element, string>();
export const nameFiles = (files: Iterable<File | string>) =>
    [...files]
        .flatMap((file) =>
            // An empty control sends a file without a name.
            file instanceof File && file.name
                ? `${file.name}/${file.size}/${file.lastModified}`
                : [],
        )
        .join('|');

/** A password, also while it is seen. It is never written in the page, where others can read it. */
export const isPassword = (control: Element) =>
    control instanceof HTMLInputElement &&
    (control.type === 'password' ||
        Boolean(control.closest('.tg-field')?.querySelector('[data-tg-password]')));
/** The ones that were sent already. */
export const sentPasswords = new WeakMap<Element, string>();

function isDifferent(control: Element): boolean {
    if (control instanceof HTMLSelectElement) {
        const { options } = control;
        // With nothing marked in the HTML, the browser starts with the first one.
        const hasDefault = [...options].some((option) => option.defaultSelected);
        return hasDefault || control.multiple
            ? [...options].some((option) => option.selected !== option.defaultSelected)
            : control.selectedIndex > 0;
    }
    if (control instanceof HTMLTextAreaElement) return control.value !== control.defaultValue;
    if (!(control instanceof HTMLInputElement)) return false;
    if (control.type === 'checkbox' || control.type === 'radio')
        return control.checked !== control.defaultChecked;
    if (control.type === 'file') {
        const files = nameFiles(control.files ?? []);
        return files !== '' && files !== sentFiles.get(control);
    }
    if (isPassword(control))
        return control.value !== '' && control.value !== sentPasswords.get(control);
    return control.type !== 'hidden' && control.value !== control.defaultValue;
}

/** If something in the form is different from what it had when it was drawn or saved. */
export function isChanged(form: HTMLFormElement): boolean {
    // A line of a Repeater that was added, taken out or moved.
    if (form.querySelector('[data-tg-changed]')) return true;
    return elementsOf(form).some(
        (control) => !control.matches(':disabled') && isDifferent(control),
    );
}

/**
 * The lines of a Repeater, from what the form has sent and in the order that is seen. For names
 * like `lines[3].text` each one is `{ text }`, and for `lines[3]` alone it is `{ value }`. An
 * unticked Checkbox is not sent, so it is not there either. It works in the server.
 */
export function readLines(data: FormData, name: string): Record<string, string | undefined>[] {
    const lines = new Map<string, [string, string][]>();
    for (const [full, value] of data) {
        const at = full.indexOf(']');
        if (typeof value !== 'string' || !full.startsWith(`${name}[`) || at < 0) continue;
        const key = full.slice(name.length + 1, at);
        const line = lines.get(key) ?? [];
        line.push([full.slice(at + 2) || 'value', value]);
        lines.set(key, line);
    }
    return [...lines.values()].map((line) => Object.fromEntries(line));
}

type One = string | number | boolean | null | undefined;
/** What a Combobox that asks a server does not have yet needs its label too. */
type Named = { value: string; label: string };
export type FormValues = Record<string, One | Named | (One | Named)[]>;

const isNamed = (one: One | Named): one is Named => typeof one === 'object' && one !== null;
const textOf = (one: One | Named) => String((isNamed(one) ? one.value : one) ?? '');

function setDefault(control: Element, wanted: (One | Named)[]): void {
    const texts = wanted.map(textOf);
    if (control instanceof HTMLSelectElement) {
        const known = new Set([...control.options].map(({ value }) => value));
        for (const one of wanted)
            if (isNamed(one) && !known.has(one.value))
                control.add(new Option(one.label, one.value));
        for (const option of control.options) option.defaultSelected = texts.includes(option.value);
    } else if (control instanceof HTMLTextAreaElement) control.defaultValue = texts[0] ?? '';
    else if (control instanceof HTMLInputElement && control.type !== 'file') {
        if (control.type === 'checkbox' || control.type === 'radio')
            control.defaultChecked = wanted.includes(true) || texts.includes(control.value);
        else control.defaultValue = texts[0] ?? '';
    }
}

/**
 * Puts in a form the values of what is going to be edited, by their names. Whatever is not
 * said is left empty, unless it is hidden, its errors go away, and nothing is left to save.
 */
export function fillForm(form: HTMLFormElement, values: FormValues): void {
    for (const control of elementsOf(form)) {
        const { name } = control as HTMLInputElement;
        const value = name ? values[name] : undefined;
        // What the project put there, such as a token.
        if (value === undefined && (control as HTMLInputElement).type === 'hidden') continue;
        if (name) setDefault(control, Array.isArray(value) ? value : [value]);
    }
    // It goes to what it has now by default, and every component follows it.
    HTMLFormElement.prototype.reset.call(form);
}
