/** QuantityField: the buttons and the arrows change the number of a text field. */
import { announce } from './announce';
import { whenAdded } from './face';
import { readNumber } from './number';
import { isFirst } from './once';

const ROOT = '[data-tg-quantity]';
/** Holding a button goes on. */
const HOLD_MS = 420;
const EACH_MS = 90;

let timer = 0;
let isHeld = false;

const inputOf = (target: EventTarget | null) =>
    target instanceof Element
        ? target.closest(ROOT)?.querySelector<HTMLInputElement>('input')
        : null;
const buttonOf = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>(`${ROOT} [data-tg-by]`) : null;

const limitOf = (text: string | undefined, other: number) => (text ? Number(text) : other);

/** What it has now is said to the buttons and to screen readers. */
function sync(input: HTMLInputElement): void {
    const value = readNumber(input.value, document.documentElement.lang);
    if (value === null) input.removeAttribute('aria-valuenow');
    else input.setAttribute('aria-valuenow', String(value));
    const min = limitOf(input.dataset.tgMin, -Infinity);
    const max = limitOf(input.dataset.tgMax, Infinity);
    for (const button of input.closest(ROOT)?.querySelectorAll<HTMLElement>('[data-tg-by]') ?? []) {
        const isEnd =
            value !== null && (Number(button.dataset.tgBy) < 0 ? value <= min : value >= max);
        if (isEnd) button.ariaDisabled = 'true';
        else button.removeAttribute('aria-disabled');
    }
}

/** `false` when there is no more to go. */
function move(input: HTMLInputElement, by: number): boolean {
    if (input.disabled || input.readOnly) return false;
    const min = limitOf(input.dataset.tgMin, -Infinity);
    const max = limitOf(input.dataset.tgMax, Infinity);
    const now = readNumber(input.value, document.documentElement.lang);
    const start = Number.isFinite(min) ? min : 0;
    // 0.1 and 0.2 are 0.3.
    const next = Number(Math.min(max, Math.max(min, now === null ? start : now + by)).toFixed(6));
    if (next === now) return false;
    input.value = String(next);
    for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
    return true;
}

function stop(): void {
    clearTimeout(timer);
}

if (isFirst('quantities')) {
    const syncAll = () => {
        for (const input of document.querySelectorAll<HTMLInputElement>(`${ROOT} input`))
            sync(input);
    };
    whenAdded(`${ROOT} input`, (one) => {
        const input = one as HTMLInputElement;
        sync(input);
        const follow = () => {
            for (const button of input
                .closest(ROOT)
                ?.querySelectorAll<HTMLButtonElement>('[data-tg-by]') ?? [])
                button.disabled = input.disabled || input.readOnly;
        };
        new MutationObserver(follow).observe(input, { attributeFilter: ['disabled', 'readonly'] });
    });
    document.addEventListener('reset', () => setTimeout(syncAll));
    window.addEventListener('pageshow', () => setTimeout(syncAll));
    for (const type of ['input', 'change'])
        document.addEventListener(type, ({ target }) => {
            const input = inputOf(target);
            if (input) sync(input);
        });

    document.addEventListener('pointerdown', (event) => {
        const button = buttonOf(event.target);
        const input = inputOf(button);
        isHeld = false;
        if (!button || !input || event.button !== 0) return;
        const again = () => {
            isHeld = true;
            if (move(input, Number(button.dataset.tgBy))) timer = window.setTimeout(again, EACH_MS);
        };
        stop();
        timer = window.setTimeout(again, HOLD_MS);
    });
    for (const type of ['pointerup', 'pointercancel', 'blur', 'contextmenu'])
        window.addEventListener(type, stop, true);
    // Let go outside of the button: there is no click, and the next one counts.
    for (const type of ['pointerup', 'pointercancel'])
        window.addEventListener(type, () =>
            setTimeout(() => {
                isHeld = false;
            }, 100),
        );
    document.addEventListener('pointerout', (event) => {
        const button = buttonOf(event.target);
        if (button && buttonOf(event.relatedTarget) !== button) stop();
    });
    document.addEventListener('click', (event) => {
        const button = buttonOf(event.target);
        const input = inputOf(button);
        if (!button || !input) return;
        // Holding it has already changed it.
        if (!isHeld) move(input, Number(button.dataset.tgBy));
        isHeld = false;
        announce(input.value, input);
    });
    document.addEventListener('keydown', (event) => {
        const { target, key } = event;
        if (!(target instanceof HTMLInputElement) || !inputOf(target)) return;
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const step = Number(
            target.closest(ROOT)?.querySelector<HTMLElement>('[data-tg-by]:last-child')?.dataset
                .tgBy,
        );
        const by = { ArrowUp: step, ArrowDown: -step, PageUp: step * 10, PageDown: step * -10 }[
            key
        ];
        if (!by) return;
        event.preventDefault();
        move(target, by);
    });
}
