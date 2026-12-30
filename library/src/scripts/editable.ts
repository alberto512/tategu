import { isComposing } from './composing';
import { isFirst } from './once';

/** EditableText: Enter saves, Escape leaves it as it was, and it is never empty by mistake. */
const inputOf = (target: EventTarget | null) =>
    target instanceof HTMLInputElement && target.matches('[data-tg-editable]') ? target : null;

if (isFirst('editables')) {
    // What it was before it was written in is what Escape, or a save that fails, puts back.
    // Not when it is entered: Enter may have saved it, and the focus stays.
    const written = new WeakSet<HTMLInputElement>();
    document.addEventListener('beforeinput', ({ target }) => {
        const input = inputOf(target);
        if (!input || written.has(input)) return;
        written.add(input);
        input.defaultValue = input.value;
    });
    document.addEventListener(
        'keydown',
        (event) => {
            const input = inputOf(event.target);
            if (!input || isComposing(event)) return;
            // In a form Enter sends it. Alone it only saves it, and the focus stays: who has only the
            // keyboard would start again from the top. A phone hides its keyboard.
            if (event.key === 'Enter' && !input.form && matchMedia('(pointer: coarse)').matches)
                input.blur();
            // With nothing written, Escape is for what it is inside of, such as a Panel.
            if (event.key !== 'Escape' || !written.has(input)) return;
            event.preventDefault();
            event.stopPropagation();
            input.value = input.defaultValue;
            written.delete(input);
            input.select();
        },
        true,
    );
    // Before anybody saves it.
    document.addEventListener(
        'change',
        (event) => {
            const input = inputOf(event.target);
            if (!input) return;
            // What wrote it said nothing before.
            const isKnown = written.delete(input);
            input.value = input.value.trim();
            if (input.required && !input.value) input.value = input.defaultValue;
            if (isKnown && input.value === input.defaultValue) event.stopImmediatePropagation();
        },
        true,
    );
}
