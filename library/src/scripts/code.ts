/** CodeField: which box is next, what is pasted with spaces, and when it is complete. */
import { whenAdded } from './face';
import { plainDigits } from './number';
import { isFirst } from './once';

const ROOT = '[data-tg-code]';

const inputOf = (target: EventTarget | null) =>
    target instanceof HTMLInputElement && target.closest(ROOT) ? target : null;

function clean(input: HTMLInputElement, text: string): string {
    // The figures of another keyboard, Arabic or Asian, are figures too.
    const plain = plainDigits(text.normalize('NFKC'));
    return input.hasAttribute('data-letters')
        ? plain.replace(/[^a-z0-9]/gi, '').toUpperCase()
        : plain.replace(/\D/g, '');
}

function mark(input: HTMLInputElement): void {
    const [from, to] = [input.selectionStart ?? 0, input.selectionEnd ?? 0];
    const at = Math.min(from, input.maxLength - 1);
    input
        .closest(ROOT)
        ?.querySelectorAll('.tg-code-cell')
        .forEach((cell, index) => {
            cell.toggleAttribute('data-full', index < input.value.length);
            cell.toggleAttribute('data-active', index === at);
            // One alone has its ring.
            cell.toggleAttribute('data-chosen', to - from > 1 && index >= from && index < to);
        });
}

/** On a box that is full, its figure is chosen: what is written takes its place. */
function choose(input: HTMLInputElement, at: number): void {
    if (at < 0 || at > input.value.length || at >= input.maxLength) return;
    input.setSelectionRange(at, Math.min(at + 1, input.value.length));
    mark(input);
}

if (isFirst('codes')) {
    whenAdded(`${ROOT} input`, (one) => {
        const input = one as HTMLInputElement;
        if (input === document.activeElement && input.value) input.select();
        mark(input);
    });
    const markAll = () => {
        for (const input of document.querySelectorAll<HTMLInputElement>(`${ROOT} input`))
            mark(input);
    };
    document.addEventListener('reset', () => setTimeout(markAll));
    window.addEventListener('pageshow', () => setTimeout(markAll));

    // Before the browser cuts it: "123 456" has seven letters.
    document.addEventListener('paste', (event) => {
        const input = inputOf(event.target);
        const text = input && clean(input, event.clipboardData?.getData('text') ?? '');
        if (!input || !text || input.readOnly) return;
        event.preventDefault();
        // All the code takes the place of what there was.
        const isWhole = text.length >= input.maxLength;
        const start = isWhole ? 0 : (input.selectionStart ?? 0);
        const end = isWhole ? input.value.length : (input.selectionEnd ?? start);
        const value = input.value.slice(0, start) + text + input.value.slice(end);
        input.value = value.slice(0, input.maxLength);
        const caret = Math.min(start + text.length, input.maxLength);
        input.setSelectionRange(caret, caret);
        input.dispatchEvent(
            new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste' }),
        );
        input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // What is being composed is not touched until it is done.
    document.addEventListener('compositionend', ({ target }) =>
        inputOf(target)?.dispatchEvent(new InputEvent('input', { bubbles: true })),
    );
    document.addEventListener(
        'input',
        (event) => {
            const input = inputOf(event.target);
            if (!input || (event as InputEvent).isComposing) return;
            const value = clean(input, input.value);
            if (value !== input.value) {
                const caret = clean(input, input.value.slice(0, input.selectionStart ?? 0)).length;
                input.value = value;
                input.setSelectionRange(caret, caret);
            }
            const at = input.selectionStart ?? 0;
            // Deleting goes backwards.
            const isBack =
                event instanceof InputEvent && event.inputType === 'deleteContentBackward';
            if (at < input.value.length) choose(input, isBack ? Math.max(0, at - 1) : at);
            mark(input);
            // Whoever listens finds the code already clean.
            if (value.length === input.maxLength)
                setTimeout(() =>
                    input.dispatchEvent(new CustomEvent('tg-complete', { bubbles: true })),
                );
        },
        true,
    );
    // It is full, as when it comes back because it was wrong: all of it is written again.
    document.addEventListener('focusin', ({ target }) => {
        const input = inputOf(target);
        if (input && input.value.length === input.maxLength) input.select();
    });
    document.addEventListener('click', ({ target }) => {
        const input = inputOf(target);
        if (input && input.selectionStart === input.selectionEnd)
            choose(input, input.selectionStart ?? 0);
    });
    document.addEventListener('keydown', (event) => {
        const input = inputOf(event.target);
        const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!input || !by || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)
            return;
        event.preventDefault();
        choose(input, (input.selectionStart ?? 0) + by);
    });
    document.addEventListener('selectionchange', () => {
        const input = inputOf(document.activeElement);
        if (input) mark(input);
    });
}
